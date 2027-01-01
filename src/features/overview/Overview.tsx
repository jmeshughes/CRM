import { Link } from 'react-router';
import { Alert, Skeleton } from '../../app/ui';
import { rankOf } from '../../lib/permissions';
import { GoalRing } from '../deck/GoalRing';
import { buildQueue, score, weekStart, type DeckLead } from '../deck/rules';
import { DAILY_GOAL, useStats } from '../deck/stats';
import { groupOf, statusOf } from '../leads/groups';
import { metrics } from '../leads/metrics';
import { addDays } from '../leads/queue';
import { money, todayIn } from '../leads/format';
import { useLeads } from '../leads/queries';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';
import { Leaderboard } from '../wins/Leaderboard';
import { describeWin, useTeamWins } from '../wins/queries';

/** The whole picture at a glance. Salespeople see their own leads; managers see everyone's. */
export function Overview(data: WorkspaceData) {
  const { org, orgId, userId, members } = data;
  const { currency, timezone, role } = org.data!;
  const { rows, stages, isPending, error } = useLeads(data);
  const wins = useTeamWins(orgId);
  const stats = useStats(orgId, userId, timezone);
  const today = todayIn(timezone);
  const dayIn = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(new Date(iso));
  const leads = rows.map((l) => ({
    ...l, first: l.contacts?.first_name || l.name, phone: l.contacts?.phone ?? null, email: l.contacts?.email ?? null,
    lastContact: l.last_contact_at ? dayIn(l.last_contact_at) : null, created: dayIn(l.created_at),
  })) satisfies DeckLead[];

  const open = leads.filter((l) => l.kind === 'open');
  const total = (list: { value: number }[]) => list.reduce((t, l) => t + l.value, 0);
  const won = leads.filter((l) => l.kind === 'won' && l.closed_at && dayIn(l.closed_at).slice(0, 7) === today.slice(0, 7));
  const waiting = buildQueue(leads, userId, rankOf(role) >= 30, today).length;
  const needs = open.filter((l) => groupOf(l, today) === 'needs').sort((a, b) => b.value - a.value);
  const openStages = stages.filter((s) => s.kind === 'open');
  const most = Math.max(1, ...openStages.map((s) => total(open.filter((l) => l.stage_id === s.id))));
  const week = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label, i) => {
    const day = addDays(weekStart(today), i);
    return { label, day, count: score(stats.events.filter((e) => e.day === day)).count };
  });
  const busiest = Math.max(DAILY_GOAL, ...week.map((d) => d.count));
  const weekTotal = week.reduce((t, d) => t + d.count, 0);
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: timezone, hour: '2-digit', hourCycle: 'h23' }).format(new Date()));
  const firstName = members.data?.find((m) => m.user_id === userId)?.name.split(' ')[0];
  const tile = 'rounded-[1.75rem] p-6';
  const base = `/o/${orgId}`;
  const figures: [string, string, string][] = [
    ['bg-surface text-ink', money(total(open), currency), `in play across ${open.length} open ${open.length === 1 ? 'lead' : 'leads'}`],
    ['bg-amber text-navy', money(Math.round(metrics(leads, today).weightedValue), currency), 'likely, going by each stage'],
    ['bg-mint text-navy', money(total(won), currency), 'won this month'],
  ];

  return (
    <div className="enter mx-auto max-w-[75rem] space-y-4 px-4 py-6 md:px-8">
      <h1 className="sr-only">Overview</h1>
      {(error || stats.error) && <div className="rounded-2xl bg-surface p-3"><Alert>{(error ?? stats.error)!.message}</Alert></div>}
      {isPending ? <Skeleton /> : <>
        <section className={`${tile} flex flex-wrap items-center justify-between gap-6 bg-cobalt text-white md:p-8`}>
          <div className="space-y-3">
            <p className="text-4xl leading-tight font-extrabold md:text-5xl">{hour < 12 ? 'Morning' : hour < 18 ? 'Afternoon' : 'Evening'}{firstName ? `, ${firstName}` : ''}.</p>
            <p className="text-xl">{waiting ? `${waiting} ${waiting === 1 ? 'lead is' : 'leads are'} waiting for you.` : leads.length ? 'Nothing is waiting. Nicely done.' : 'Add your first lead to get going.'}</p>
            <Link to={waiting || leads.length ? `${base}/today` : `${base}/leads?new`} className="btn bg-lime text-navy hover:brightness-95">{waiting ? 'Start today’s cards' : leads.length ? 'Open Today' : 'Add a lead'}</Link>
          </div>
          <div className="flex items-center gap-5 rounded-3xl bg-night p-5">
            <GoalRing done={stats.done} goal={DAILY_GOAL} />
            <div>
              <p className="text-3xl leading-none font-extrabold">{stats.done} of {DAILY_GOAL}</p><p>done today</p>
              <p className="mt-2 inline-block rounded-full bg-coral px-3 py-0.5 font-extrabold text-navy">{stats.streak} day streak</p>
            </div>
          </div>
        </section>
        <div className="grid gap-4 md:grid-cols-3">
          {figures.map(([colour, value, label]) => (
            <div key={label} className={`${tile} ${colour}`}><p className="text-4xl leading-tight font-extrabold break-words tabular-nums md:text-5xl">{value}</p><p>{label}</p></div>
          ))}
        </div>
        <div className="grid items-start gap-4 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-4">
            <section className={`${tile} bg-surface text-ink`}>
              <h2 className="mb-4 text-xl font-extrabold">Pipeline</h2>
              <ul className="space-y-2">
                {openStages.map((s, i) => {
                  const inStage = open.filter((l) => l.stage_id === s.id);
                  // warmer colour the closer the stage is to a yes
                  const colour = `color-mix(in oklab, var(--color-mint) ${Math.round((i / Math.max(1, openStages.length - 1)) * 100)}%, var(--color-cobalt))`;
                  return (
                    <li key={s.id}>
                      <Link to={`${base}/pipeline`} className="block rounded-xl px-1 py-1 hover:bg-canvas">
                        <span className="flex justify-between gap-3"><span className="font-semibold">{s.name}</span><span className="tabular-nums">{inStage.length}, {money(total(inStage), currency)}</span></span>
                        <span className="mt-1 block h-4 rounded-full bg-canvas"><span className="block h-4 rounded-full transition-all" style={{ width: inStage.length ? `${Math.max(4, (total(inStage) / most) * 100)}%` : 0, background: colour }} /></span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
            <section className={`${tile} bg-surface text-ink`}>
              <h2 className="text-xl font-extrabold">Your week</h2>
              <p className="text-muted">{weekTotal ? `${weekTotal} done since Monday.` : 'Nothing yet this week.'}</p>
              <ol className="mt-4 grid grid-cols-7 gap-2">
                {week.map((d) => (
                  <li key={d.day} className="text-center" aria-label={`${d.label}: ${d.count} done`}>
                    <span className="block h-5 text-sm font-extrabold tabular-nums">{d.count || ''}</span>
                    <span className="flex h-28 items-end rounded-xl bg-canvas"><span className={`block w-full rounded-xl ${d.count >= DAILY_GOAL ? 'bg-mint' : 'bg-lime'}`} style={{ height: `${(d.count / busiest) * 100}%` }} /></span>
                    <span className={`mt-1 block text-sm ${d.day === today ? 'font-extrabold' : 'text-muted'}`}>{d.label}</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>
          <div className="space-y-4">
            <Leaderboard orgId={orgId} userId={userId} timezone={timezone} compact alone={
              <section className={`${tile} bg-cobalt text-white`}>
                <h2 className="text-2xl font-extrabold">Leaderboard</h2>
                <p className="mt-1">The race starts when a second person joins.</p>
                {(role === 'owner' || role === 'admin') && <Link to={`${base}/team#invite`} className="btn mt-4 bg-white text-navy">Invite a colleague</Link>}
              </section>
            } />
            <section className={`${tile} bg-surface text-ink`}>
              <h2 className="mb-3 text-xl font-extrabold">Chase these first</h2>
              {!needs.length && <p className="text-muted">Nobody needs chasing.</p>}
              <ul className="space-y-2">
                {needs.slice(0, 4).map((l) => (
                  <li key={l.id}>
                    <Link to={`${base}/leads/${l.id}`} className="flex items-center gap-3 rounded-2xl px-3 py-2.5 transition hover:brightness-95" style={{ background: 'color-mix(in srgb, var(--color-coral) 14%, var(--color-surface))' }}>
                      <span className="min-w-0 flex-1"><b className="block truncate">{l.name}</b><span className="text-sm text-muted">{statusOf(l, today)}</span></span>
                      <b className="tabular-nums">{money(l.value, currency)}</b>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
            <section className={`${tile} bg-night text-white`}>
              <h2 className="mb-3 text-xl font-extrabold">Team wins</h2>
              {!wins.data?.length && <p className="text-muted-navy">Nothing in the last 30 days.</p>}
              <ul className="space-y-2">{wins.data?.slice(0, 4).map((w) => <li key={w.activity_id}>{describeWin(w, currency)}</li>)}</ul>
              <Link to={`${base}/wins`} className="mt-3 inline-block underline">See all and cheer</Link>
            </section>
          </div>
        </div>
      </>}
    </div>
  );
}
