import { Link } from 'react-router';
import { Alert, Skeleton } from '../../app/ui';
import { rankOf } from '../../lib/permissions';
import { supabase } from '../../lib/supabase';
import { useState } from 'react';
import { colourVar } from './colours';
import { StageEditor } from './StageEditor';
import { WhyLost } from '../graveyard/WhyLost';
import { celebrate } from '../fun/celebrate';
import { HEAT, heatOf, quietDays } from '../deck/rules';
import { money, todayIn } from '../leads/format';
import { useAction, useLeads } from '../leads/queries';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';

export function Pipeline(data: WorkspaceData) {
  const { org, members, orgId, userId } = data;
  const { rows: shown, stages, isPending, error } = useLeads(data);
  const action = useAction();
  const [editing, setEditing] = useState(false);
  const [burying, setBurying] = useState<{ id: string; name: string }>();
  const { role, currency, timezone } = org.data!;
  const today = todayIn(timezone);
  const dayIn = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(new Date(iso));
  const warmth = (l: (typeof shown)[number]) => {
    const lastContact = l.last_contact_at ? dayIn(l.last_contact_at) : null;
    const days = quietDays({ lastContact, created: dayIn(l.created_at) }, today);
    const heat = HEAT[heatOf(days)];
    return { ...heat, note: lastContact === today ? 'Warmed up today' : !lastContact && days === 0 ? 'New today, no contact yet' : `${heat.label}, ${days} ${days === 1 ? 'day' : 'days'} ${lastContact ? 'since contact' : 'and no contact yet'}` };
  };
  const canMove = (owner: string | null) => rankOf(role) >= 30 || (rankOf(role) >= 20 && owner === userId);
  const ownerName = (id: string | null) => members.data?.find((m) => m.user_id === id)?.name ?? 'Unassigned';
  const move = (id: string, stage_id: string) => void action.run(supabase.from('opportunities').update({ stage_id }).eq('id', id)).then((ok) => {
    const lead = shown.find((l) => l.id === id);
    if (!ok || !lead || lead.stage_id === stage_id) return;
    const kind = stages.find((s) => s.id === stage_id)?.kind;
    if (kind === 'won') celebrate(money(lead.value, currency));
    setBurying(kind === 'lost' ? { id, name: lead.name } : undefined);
  });
  const total = shown.filter((l) => l.kind === 'open').reduce((t, l) => t + l.value, 0);

  return (
    <div className="enter space-y-5 px-4 py-6 text-white md:px-8">
      <header>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-4xl font-extrabold">Pipeline</h1>
          {rankOf(role) >= 30 && <button type="button" aria-expanded={editing} className="btn btn-small bg-white/10 text-white" onClick={() => setEditing(!editing)}>{editing ? 'Done editing' : 'Edit stages'}</button>}
        </div>
        <p className="text-muted-navy">{money(total, currency)} in open leads. The bar shows how warm each deal is. Drag a card to move it.</p>
      </header>
      {(action.error || error) && <div className="rounded-2xl bg-surface p-3"><Alert>{action.error ?? error!.message}</Alert></div>}
      {editing && <StageEditor orgId={orgId} stages={stages} />}
      {burying && <WhyLost key={burying.id} leadId={burying.id} name={burying.name} onDone={() => setBurying(undefined)} />}
      {isPending ? <Skeleton /> : (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {stages.map((s) => {
            const cards = shown.filter((l) => l.stage_id === s.id);
            return (
              <section key={s.id} aria-label={s.name} className="w-72 shrink-0 rounded-[1.75rem] bg-night p-3"
                onDragOver={(e) => e.preventDefault()} onDrop={(e) => { const id = e.dataTransfer.getData('text/plain'); if (id) move(id, s.id); }}>
                {s.colour && <div className="mb-2 h-1.5 rounded-full" style={{ background: colourVar(s.colour) }} />}
                <h2 className="flex justify-between px-1 text-lg font-extrabold">{`${s.emoji} ${s.name}`.trim()}<span className="text-muted-navy">{cards.length}</span></h2>
                <p className="px-1 pb-3 text-sm text-muted-navy">{money(cards.reduce((t, l) => t + l.value, 0), currency)}</p>
                <div className="space-y-2">
                  {cards.map((l) => (
                    <article key={l.id} draggable={canMove(l.owner_id)} onDragStart={(e) => e.dataTransfer.setData('text/plain', l.id)} className="panel space-y-2 p-3">
                      <Link to={`/o/${orgId}/leads/${l.id}`} className="link block">{l.name}</Link>
                      <p className="text-sm text-muted">{[l.company, ownerName(l.owner_id)].filter(Boolean).join(', ')}</p>
                      <p className="font-semibold tabular-nums">{money(l.value, currency)}</p>
                      {l.kind === 'open' && (() => { const w = warmth(l); return (
                        <div><div className="h-2.5 rounded-full bg-canvas"><div className="h-2.5 rounded-full" style={{ width: w.width, background: w.colour }} /></div><p className="pt-1 text-sm">{w.note}</p></div>
                      ); })()}
                      {canMove(l.owner_id) && (
                        <select aria-label={`Move ${l.name} to stage`} className="field h-9! text-sm" value={l.stage_id} onChange={(e) => move(l.id, e.target.value)}>
                          {stages.map((o) => <option key={o.id} value={o.id}>{`${o.emoji} ${o.name}`.trim()}</option>)}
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
