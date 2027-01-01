import { Alert, Page, PageHeader, Panel, Skeleton } from '../../app/ui';
import { rankOf } from '../../lib/permissions';
import { money, todayIn } from '../leads/format';
import { metrics } from '../leads/metrics';
import { useLeads } from '../leads/queries';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';

export function Reports(data: WorkspaceData) {
  const { org } = data;
  const { rows, stages, isPending, error } = useLeads(data);
  const { role, currency, timezone } = org.data!;
  const m = metrics(rows, todayIn(timezone));
  const most = Math.max(1, ...stages.map((s) => rows.filter((l) => l.stage_id === s.id).length));
  const figures = [
    ['Weighted', money(m.weightedValue, currency)], ['Won, all time', money(m.wonValue, currency)],
    ['Conversion', m.conversion === null ? '–' : `${m.conversion}%`], ['Overdue', m.overdue], ['Unassigned', m.unassigned],
  ];
  return (
    <Page>
      <PageHeader title="Reports" subtitle={rankOf(role) === 20 ? 'Your own leads.' : 'All leads in this workspace.'} />
      {error && <Alert>{error.message}</Alert>}
      {isPending ? <Skeleton /> : (
        <>
          <div>
            <p className="text-base text-muted">Open pipeline</p>
            <p className="text-6xl font-medium tracking-tighter tabular-nums md:text-8xl">{money(m.pipelineValue, currency)}</p>
          </div>
          <div className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-5">
            {figures.map(([label, value]) => (
              <div key={label} className="bg-surface p-5"><p className="text-2xl font-medium tabular-nums">{value}</p><p className="text-muted">{label}</p></div>
            ))}
          </div>
          <Panel title="Leads by stage">
            <ul className="space-y-4 px-6 pb-6">
              {stages.map((s) => {
                const inStage = rows.filter((l) => l.stage_id === s.id);
                return (
                  <li key={s.id}>
                    <div className="flex justify-between gap-3"><span>{s.name}</span><span className="text-muted tabular-nums">{inStage.length}, {money(inStage.reduce((t, l) => t + l.value, 0), currency)}</span></div>
                    <div className="mt-1.5 h-2.5 rounded-full bg-canvas"><div className="h-2.5 rounded-full bg-ink" style={{ width: `${(inStage.length / most) * 100}%` }} /></div>
                  </li>
                );
              })}
            </ul>
          </Panel>
        </>
      )}
    </Page>
  );
}
