import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { must, supabase } from '../../lib/supabase';
import { personName } from '../leads/queries';

export function SearchDialog({ orgId, userId, onClose }: { orgId: string; userId: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const [text, setText] = useState('');
  useEffect(() => { ref.current?.showModal(); }, []);
  const leads = useQuery({
    queryKey: ['search', orgId, userId],
    queryFn: async () => must(await supabase.from('opportunities')
      .select('id,reference,contacts(first_name,last_name,email,phone),companies(name)')
      .eq('organisation_id', orgId).is('archived_at', null).limit(1000)),
  });
  const q = text.trim().toLowerCase();
  const results = (leads.data ?? [])
    .filter((l) => !q || [personName(l.contacts), l.companies?.name, l.contacts?.email, l.contacts?.phone, `#${l.reference}`].join(' ').toLowerCase().includes(q))
    .slice(0, 8);
  const go = (id: string) => { onClose(); navigate(`/o/${orgId}/leads/${id}`); };

  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-label="Search leads"
      className="enter mx-auto mt-[12vh] w-[min(35rem,92vw)] rounded-2xl border border-line bg-surface p-2 text-ink shadow-2xl backdrop:bg-black/30">
      <form onSubmit={(e) => { e.preventDefault(); if (results[0]) go(results[0].id); }}>
        <input autoFocus type="search" aria-label="Search" placeholder="Search leads by name, company, email or phone" className="field h-12" value={text} onChange={(e) => setText(e.target.value)} />
      </form>
      <ul className="pt-2">
        {results.map((l) => (
          <li key={l.id}>
            <button type="button" onClick={() => go(l.id)} className="flex w-full justify-between gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-canvas">
              <span className="font-medium">{personName(l.contacts)}</span><span className="text-muted">{l.companies?.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {!leads.isPending && !results.length && <p className="px-3 py-4 text-muted">No leads match.</p>}
    </dialog>
  );
}
