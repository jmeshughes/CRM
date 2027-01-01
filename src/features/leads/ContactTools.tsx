import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { ActionForm, Alert, Field } from '../../app/ui';
import { supabase } from '../../lib/supabase';
import { duplicatesOf } from './duplicates';
import type { Lead } from './LeadPane';
import { useAction } from './queries';

const about = (l: Lead) => ({ name: l.name, company: l.company, email: l.contacts?.email ?? '', phone: l.contacts?.phone ?? '' });

/** "Seen this one before?" with a button that folds the other lead into this one. */
export function Duplicates({ lead, leads, orgId, canEdit }: { lead: Lead; leads: Lead[]; orgId: string; canEdit: boolean }) {
  const action = useAction();
  const found = duplicatesOf(about(lead), leads.filter((l) => l.id !== lead.id)).slice(0, 3);
  if (!found.length) return null;
  return (
    <div className="space-y-2 rounded-2xl bg-amber p-4 text-navy">
      <p className="text-lg font-extrabold">👀 Seen this one before?</p>
      {found.map((l) => (
        <div key={l.id} className="flex flex-wrap items-center gap-2">
          <Link className="link flex-1" to={`/o/${orgId}/leads/${l.id}`}>#{l.reference} {l.name}{l.company && `, ${l.company}`} ({l.stageName})</Link>
          {canEdit && <button type="button" className="btn btn-small bg-navy text-white" onClick={() => {
            if (confirm(`Merge #${l.reference} into this lead? Its history and tasks move here and #${l.reference} is archived. This cannot be undone.`)) {
              void action.run(supabase.rpc('merge_leads', { p_keep: lead.id, p_drop: l.id }));
            }
          }}>Merge into this one</button>}
        </div>
      ))}
      {action.error && <Alert>{action.error}</Alert>}
    </div>
  );
}

export function EditContact({ lead }: { lead: Lead }) {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const c = lead.contacts;
  if (!open) return <button type="button" className="btn btn-secondary" onClick={() => setOpen(true)}>Edit details</button>;
  return (
    <div className="panel w-full space-y-3 p-4">
      <ActionForm compact submit="Save details" action={async (d) => {
        const get = (k: string) => String(d.get(k) ?? '');
        const { error } = await supabase.rpc('update_contact', { p_lead: lead.id, p_first: get('first'), p_last: get('last'), p_email: get('email'), p_phone: get('phone'), p_company: get('company') });
        if (error) throw new Error(error.message);
        await client.invalidateQueries();
        setOpen(false);
      }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="First name" name="first" maxLength={80} defaultValue={c?.first_name} />
          <Field label="Last name" name="last" maxLength={80} required={false} defaultValue={c?.last_name} />
          <Field label="Email" name="email" type="email" required={false} defaultValue={c?.email ?? ''} />
          <Field label="Phone" name="phone" type="tel" maxLength={40} required={false} defaultValue={c?.phone ?? ''} />
          <Field label="Company" name="company" maxLength={160} required={false} defaultValue={lead.company} />
        </div>
      </ActionForm>
      <button type="button" className="btn btn-secondary btn-small" onClick={() => setOpen(false)}>Close</button>
    </div>
  );
}
