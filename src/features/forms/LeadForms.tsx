import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert } from '../../app/ui';
import { must, supabase } from '../../lib/supabase';
import { date } from '../leads/format';
import { formUrl, onThisComputerOnly } from './fields';

/** Send a form about this lead, and read what came back. */
export function LeadForms({ orgId, leadId, email, firstName, canEdit }: { orgId: string; leadId: string; email: string | null; firstName: string; canEdit: boolean }) {
  const [chosen, setChosen] = useState('');
  const [link, setLink] = useState<{ url: string; name: string }>();
  const [error, setError] = useState('');
  const data = useQuery({
    queryKey: ['lead-forms', leadId],
    queryFn: async () => {
      const [forms, replies] = await Promise.all([
        supabase.from('forms').select('id,name,active').eq('organisation_id', orgId).order('name'),
        supabase.from('form_submissions').select('*').eq('opportunity_id', leadId).order('created_at', { ascending: false }),
      ]);
      return { forms: must(forms), replies: must(replies) };
    },
  });
  const active = data.data?.forms.filter((f) => f.active) ?? [];
  const nameOf = (id: string) => data.data?.forms.find((f) => f.id === id)?.name ?? 'Form';

  async function make() {
    setError('');
    const id = chosen || active[0]!.id;
    const made = await supabase.from('form_links').insert({ organisation_id: orgId, form_id: id, opportunity_id: leadId }).select('token').single();
    if (made.error) return setError(made.error.message);
    const url = formUrl(made.data.token);
    setLink({ url, name: nameOf(id) });
    await navigator.clipboard?.writeText(url).catch(() => undefined);
  }

  return (
    <section className="space-y-3">
      <h3 className="text-lg font-semibold">Forms</h3>
      {data.error && <Alert>{data.error.message}</Alert>}
      {error && <Alert>{error}</Alert>}
      {canEdit && active.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <select aria-label="Form to send" className="field w-56!" value={chosen || active[0]!.id} onChange={(e) => { setChosen(e.target.value); setLink(undefined); }}>
            {active.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
          <button type="button" className="btn btn-secondary" onClick={() => void make()}>Make a link for {firstName}</button>
        </div>
      )}
      {canEdit && data.data && !active.length && <p className="text-muted">Create a form on the Forms page first.</p>}
      {link && (
        <div role="status" className="space-y-2 rounded-2xl bg-canvas p-3">
          <p className="text-sm">Copied. It works once, and the answers attach to this lead.{onThisComputerOnly() && ' It only opens on this computer until Filead. is online.'}</p>
          <p className="break-all">{link.url}</p>
          {email && <a className="btn btn-primary btn-small" href={`mailto:${email}?subject=${encodeURIComponent(link.name)}&body=${encodeURIComponent(`Hello ${firstName},\n\nCould you fill this in for me?\n${link.url}\n\nThank you`)}`}>Open in my email</a>}
        </div>
      )}
      {data.data?.replies.map((r) => (
        <article key={r.id} className="rounded-2xl border border-line p-4">
          <p className="font-semibold">{nameOf(r.form_id)} <span className="font-normal text-muted">{date(r.created_at)}</span></p>
          <dl className="mt-2 space-y-2">
            {(r.answers as { label: string; value: string }[]).map((a, i) => (
              <div key={i}><dt className="text-sm text-muted">{a.label}</dt><dd className="break-words whitespace-pre-wrap">{a.value}</dd></div>
            ))}
          </dl>
        </article>
      ))}
    </section>
  );
}
