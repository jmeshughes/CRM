import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { Alert, Skeleton } from '../../app/ui';
import { rankOf } from '../../lib/permissions';
import { must, supabase } from '../../lib/supabase';
import { date } from '../leads/format';
import type { Json } from '../../types/database';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';
import { checkDraft, formUrl, onThisComputerOnly, STARTING_POINTS, TYPE_ICONS, type Draft, type FormField } from './fields';
import { FormEditor } from './FormEditor';

const bands = ['bg-lime', 'bg-coral', 'bg-amber', 'bg-mint'];

export function Forms({ org, orgId, userId }: WorkspaceData) {
  const canManage = rankOf(org.data!.role) >= 20;
  const client = useQueryClient();
  const [editing, setEditing] = useState<{ id: string | null; draft: Draft }>();
  const [error, setError] = useState('');
  const [copied, setCopied] = useState<{ id: string; url: string }>();
  const forms = useQuery({
    queryKey: ['forms', orgId, userId],
    queryFn: async () => {
      const [list, replies] = await Promise.all([
        supabase.from('forms').select('*').eq('organisation_id', orgId).order('created_at'),
        supabase.from('form_submissions').select('id,form_id,opportunity_id,created_at,opportunities(contacts(first_name,last_name))')
          .eq('organisation_id', orgId).order('created_at', { ascending: false }).limit(1000),
      ]);
      const counted = must(replies);
      return { list: must(list).map((f) => ({ ...f, replies: counted.filter((r) => r.form_id === f.id).length })), latest: counted.slice(0, 5) };
    },
  });

  async function save() {
    const checked = checkDraft(editing!.draft);
    if ('problem' in checked) return setError(checked.problem);
    const { name, intro, privacy_url, fields } = checked.form;
    const values = { name, intro, privacy_url: privacy_url || null, fields: fields as unknown as NonNullable<Json> };
    const result = editing!.id
      ? await supabase.from('forms').update(values).eq('id', editing!.id)
      : await supabase.from('forms').insert({ organisation_id: orgId, ...values });
    if (result.error) return setError(result.error.message);
    setError('');
    setEditing(undefined);
    await client.invalidateQueries({ queryKey: ['forms', orgId] });
  }

  /** Your own general link for a form, made the first time you ask for it. */
  async function copyLink(formId: string) {
    setError('');
    try {
      const mine = must(await supabase.from('form_links').select('token').eq('form_id', formId).eq('created_by', userId)
        .is('opportunity_id', null).is('revoked_at', null).limit(1));
      const token = mine[0]?.token ?? must(await supabase.from('form_links').insert({ organisation_id: orgId, form_id: formId }).select('token').single()).token;
      const url = formUrl(token);
      setCopied({ id: formId, url });
      await navigator.clipboard?.writeText(url).catch(() => undefined);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not make the link.');
    }
  }

  const start = (draft: Draft) => { setError(''); setEditing({ id: null, draft }); };
  const edit = (f: NonNullable<typeof forms.data>['list'][number]) => {
    setError('');
    setEditing({ id: f.id, draft: { name: f.name, intro: f.intro, privacy_url: f.privacy_url ?? '', fields: f.fields as unknown as FormField[] } });
  };

  if (editing) {
    return <FormEditor business={org.data!.name} isNew={!editing.id} draft={editing.draft} error={error}
      onChange={(draft) => setEditing({ id: editing.id, draft })} onSave={() => void save()} onCancel={() => { setEditing(undefined); setError(''); }} />;
  }

  const list = forms.data?.list ?? [];
  return (
    <div className="enter mx-auto w-full max-w-[72rem] space-y-7 px-4 py-6 text-white md:px-8">
      <header>
        <h1 className="text-4xl font-extrabold">📝 Forms</h1>
        <p className="text-muted-navy">Send a link. What they fill in lands in Filead. as a lead.</p>
      </header>
      {onThisComputerOnly() && <p className="rounded-2xl bg-amber p-3 text-navy">Links only open on this computer until Filead. is online.</p>}
      {(error || forms.error) && <div className="rounded-2xl bg-surface p-3"><Alert>{error || forms.error!.message}</Alert></div>}
      {forms.isPending && <Skeleton />}
      {list.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((f, i) => {
            const fields = f.fields as unknown as FormField[];
            const justCopied = copied?.id === f.id && f.active;
            return (
              <li key={f.id} className={`panel enter flex flex-col overflow-hidden ${f.active ? '' : 'opacity-60'}`}>
                <div className={`flex items-start gap-3 p-5 text-navy ${f.active ? bands[i % bands.length] : 'bg-muted-navy'}`}>
                  <h2 className="min-w-0 flex-1 text-2xl leading-tight font-extrabold break-words">{f.name}</h2>
                  <p className="text-center leading-none"><b className="block text-4xl font-extrabold">{f.replies}</b><span className="text-sm font-semibold">{f.replies === 1 ? 'reply' : 'replies'}</span></p>
                </div>
                <div className="flex flex-1 flex-col gap-4 p-5">
                  <ul className="flex-1 space-y-1.5">
                    {fields.slice(0, 3).map((q) => <li key={q.id} className="flex gap-2"><span aria-hidden>{TYPE_ICONS[q.type]}</span><span className="truncate">{q.label}</span></li>)}
                    {fields.length > 3 && <li className="text-sm text-muted">and {fields.length - 3} more</li>}
                    {!fields.length && <li className="text-muted">Just their contact details.</li>}
                  </ul>
                  {canManage && <>
                    {f.active && <button type="button" className="btn btn-primary w-full" onClick={() => void copyLink(f.id)}>{justCopied ? '✓ Link copied' : '🔗 Copy my link'}</button>}
                    {justCopied && (
                      <p role="status" className="enter rounded-2xl bg-canvas p-3 text-sm">Paste it into an email or message. <a className="link underline" href={copied.url} target="_blank" rel="noreferrer">Open it</a></p>
                    )}
                    <div className="flex items-center gap-3">
                      <button type="button" className="btn btn-secondary btn-small" onClick={() => edit(f)}>Edit</button>
                      <span className="flex-1" />
                      <span className="text-sm font-semibold">{f.active ? 'Live' : 'Off'}</span>
                      <button type="button" role="switch" aria-checked={f.active} aria-label={`${f.name} is live`} className={`h-7 w-12 rounded-full p-1 transition-colors ${f.active ? 'bg-cobalt' : 'bg-line'}`} onClick={async () => {
                        const r = await supabase.from('forms').update({ active: !f.active }).eq('id', f.id);
                        if (r.error) setError(r.error.message); else await forms.refetch();
                      }}><span className={`block size-5 rounded-full bg-white shadow transition-transform ${f.active ? 'translate-x-5' : ''}`} /></button>
                    </div>
                  </>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {!!forms.data?.latest.length && (
        <section className="space-y-3">
          <h2 className="text-xl font-extrabold">🎉 Latest replies</h2>
          <ul className="space-y-2">
            {forms.data.latest.map((r) => {
              const who = r.opportunities?.contacts;
              return (
                <li key={r.id}>
                  <Link className="panel flex flex-wrap items-center gap-x-3 px-5 py-3 hover:bg-active" to={`/o/${orgId}/leads/${r.opportunity_id}`}>
                    <b>{who ? `${who.first_name} ${who.last_name ?? ''}` : 'A lead'}</b>
                    <span className="flex-1 text-muted">filled in {list.find((f) => f.id === r.form_id)?.name ?? 'a form'}</span>
                    <span className="text-sm text-muted">{date(r.created_at)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {canManage && forms.data && (
        <section className="space-y-3">
          <h2 className="text-xl font-extrabold">{list.length ? 'Make another' : 'Make your first form'}</h2>
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {STARTING_POINTS.map((s) => (
              <li key={s.name}>
                <button type="button" className="h-full w-full space-y-1 rounded-3xl border-2 border-dashed border-dot p-4 text-left transition hover:-translate-y-1 hover:border-lime" onClick={() => start(s.make())}>
                  <span className="block text-3xl">{s.emoji}</span><b className="block text-lg">{s.name}</b><span className="block text-sm text-muted-navy">{s.hint}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
