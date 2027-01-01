import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { must, supabase } from '../../lib/supabase';
import { mailto, type Fill } from './fill';
import { useTemplates } from './queries';
import { suggest } from './suggest';

/** Offers the email that fits where this lead is, with the rest one tap away. It opens in your own mail app. */
export function UseTemplate({ orgId, leadId, stageId, contacted, email, values, onSent, className = 'btn btn-secondary' }: {
  orgId: string; leadId: string; stageId: string; contacted: boolean; email: string; values: Fill; onSent: () => void; className?: string;
}) {
  const [open, setOpen] = useState(false);
  const templates = useTemplates(orgId);
  const last = useQuery({
    queryKey: ['last-outcome', leadId],
    queryFn: async () => must(await supabase.from('activities').select('outcome').eq('opportunity_id', leadId)
      .in('outcome', ['spoke', 'sent', 'no_reply']).order('created_at', { ascending: false }).order('id', { ascending: false }).limit(1)),
  });
  const best = last.data && suggest(templates.data ?? [], { stageId, contacted, lastOutcome: last.data[0]?.outcome ?? null });
  const link = (t: { subject: string; body: string }) => mailto(email, t.subject, t.body, values);
  const sent = () => { setOpen(false); onSent(); };
  return (
    <>
      {best && <a className={className} href={link(best)} onClick={sent}>{best.emoji} Send “{best.name}”</a>}
      <button type="button" aria-expanded={open} className={className} onClick={() => setOpen(!open)}>{best ? 'Other emails' : '✉️ Email templates'}</button>
      {open && (
        <ul className="enter w-full space-y-2 rounded-2xl bg-night p-3 text-white">
          {templates.data?.map((t) => (
            <li key={t.id}>
              <a className="flex gap-3 rounded-xl bg-white px-4 py-3 text-navy hover:bg-lime" href={link(t)} onClick={sent}>
                <span className="text-2xl">{t.emoji}</span><span className="min-w-0"><b className="block">{t.name}</b><span className="block truncate text-sm opacity-70">{t.subject}</span></span>
              </a>
            </li>
          ))}
          {templates.data?.length === 0 && <li className="p-2">You have no email templates yet.</li>}
          <li><Link className="link" to={`/o/${orgId}/quick-shots`}>Write or edit templates</Link></li>
        </ul>
      )}
    </>
  );
}
