import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActionForm, Alert, Field, Skeleton } from '../../app/ui';
import { rankOf } from '../../lib/permissions';
import { must, supabase } from '../../lib/supabase';
import { useAction } from '../leads/queries';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';
import { useTemplates } from './queries';

const STARTERS = [
  { emoji: '👋', name: 'First hello', subject: 'Your enquiry', body: 'Hi {first_name},\n\nThanks for getting in touch. When is a good time for a quick call?\n\n{my_name}' },
  { emoji: '🔁', name: 'Gentle nudge', subject: 'Just checking in', body: 'Hi {first_name},\n\nI wanted to see whether you had any questions about what we sent over.\n\n{my_name}' },
  { emoji: '📅', name: 'Book a time', subject: 'Shall we meet?', body: 'Hi {first_name},\n\nWould you like to put half an hour in to go through it? Let me know what suits.\n\n{my_name}' },
];

export function Templates({ org, orgId, userId }: WorkspaceData) {
  const { role } = org.data!;
  const templates = useTemplates(orgId);
  const client = useQueryClient();
  const action = useAction();
  const [editing, setEditing] = useState<string>();
  const canAdd = rankOf(role) >= 20;
  const mine = (by: string) => rankOf(role) >= 30 || (canAdd && by === userId);
  const current = templates.data?.find((t) => t.id === editing);

  return (
    <div className="enter mx-auto w-full max-w-[60rem] space-y-6 px-4 py-6 text-white md:px-8">
      <header>
        <h1 className="text-4xl font-extrabold">⚡ Quick shots</h1>
        <p className="text-muted-navy">Your best emails, ready to fire. Use {'{first_name}'}, {'{company}'} and {'{my_name}'} where the names should go.</p>
      </header>
      {(templates.error || action.error) && <div className="rounded-2xl bg-surface p-3"><Alert>{action.error ?? templates.error!.message}</Alert></div>}
      {templates.isPending && <Skeleton />}
      {canAdd && templates.data?.length === 0 && (
        <button type="button" className="btn btn-primary" onClick={() => void action.run(supabase.from('email_templates').insert(STARTERS.map((s) => ({ ...s, organisation_id: orgId }))))}>Add three to start with</button>
      )}
      <ul className="grid gap-3 sm:grid-cols-2">
        {templates.data?.map((t) => (
          <li key={t.id} className="panel space-y-2 p-5">
            <p className="text-xl font-extrabold">{t.emoji} {t.name}</p>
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
          <h2 className="text-xl font-extrabold">{current ? `Edit "${current.name}"` : 'New quick shot'}</h2>
          <ActionForm key={current?.id ?? 'new'} compact submit="Save" action={async (d) => {
            const get = (k: string) => String(d.get(k) ?? '');
            const row = { emoji: get('emoji') || '⚡', name: get('name'), subject: get('subject'), body: get('body') };
            must(current ? await supabase.from('email_templates').update(row).eq('id', current.id).select('id')
              : await supabase.from('email_templates').insert({ ...row, organisation_id: orgId }).select('id'));
            setEditing(undefined);
            await client.invalidateQueries();
          }}>
            <div className="grid gap-3 sm:grid-cols-[6rem_1fr]">
              <Field label="Emoji" name="emoji" maxLength={8} required={false} defaultValue={current?.emoji ?? '⚡'} />
              <Field label="Name" name="name" maxLength={60} defaultValue={current?.name} />
            </div>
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
