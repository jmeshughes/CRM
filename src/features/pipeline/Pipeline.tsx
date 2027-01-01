import { Link } from 'react-router';
import { Alert, PageHeader, Skeleton } from '../../app/ui';
import { rankOf } from '../../lib/permissions';
import { supabase } from '../../lib/supabase';
import { money } from '../leads/format';
import { useAction, useLeads } from '../leads/queries';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';

export function Pipeline(data: WorkspaceData) {
  const { org, members, orgId, userId } = data;
  const { rows: shown, stages, isPending, error } = useLeads(data);
  const action = useAction();
  const { role, currency } = org.data!;
  const canMove = (owner: string | null) => rankOf(role) >= 30 || (rankOf(role) >= 20 && owner === userId);
  const ownerName = (id: string | null) => members.data?.find((m) => m.user_id === id)?.name ?? 'Unassigned';
  const move = (id: string, stage_id: string) => void action.run(supabase.from('opportunities').update({ stage_id }).eq('id', id));
  const total = shown.filter((l) => l.kind === 'open').reduce((t, l) => t + l.value, 0);

  return (
    <div className="enter space-y-6 px-5 py-8 md:px-10">
      <PageHeader title="Pipeline" subtitle={`${money(total, currency)} in open leads. Drag a card to move it.`} />
      {action.error && <Alert>{action.error}</Alert>}
      {error && <Alert>{error.message}</Alert>}
      {isPending ? <Skeleton /> : (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {stages.map((s) => {
            const cards = shown.filter((l) => l.stage_id === s.id);
            return (
              <section key={s.id} aria-label={s.name} className="w-72 shrink-0 rounded-2xl bg-canvas p-3"
                onDragOver={(e) => e.preventDefault()} onDrop={(e) => { const id = e.dataTransfer.getData('text/plain'); if (id) move(id, s.id); }}>
                <h2 className="flex justify-between px-1 font-semibold">{s.name}<span className="text-muted">{cards.length}</span></h2>
                <p className="px-1 pb-3 text-sm text-muted">{money(cards.reduce((t, l) => t + l.value, 0), currency)}</p>
                <div className="space-y-2">
                  {cards.map((l) => (
                    <article key={l.id} draggable={canMove(l.owner_id)} onDragStart={(e) => e.dataTransfer.setData('text/plain', l.id)} className="panel space-y-2 p-3">
                      <Link to={`/o/${orgId}/leads/${l.id}`} className="link block">{l.name}</Link>
                      <p className="text-sm text-muted">{[l.company, ownerName(l.owner_id)].filter(Boolean).join(', ')}</p>
                      <p className="text-sm tabular-nums">{money(l.value, currency)}</p>
                      {canMove(l.owner_id) && (
                        <select aria-label={`Move ${l.name} to stage`} className="field h-9! text-sm" value={l.stage_id} onChange={(e) => move(l.id, e.target.value)}>
                          {stages.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                        </select>
                      )}
                    </article>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
