import { useState } from 'react';
import { Link } from 'react-router';
import { mailto, type Fill } from './fill';
import { useTemplates } from './queries';

/** Pick a ready-written email and it opens in your mail app with the names filled in. */
export function QuickShot({ orgId, email, values, onSent, className = 'btn btn-secondary' }: {
  orgId: string; email: string; values: Fill; onSent: () => void; className?: string;
}) {
  const [open, setOpen] = useState(false);
  const templates = useTemplates(orgId);
  return (
    <>
      <button type="button" aria-expanded={open} className={className} onClick={() => setOpen(!open)}>⚡ Quick shot</button>
      {open && (
        <ul className="enter w-full space-y-2 rounded-2xl bg-night p-3 text-white">
          {templates.data?.map((t) => (
            <li key={t.id}>
              <a className="flex gap-3 rounded-xl bg-white px-4 py-3 text-navy hover:bg-lime" href={mailto(email, t.subject, t.body, values)} onClick={() => { setOpen(false); onSent(); }}>
                <span className="text-2xl">{t.emoji}</span><span className="min-w-0"><b className="block">{t.name}</b><span className="block truncate text-sm opacity-70">{t.subject}</span></span>
              </a>
            </li>
          ))}
          {templates.data?.length === 0 && <li className="p-2">No quick shots yet.</li>}
          <li><Link className="link" to={`/o/${orgId}/quick-shots`}>Write or edit quick shots</Link></li>
        </ul>
      )}
    </>
  );
}
