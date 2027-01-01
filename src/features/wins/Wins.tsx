import { Alert, Skeleton } from '../../app/ui';
import { badges } from '../fun/badges';
import { score, weekStart } from '../deck/rules';
import { useStats } from '../deck/stats';
import { date, money } from '../leads/format';
import { useLeads } from '../leads/queries';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';
import { rankOf } from '../../lib/permissions';
import { Challenges } from '../fun/Challenges';
import { Duels } from '../fun/Duels';
import { Level } from '../fun/Level';
import { Reactions } from './Reactions';
import { Leaderboard } from './Leaderboard';
import { describeWin, useTeamWins } from './queries';
import { duration } from './ranking';

export function Wins(data: WorkspaceData) {
  const { org, orgId, userId, members } = data;
  const { currency, timezone, role } = org.data!;
  const wins = useTeamWins(orgId);
  const stats = useStats(orgId, userId, timezone);
  const { rows } = useLeads(data);

  const mine = rows.filter((l) => l.owner_id === userId);
  const won = mine.filter((l) => l.kind === 'won').map((l) => l.value);
  // only leads created inside the 90 days of history we load, so the first contact is really the first
  const oldest = Date.now() - 90 * 86_400_000;
  const replies = mine.filter((l) => Date.parse(l.created_at) > oldest).flatMap((l) => {
    const first = stats.activities.filter((a) => a.opportunity_id === l.id && a.type !== 'system').at(-1);
    return first ? [Date.parse(first.created_at) - Date.parse(l.created_at)] : [];
  });
  const weeks = new Map<string, number>();
  stats.activities.filter((a) => a.type === 'call').forEach((a) => weeks.set(weekStart(a.day), (weeks.get(weekStart(a.day)) ?? 0) + 1));
  const calls = Math.max(0, ...weeks.values());
  const bests = [
    ['bg-mint', replies.length ? duration(Math.min(...replies) / 1000) : '–', 'Fastest first contact with a new lead'],
    ['bg-amber', won.length ? money(Math.max(...won), currency) : '–', 'Biggest deal won'],
    ['bg-lime', calls ? `${calls} ${calls === 1 ? 'call' : 'calls'}` : '–', 'Best week'],
  ];

  return (
    <div className="enter mx-auto grid max-w-[68.75rem] gap-8 px-4 py-6 text-white md:px-10 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-4 lg:col-span-2">
        <Challenges orgId={orgId} timezone={timezone} canManage={rankOf(role) >= 30} />
        <Leaderboard orgId={orgId} userId={userId} timezone={timezone} />
        <div className="grid items-start gap-4 md:grid-cols-2">
          <Duels orgId={orgId} userId={userId} canStart={rankOf(role) >= 20} people={(members.data ?? []).filter((m) => m.status === 'active' && m.role_key !== 'read_only')} />
          <div className="rounded-[1.75rem] bg-night p-6"><h2 className="mb-3 text-2xl font-extrabold">Your level</h2><Level orgId={orgId} userId={userId} /></div>
        </div>
      </div>
      <section className="space-y-3 lg:col-span-2" aria-label="Your badges">
        <h2 className="text-2xl font-extrabold">Your badges</h2>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {badges(stats.activities, mine, stats.streak, stats.today).map((b) => (
            <li key={b.name} className={`rounded-3xl p-4 text-center ${b.earned ? 'bg-white text-navy' : 'bg-night text-muted-navy'}`}>
              <span aria-hidden className={`block text-4xl ${b.earned ? '' : 'opacity-30 grayscale'}`}>{b.icon}</span>
              <b className="block">{b.name}</b><span className="text-sm">{b.earned ? 'Earned' : b.how}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="space-y-3">
        <h1 className="text-4xl font-extrabold">Team wins</h1>
        <p className="text-muted-navy">The last 30 days. Client names are left out.</p>
        {wins.error && <div className="rounded-2xl bg-surface p-3"><Alert>{wins.error.message}</Alert></div>}
        {wins.isPending && <Skeleton />}
        {wins.data?.length === 0 && <p className="rounded-3xl bg-night p-5">Nothing yet. Move a deal forward and it shows up here for everyone.</p>}
        {wins.data?.map((w) => (
          <div key={w.activity_id} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-surface p-5 text-ink">
            <div><p className="text-lg font-semibold">{describeWin(w, currency)}</p><p className="text-muted">{date(w.created_at)}</p></div>
            <Reactions activityId={w.activity_id} reactions={w.reactions as Parameters<typeof Reactions>[0]['reactions']} comments={w.comments as Parameters<typeof Reactions>[0]['comments']} />
          </div>
        ))}
      </section>
      <section className="space-y-3">
        <h2 className="text-4xl font-extrabold">Your bests</h2>
        <p className="text-muted-navy">{score(stats.events).count ? 'Beat your own numbers.' : 'These fill in as you work.'}</p>
        {bests.map(([colour, value, label]) => (
          <div key={label} className={`rounded-3xl p-5 text-navy ${colour}`}><p className="text-4xl font-extrabold tabular-nums">{value}</p><p>{label}</p></div>
        ))}
      </section>
    </div>
  );
}
