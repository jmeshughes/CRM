import { Alert } from '../../app/ui';
import { weekStart } from '../deck/rules';
import { useStats } from '../deck/stats';
import { date, money } from '../leads/format';
import { useLeads } from '../leads/queries';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';

export function Recap(data: WorkspaceData) {
  const { org, orgId, userId } = data;
  const { currency, timezone } = org.data!;
  const stats = useStats(orgId, userId, timezone);
  const { rows } = useLeads(data);
  const from = weekStart(stats.today);
  const week = stats.activities.filter((a) => a.day >= from);
  const forward = new Set(week.filter((a) => a.outcome === 'won' || a.outcome === 'advanced').map((a) => a.opportunity_id));
  const moved = rows.filter((l) => forward.has(l.id)).reduce((t, l) => t + l.value, 0);
  const figures = [
    ['bg-white', week.filter((a) => a.outcome === 'spoke' || a.outcome === 'sent').length, 'conversations'],
    ['bg-coral', forward.size, 'booked or won'],
    ['bg-mint', stats.streak, 'day streak'],
  ] as const;
  return (
    <div className="enter flex min-h-[80dvh] flex-col items-center justify-center gap-6 px-4 py-10 text-center text-white">
      <h1 className="text-2xl">Your week, from {date(`${from}T12:00:00Z`)}</h1>
      {stats.error && <div className="rounded-2xl bg-surface p-3"><Alert>{stats.error.message}</Alert></div>}
      <p className="text-7xl leading-none font-extrabold break-all text-lime tabular-nums md:text-9xl">{money(moved, currency)}</p>
      <p className="text-2xl">moved forward</p>
      <div className="flex flex-wrap justify-center gap-4">
        {figures.map(([colour, value, label]) => (
          <div key={label} className={`min-w-36 rounded-[1.75rem] px-8 py-6 text-navy ${colour}`}><p className="text-5xl font-extrabold tabular-nums">{value}</p><p>{label}</p></div>
        ))}
      </div>
    </div>
  );
}
