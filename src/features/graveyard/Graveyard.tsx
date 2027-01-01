import { Link } from 'react-router';
import { Alert, Skeleton } from '../../app/ui';
import { rankOf } from '../../lib/permissions';
import { supabase } from '../../lib/supabase';
import { date, money, todayIn } from '../leads/format';
import { useAction, useLeads } from '../leads/queries';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';

export function Graveyard(data: WorkspaceData) {
  const { org, orgId, userId } = data;
  const { rows, stages, isPending, error } = useLeads(data);
  const action = useAction();
  const { role, currency, timezone } = org.data!;
  const lost = rows.filter((l) => l.kind === 'lost').sort((a, b) => (b.closed_at ?? '').localeCompare(a.closed_at ?? ''));
  const reasons = Object.entries(lost.reduce<Record<string, { n: number; value: number }>>((all, l) => {
    const r = (all[l.lost_reason ?? '❔ No reason given'] ??= { n: 0, value: 0 });
    r.n += 1; r.value += l.value;
    return all;
  }, {})).sort((a, b) => b[1].n - a[1].n);
  const most = reasons[0]?.[1].n ?? 1;
  const first = stages.find((s) => s.kind === 'open');
  const revive = (id: string) => first && void action.run(supabase.from('opportunities').update({ stage_id: first.id, next_follow_up: todayIn(timezone) }).eq('id', id));

  return (
    <div className="enter mx-auto w-full max-w-[60rem] space-y-6 px-4 py-6 text-white md:px-8">
      <header>
        <h1 className="text-4xl font-extrabold">🪦 The graveyard</h1>
        <p className="text-muted-navy">{lost.length ? `${lost.length} lost, worth ${money(lost.reduce((t, l) => t + l.value, 0), currency)}. Not all of them have to stay here.` : 'Nothing buried here yet. Long may it last.'}</p>
      </header>
      {(error || action.error) && <div className="rounded-2xl bg-surface p-3"><Alert>{action.error ?? error!.message}</Alert></div>}
      {isPending && <Skeleton />}
      {reasons.length > 0 && (
        <section aria-label="What kills deals" className="space-y-3 rounded-[1.75rem] bg-night p-6">
          <h2 className="text-xl font-extrabold">What kills your deals</h2>
          {reasons.map(([reason, { n, value }]) => (
            <div key={reason}>
              <p className="flex justify-between gap-3 font-semibold"><span>{reason}</span><span className="tabular-nums">{n}, {money(value, currency)}</span></p>
              <div className="mt-1 h-3 rounded-full bg-dot"><div className="h-3 rounded-full bg-coral" style={{ width: `${(n / most) * 100}%` }} /></div>
            </div>
          ))}
        </section>
      )}
      <ul className="grid gap-3 sm:grid-cols-2">
        {lost.map((l) => (
          <li key={l.id} className="space-y-2 rounded-t-[3rem] rounded-b-2xl bg-surface p-5 text-center text-ink">
            <Link className="link block text-xl font-extrabold" to={`/o/${orgId}/leads/${l.id}`}>{l.name}</Link>
            <p className="text-muted">{[l.company, l.closed_at && date(l.closed_at)].filter(Boolean).join(', ')}</p>
            <p className="text-2xl font-extrabold tabular-nums">{money(l.value, currency)}</p>
            <p className="font-semibold">{l.lost_reason ?? '❔ No reason given'}</p>
            {(rankOf(role) >= 30 || (rankOf(role) >= 20 && l.owner_id === userId)) && <button type="button" className="btn btn-primary btn-small" onClick={() => revive(l.id)}>⚡ Revive</button>}
          </li>
        ))}
      </ul>
    </div>
  );
}
