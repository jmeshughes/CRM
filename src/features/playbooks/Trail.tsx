import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { Alert } from '../../app/ui';
import { supabase, must } from '../../lib/supabase';
import { useAction } from '../leads/queries';
import { usePlaybooks } from './queries';
import { ICON, readSteps } from './steps';

/** Stepping stones for one lead: where they are in the playbook, and what comes next. */
export function Trail({ orgId, leadId, canEdit }: { orgId: string; leadId: string; canEdit: boolean }) {
  const playbooks = usePlaybooks(orgId);
  const action = useAction();
  const running = useQuery({
    queryKey: ['lead-playbook', leadId],
    queryFn: async () => must(await supabase.from('lead_playbooks').select('*').eq('opportunity_id', leadId)),
  });
  const row = running.data?.[0];
  const book = playbooks.data?.find((p) => p.id === row?.playbook_id);
  const error = action.error ?? running.error?.message ?? playbooks.error?.message;
  return (
    <section className="space-y-3">
      <h3 className="text-lg font-semibold">Playbook</h3>
      {error && <Alert>{error}</Alert>}
      {row && book ? <>
        <p className="font-semibold">{book.emoji} {book.name}</p>
        <ol className="flex flex-wrap gap-2">
          {readSteps(book.steps).map((s, i) => (
            <li key={i} aria-current={i === row.step ? 'step' : undefined} className={`min-w-28 flex-1 rounded-2xl px-3 py-2 ${i < row.step ? 'bg-mint text-navy' : i === row.step ? 'bg-lime text-navy' : 'bg-canvas text-muted'}`}>
              <b className="block">{i < row.step ? '✅' : ICON[s.method]} {i === row.step ? 'Now' : `Step ${i + 1}`}</b>
              <span className="text-sm">{s.what}</span>
            </li>
          ))}
        </ol>
        <p className="text-sm text-muted">It sets the next follow-up for you, and stops as soon as you speak to them.</p>
        {canEdit && <button type="button" className="btn btn-secondary btn-small" onClick={() => void action.run(supabase.rpc('stop_playbook', { p_lead: leadId }))}>Stop playbook</button>}
      </> : canEdit && playbooks.data?.length ? (
        <div className="flex flex-wrap gap-2">
          {playbooks.data.map((p) => <button key={p.id} type="button" className="btn btn-secondary" onClick={() => void action.run(supabase.rpc('start_playbook', { p_lead: leadId, p_playbook: p.id }))}>{p.emoji} Start {p.name}</button>)}
        </div>
      ) : <p className="text-muted">No playbook running. <Link className="link" to={`/o/${orgId}/playbooks`}>Set one up</Link></p>}
    </section>
  );
}
