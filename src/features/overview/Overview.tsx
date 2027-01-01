import { Link } from 'react-router';
import { Alert, Skeleton } from '../../app/ui';
import { rankOf } from '../../lib/permissions';
import { buildQueue, HEAT, heatOf, quietDays, type DeckLead } from '../deck/rules';
import { money, todayIn } from '../leads/format';
import { useLeads } from '../leads/queries';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';
import { Leaderboard } from '../wins/Leaderboard';
import { describeWin, useTeamWins } from '../wins/queries';

/** The whole picture at a glance. Salespeople see their own leads; managers see everyone's. */
export function Overview(data: WorkspaceData) {
  const { org, orgId, userId } = data;
  const { currency, timezone, role } = org.data!;
  const { rows, stages, isPending, error } = useLeads(data);
  const wins = useTeamWins(orgId);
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
  const cold = open.filter((l) => heatOf(quietDays(l, today)) === 'cold').sort((a, b) => b.value - a.value);
  const openStages = stages.filter((s) => s.kind === 'open');
  const most = Math.max(1, ...openStages.map((s) => total(open.filter((l) => l.stage_id === s.id))));
  const tile = 'rounded-[1.75rem] p-6';
  const big = 'text-5xl leading-tight font-extrabold break-words tabular-nums';
  const base = `/o/${orgId}`;

  return (
    <div className="enter mx-auto max-w-[75rem] space-y-4 px-4 py-6 md:px-8">
      <h1 className="text-4xl font-extrabold text-white">Overview</h1>
      {error && <div className="rounded-2xl bg-surface p-3"><Alert>{error.message}</Alert></div>}
      {isPending ? <Skeleton /> : <>
        <div className="grid gap-4 md:grid-cols-3">
          <div className={`${tile} bg-surface text-ink`}><p className={big}>{money(total(open), currency)}</p><p>in play across {open.length} open {open.length === 1 ? 'lead' : 'leads'}</p></div>
          <div className={`${tile} bg-mint text-navy`}><p className={big}>{money(total(won), currency)}</p><p>won this month</p></div>
          <Link to={`${base}/today`} className={`${tile} bg-lime text-navy transition hover:brightness-105`}><p className={big}>{waiting}</p><p className="font-semibold">{waiting === 1 ? 'lead' : 'leads'} waiting for you. Open Today</p></Link>
        </div>
        <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <section className={`${tile} bg-surface text-ink`}>
            <h2 className="mb-4 text-xl font-extrabold">Pipeline by stage</h2>
            <ul className="space-y-3">
              {openStages.map((s) => {
                const inStage = open.filter((l) => l.stage_id === s.id);
                return (
                  <li key={s.id}>
                    <div className="flex justify-between gap-3"><span>{s.name}</span><span className="tabular-nums">{inStage.length}, {money(total(inStage), currency)}</span></div>
                    <div className="mt-1 h-2.5 rounded-full bg-canvas"><div className="h-2.5 rounded-full bg-cobalt" style={{ width: `${(total(inStage) / most) * 100}%` }} /></div>
                  </li>
                );
              })}
            </ul>
          </section>
          <div className="space-y-4">
            <Leaderboard orgId={orgId} userId={userId} timezone={timezone} compact />
            <section className={`${tile} bg-surface text-ink`}>
              <h2 className="mb-3 text-xl font-extrabold">Going cold</h2>
              {!cold.length && <p className="text-muted">Nothing is going cold.</p>}
              <ul className="space-y-1">
                {cold.slice(0, 5).map((l) => (
                  <li key={l.id}>
                    <Link to={`${base}/leads/${l.id}`} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-canvas">
                      <span className="size-3 shrink-0 rounded-full" style={{ background: HEAT.cold.colour }} />
                      <span className="min-w-0 flex-1"><b className="block truncate">{l.name}</b><span className="text-sm text-muted">{quietDays(l, today)} days quiet</span></span>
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
