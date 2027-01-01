import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Alert } from '../../app/ui';
import { must, supabase } from '../../lib/supabase';
import { todayIn } from '../leads/format';
import { badges, ranking, teamGoal } from './ranking';

const MEDALS = ['bg-amber', 'bg-muted-navy', 'bg-coral'];

/** This week's race. Hidden until the business has two or more staff. */
export function Leaderboard({ orgId, userId, timezone, compact = false, alone = null }: {
  orgId: string; userId: string; timezone: string; compact?: boolean;
  /** shown instead when there is nobody to race */
  alone?: ReactNode;
}) {
  const board = useQuery({
    queryKey: ['leaderboard', orgId, userId],
    queryFn: async () => must(await supabase.rpc('leaderboard', { p_org: orgId })),
  });
  if (board.error) return <div className="rounded-2xl bg-surface p-3"><Alert>{board.error.message}</Alert></div>;
  const rows = board.data ?? [];
  if (!rows.length) return board.isPending ? null : alone;
  const shown = ranking(rows, userId);
  const goal = teamGoal(rows);
  const won = badges(rows, todayIn(timezone));

  return (
    <section className="rounded-[1.75rem] bg-cobalt p-6 text-white">
      <h2 className="text-2xl font-extrabold">This week’s leaderboard</h2>
      <p className="text-muted-navy">Points for results. Starts again every Monday.</p>
      <ol className="mt-4 space-y-2">
        {shown.map((r) => (
          <li key={r.user_id} className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${r.user_id === userId ? 'bg-white text-navy' : 'bg-night'}`}>
            <span className={`flex size-9 shrink-0 items-center justify-center rounded-full font-extrabold text-navy ${MEDALS[r.place - 1] ?? 'bg-mint'}`}>{r.place}</span>
            <span className="min-w-0 flex-1 truncate font-semibold">{r.user_id === userId ? 'You' : r.name}</span>
            <b className="tabular-nums">{r.points} pts</b>
          </li>
        ))}
      </ol>
      <div className="mt-5">
        <p className="flex justify-between gap-3 font-semibold"><span>Team goal</span><span className="tabular-nums">{goal.done} of {goal.goal} conversations</span></p>
        <div className="mt-1.5 h-3.5 rounded-full bg-night"><div className="h-3.5 rounded-full bg-lime transition-all" style={{ width: `${goal.percent}%` }} /></div>
      </div>
      {!compact && won.length > 0 && (
        <ul className="mt-5 grid gap-2 sm:grid-cols-2">
          {won.map((b) => (
            <li key={b.label} className="rounded-2xl bg-white p-4 text-navy">
              <p className="text-2xl font-extrabold">{b.text}</p><p className="font-semibold">{b.names}</p><p className="text-sm text-[#4d5180]">{b.label}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
