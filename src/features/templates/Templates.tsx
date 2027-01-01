import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActionForm, Alert, Field, Skeleton } from '../../app/ui';
import { rankOf } from '../../lib/permissions';
import { must, supabase } from '../../lib/supabase';
import { useAction, useStages } from '../leads/queries';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';
import { useTemplates } from './queries';

/** `stage` names the pipeline stage the starter belongs to, if the business still has it. */
const STARTERS = [
  { emoji: '👋', name: 'Thanks for getting in touch', use_when: 'new', stage: '', subject: 'Your enquiry', body: 'Hi {first_name},\n\nThanks for getting in touch. When is a good time for a quick call?\n\n{my_name}' },
  { emoji: '📞', name: 'Sorry I missed you', use_when: 'no_reply', stage: '', subject: 'Sorry I missed you', body: 'Hi {first_name},\n\nI tried to reach you just now. When is a good time to try again?\n\n{my_name}' },
  { emoji: '❓', name: 'Any questions?', use_when: 'stage', stage: 'Proposal sent', subject: 'Any questions?', body: 'Hi {first_name},\n\nDo you have any questions about what we sent over?\n\n{my_name}' },
];

export function Templates({ org, orgId, userId }: WorkspaceData) {
  const { role } = org.data!;
  const templates = useTemplates(orgId);
  const stages = useStages(orgId);
  const open = stages.data?.filter((s) => s.kind === 'open') ?? [];
  const missing = templates.data ? STARTERS.filter((s) => !templates.data.some((t) => t.use_when === s.use_when || t.name === s.name)) : [];
  const moment = (t: { use_when: string; stage_id: string | null }) => t.use_when === 'new' ? 'the lead is new' : t.use_when === 'no_reply' ? 'they did not answer'
    : t.use_when === 'stage' && open.some((s) => s.id === t.stage_id) ? `the lead is at ${open.find((s) => s.id === t.stage_id)!.name}` : '';
  const client = useQueryClient();
  const action = useAction();
  const [editing, setEditing] = useState<string>();
  const canAdd = rankOf(role) >= 20;
  const mine = (by: string) => rankOf(role) >= 30 || (canAdd && by === userId);
  const current = templates.data?.find((t) => t.id === editing);

  return (
    <div className="enter mx-auto w-full max-w-[60rem] space-y-6 px-4 py-6 text-white md:px-8">
      <header>
        <h1 className="text-4xl font-extrabold">✉️ Email templates</h1>
        <p className="text-muted-navy">Write it once, and Filead offers it when it fits the lead. Use {'{first_name}'}, {'{company}'} and {'{my_name}'} where the names should go.</p>
      </header>
      {(templates.error || action.error) && <div className="rounded-2xl bg-surface p-3"><Alert>{action.error ?? templates.error!.message}</Alert></div>}
      {templates.isPending && <Skeleton />}
      {canAdd && stages.data && missing.length > 0 && (
        <button type="button" className="btn btn-primary" onClick={() => void action.run(supabase.from('email_templates').insert(missing.map(({ stage, ...s }) => {
          const id = open.find((o) => o.name === stage)?.id ?? null;
          return { ...s, organisation_id: orgId, stage_id: id, use_when: s.use_when === 'stage' && !id ? 'any' : s.use_when };
        })))}>{templates.data?.length ? `Add the suggested ones you are missing (${missing.length})` : 'Add three to start with'}</button>
      )}
      <ul className="grid gap-3 sm:grid-cols-2">
        {templates.data?.map((t) => (
          <li key={t.id} className="panel space-y-2 p-5">
            <p className="text-xl font-extrabold">{t.emoji} {t.name}</p>
            <p className="chip inline-block bg-lime text-sm">{moment(t) ? `Offered when ${moment(t)}` : 'Only when you pick it'}</p>
            <p className="font-semibold">{t.subject}</p>
            <p className="line-clamp-4 whitespace-pre-wrap text-muted">{t.body}</p>
            {mine(t.created_by) && <div className="flex gap-2">
              <button type="button" className="btn btn-secondary btn-small" onClick={() => setEditing(t.id)}>Edit</button>
              <button type="button" className="btn btn-secondary btn-small" onClick={() => { if (confirm(`Delete "${t.name}"?`)) void action.run(supabase.from('email_templates').delete().eq('id', t.id)); }}>Delete</button>
            </div>}
          </li>
        ))}
      </ul>
      {canAdd && (
        <section className="panel space-y-3 p-5">
          <h2 className="text-xl font-extrabold">{current ? `Edit "${current.name}"` : 'New template'}</h2>
          <ActionForm key={current?.id ?? 'new'} compact submit="Save" action={async (d) => {
            const get = (k: string) => String(d.get(k) ?? '');
            const [when, stage] = get('when').split(':');
            const row = { emoji: get('emoji') || '✉️', name: get('name'), subject: get('subject'), body: get('body'), use_when: when!, stage_id: stage ?? null };
            must(current ? await supabase.from('email_templates').update(row).eq('id', current.id).select('id')
              : await supabase.from('email_templates').insert({ ...row, organisation_id: orgId }).select('id'));
            setEditing(undefined);
            await client.invalidateQueries();
          }}>
            <div className="grid gap-3 sm:grid-cols-[6rem_1fr]">
              <Field label="Emoji" name="emoji" maxLength={8} required={false} defaultValue={current?.emoji ?? '✉️'} />
              <Field label="Name" name="name" maxLength={60} defaultValue={current?.name} />
            </div>
            <label className="block space-y-1.5"><span className="text-sm font-medium">Offer it when</span>
              <select name="when" className="field" defaultValue={current ? (current.use_when === 'stage' && current.stage_id ? `stage:${current.stage_id}` : current.use_when === 'stage' ? 'any' : current.use_when) : 'new'}>
                <option value="new">It is a new lead</option>
                <option value="no_reply">They did not answer</option>
                {open.map((s) => <option key={s.id} value={`stage:${s.id}`}>The lead is at {s.name}</option>)}
                <option value="any">Only when I pick it</option>
              </select>
            </label>
            <Field label="Subject" name="subject" maxLength={150} required={false} defaultValue={current?.subject} />
            <label className="block space-y-1.5"><span className="text-sm font-medium">Message</span>
              <textarea name="body" required maxLength={1500} rows={6} className="field h-auto! py-2.5" defaultValue={current?.body} />
            </label>
          </ActionForm>
          {current && <button type="button" className="btn btn-secondary btn-small" onClick={() => setEditing(undefined)}>Cancel</button>}
        </section>
      )}
    </div>
  );
}
