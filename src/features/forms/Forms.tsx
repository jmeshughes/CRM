import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert, Page, PageHeader, Skeleton } from '../../app/ui';
import { rankOf } from '../../lib/permissions';
import { must, supabase } from '../../lib/supabase';
import type { Json } from '../../types/database';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';
import { checkDraft, formUrl, onThisComputerOnly, starter, TYPES, type Draft, type FieldType, type FormField } from './fields';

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
        supabase.from('form_submissions').select('form_id').eq('organisation_id', orgId).limit(1000),
      ]);
      const counted = must(replies);
      return must(list).map((f) => ({ ...f, replies: counted.filter((r) => r.form_id === f.id).length }));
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

  const draft = editing?.draft;
  const change = (patch: Partial<Draft>) => setEditing({ id: editing!.id, draft: { ...draft!, ...patch } });
  const changeField = (id: string, patch: Partial<FormField>) => change({ fields: draft!.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)) });
  const moveUp = (i: number) => { const next = [...draft!.fields]; next.splice(i - 1, 2, next[i]!, next[i - 1]!); change({ fields: next }); };
  const edit = (f: NonNullable<typeof forms.data>[number]) => {
    setError('');
    setEditing({ id: f.id, draft: { name: f.name, intro: f.intro, privacy_url: f.privacy_url ?? '', fields: f.fields as unknown as FormField[] } });
  };

  if (draft) {
    return (
      <Page>
        <PageHeader title={editing.id ? 'Edit form' : 'New form'} subtitle="Name, email, phone, company and a consent box are added for you. A form sent from a lead skips those details." />
        <div className="max-w-2xl space-y-4">
          <label className="block space-y-1.5"><span className="font-semibold">Form name</span><input className="field" maxLength={120} value={draft.name} onChange={(e) => change({ name: e.target.value })} /></label>
          <label className="block space-y-1.5"><span className="font-semibold">Introduction</span><textarea className="field h-auto! py-2.5" rows={2} maxLength={1000} value={draft.intro} onChange={(e) => change({ intro: e.target.value })} /></label>
          <label className="block space-y-1.5"><span className="font-semibold">Link to your privacy notice</span><input className="field" type="url" placeholder="https://" maxLength={300} value={draft.privacy_url} onChange={(e) => change({ privacy_url: e.target.value })} /></label>
          <h2 className="text-xl font-extrabold">Questions</h2>
          {draft.fields.map((f, i) => (
            <fieldset key={f.id} className="space-y-3 rounded-3xl border border-line p-4">
              <input className="field" aria-label={`Question ${i + 1}`} placeholder="Your question" maxLength={200} value={f.label} onChange={(e) => changeField(f.id, { label: e.target.value })} />
              <div className="flex flex-wrap items-center gap-3">
                <select aria-label={`Answer type for question ${i + 1}`} className="field w-44!" value={f.type} onChange={(e) => changeField(f.id, { type: e.target.value as FieldType })}>
                  {Object.entries(TYPES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
                <label className="flex items-center gap-2"><input type="checkbox" className="size-5 accent-cobalt" checked={f.required} onChange={(e) => changeField(f.id, { required: e.target.checked })} />Required</label>
                <span className="flex-1" />
                {i > 0 && <button type="button" className="link" onClick={() => moveUp(i)}>Move up</button>}
                <button type="button" className="text-danger underline" onClick={() => change({ fields: draft.fields.filter((o) => o.id !== f.id) })}>Remove</button>
              </div>
              {f.type === 'choice' && (
                <label className="block space-y-1.5"><span>Choices, one on each line</span>
                  <textarea className="field h-auto! py-2.5" rows={3} value={(f.options ?? []).join('\n')} onChange={(e) => changeField(f.id, { options: e.target.value.split('\n') })} />
                </label>
              )}
            </fieldset>
          ))}
          {draft.fields.length < 20 && <button type="button" className="btn btn-secondary" onClick={() => change({ fields: [...draft.fields, { id: crypto.randomUUID(), label: '', type: 'text', required: false }] })}>Add a question</button>}
          {error && <Alert>{error}</Alert>}
          <div className="flex gap-2">
            <button type="button" className="btn btn-primary" onClick={() => void save()}>Save form</button>
            <button type="button" className="btn btn-secondary" onClick={() => { setEditing(undefined); setError(''); }}>Cancel</button>
          </div>
        </div>
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader title="Forms" subtitle="Send a link. What the client fills in arrives as a lead."
        action={canManage && <button type="button" className="btn btn-primary" onClick={() => { setError(''); setEditing({ id: null, draft: starter() }); }}>New form</button>} />
      {onThisComputerOnly() && <p className="rounded-2xl bg-amber p-4 text-navy">You are running Filead. on this computer only, so links will not open for clients until it is online.</p>}
      {error && <Alert>{error}</Alert>}
      {forms.error && <Alert>{forms.error.message}</Alert>}
      {forms.isPending && <Skeleton />}
      {forms.data?.length === 0 && <p className="text-muted">No forms yet.</p>}
      <ul className="space-y-3">
        {forms.data?.map((f) => (
          <li key={f.id} className="space-y-3 rounded-3xl border border-line p-5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-extrabold break-words">{f.name}</h2>
                <p className="text-muted">{f.replies} {f.replies === 1 ? 'reply' : 'replies'}{!f.active && ', switched off'}</p>
              </div>
              {canManage && <>
                {f.active && <button type="button" className="btn btn-primary btn-small" onClick={() => void copyLink(f.id)}>Copy my link</button>}
                <button type="button" className="btn btn-secondary btn-small" onClick={() => edit(f)}>Edit</button>
                <button type="button" className="btn btn-secondary btn-small" onClick={async () => {
                  const r = await supabase.from('forms').update({ active: !f.active }).eq('id', f.id);
                  if (r.error) setError(r.error.message); else await forms.refetch();
                }}>{f.active ? 'Switch off' : 'Switch on'}</button>
              </>}
            </div>
            {copied?.id === f.id && f.active && (
              <div role="status" className="space-y-1 rounded-2xl bg-canvas p-3">
                <p className="text-sm">Copied. New enquiries through this link come to you.</p>
                <a className="link block break-all" href={copied.url} target="_blank" rel="noreferrer">{copied.url}</a>
              </div>
            )}
          </li>
        ))}
      </ul>
    </Page>
  );
}
