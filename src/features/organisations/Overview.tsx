import { AlarmClock, CircleCheck, Percent, Plus, TrendingUp, UserX, Wallet, Scale, Inbox, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { Alert, PageHeader, Panel, Skeleton } from '../../app/ui';
import { rankOf } from '../../lib/permissions';
import { money, todayIn } from '../leads/format';
import { metrics } from '../leads/metrics';
import { useLeads } from '../leads/queries';
import type { WorkspaceData } from './WorkspaceRoute';

function Stat({ label, value, note, icon: Icon }: { label: string; value: string | number; note: string; icon: LucideIcon }) {
  return (
    <div className="panel p-6">
      <div className="flex items-center justify-between text-muted"><span>{label}</span><Icon size={20} /></div>
      <p className="mt-6 text-4xl font-semibold tracking-tight">{value}</p>
      <p className="mt-4 text-sm text-muted">{note}</p>
    </div>
  );
}

export function Overview(data: WorkspaceData) {
  const { org, members, orgId, userId } = data;
  const { rows, stages, isPending, error } = useLeads(data);
  const { role, currency, timezone, name } = org.data!;
  const m = metrics(rows, todayIn(timezone));
  const first = members.data?.find((x) => x.user_id === userId)?.name.split(' ')[0];
  const mine = rankOf(role) === 20;
  return (
    <>
      <PageHeader title="A clearer view of your business." subtitle={`Welcome back${first ? `, ${first}` : ''}. ${mine ? 'These are your own leads.' : `All leads for ${name}.`}`}
        action={rankOf(role) >= 20 && <Link to={`/o/${orgId}/leads?new`} className="btn btn-primary"><Plus size={18} />Add lead</Link>} />
      {error && <Alert>{error.message}</Alert>}
      {isPending ? <Skeleton /> : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Open leads" value={m.open} note={`${rows.length} in total`} icon={Inbox} />
            <Stat label="Pipeline value" value={money(m.pipelineValue, currency)} note="Open leads" icon={TrendingUp} />
            <Stat label="Weighted value" value={money(m.weightedValue, currency)} note="Value by stage probability" icon={Scale} />
            <Stat label="Won value" value={money(m.wonValue, currency)} note={`${m.wonCount} won, all time`} icon={Wallet} />
            <Stat label="Conversion rate" value={m.conversion === null ? '–' : `${m.conversion}%`} note="Won out of closed" icon={Percent} />
            <Stat label="Overdue follow-ups" value={m.overdue} note="Open leads past their date" icon={AlarmClock} />
            <Stat label="Unassigned" value={m.unassigned} note="Open leads with no owner" icon={UserX} />
            <Stat label="Won" value={m.wonCount} note="Leads closed successfully" icon={CircleCheck} />
          </div>
          <Panel title="Pipeline" hint="Leads at each stage">
            <ul className="divide-y divide-line border-t border-line">
              {stages.map((s) => {
                const inStage = rows.filter((l) => l.stage_id === s.id);
                return (
                  <li key={s.id} className="grid grid-cols-[1fr_60px_120px] px-6 py-3">
                    <span>{s.name}</span><span className="text-right tabular-nums">{inStage.length}</span>
                    <span className="text-right text-muted tabular-nums">{money(inStage.reduce((t, l) => t + l.value, 0), currency)}</span>
                  </li>
                );
              })}
            </ul>
          </Panel>
        </>
      )}
    </>
  );
}
