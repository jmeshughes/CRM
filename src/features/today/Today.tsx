import { useSearchParams, Link } from 'react-router';
import { Alert, Skeleton } from '../../app/ui';
import { rankOf } from '../../lib/permissions';
import { money, todayIn } from '../leads/format';
import { LeadPane } from '../leads/LeadPane';
import { useLeads } from '../leads/queries';
import { daysBetween, followUpGroups } from '../leads/queue';
import { LeadRow, SplitView } from '../leads/SplitView';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';
import { TaskList } from '../tasks/TaskList';

export function Today(data: WorkspaceData) {
  const { org, orgId } = data;
  const { rows, stages, isPending, error } = useLeads(data);
  const [params, setParams] = useSearchParams();
  const { currency, timezone, role } = org.data!;
  const today = todayIn(timezone);
  const groups = followUpGroups(rows, today);
  const due = groups[0]!.rows.length + groups[1]!.rows.length;
  const picked = rows.find((l) => l.id === params.get('lead'));
  const selected = picked ?? groups.flatMap((g) => g.rows)[0];
  const heading = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: timezone }).format(new Date());

  return (
    <SplitView showDetail={!!picked}
      list={<>
        <header className="px-6 pt-8 pb-4">
          <h1 className="text-[28px] font-semibold tracking-tight">Today</h1>
          <p className="text-muted">{heading}. {due === 0 ? 'Nothing is overdue or due.' : `${due} ${due === 1 ? 'lead needs' : 'leads need'} contacting.`}</p>
        </header>
        {error && <div className="px-6"><Alert>{error.message}</Alert></div>}
        {isPending && <Skeleton />}
        {!isPending && !rows.length && (
          <div className="px-6 py-4"><p className="mb-3 text-muted">No leads yet.</p>
            {rankOf(role) >= 20 && <Link className="btn btn-primary" to={`/o/${orgId}/leads?new`}>Add your first lead</Link>}
          </div>
        )}
        {groups.filter((g) => g.rows.length).map((g) => (
          <div key={g.title} className="px-3 pb-3">
            <h2 className="px-3 py-2 text-muted">{g.title}</h2>
            {g.rows.map((l) => (
              <LeadRow key={l.id} selected={l.id === selected?.id} onSelect={() => setParams({ lead: l.id })}
                name={l.name} note={[l.company, l.stageName].filter(Boolean).join(', ')} right={money(l.value, currency)}
                sub={l.next_follow_up && l.next_follow_up < today
                  ? <span className="block text-danger">{daysBetween(l.next_follow_up, today)}d late</span> : undefined} />
            ))}
          </div>
        ))}
        <div className="px-6 pt-2"><TaskList data={data} canAdd={rankOf(role) >= 20} /></div>
      </>}
      detail={selected
        ? <LeadPane key={selected.id} data={data} lead={selected} stages={stages} onBack={() => setParams({})} />
        : !isPending && <p className="p-12 text-muted">Leads you need to contact will open here.</p>} />
  );
}
