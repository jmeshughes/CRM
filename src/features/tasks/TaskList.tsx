import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { ActionForm, Alert, Field, PageHeader, Panel, Skeleton } from '../../app/ui';
import { rankOf } from '../../lib/permissions';
import { must, supabase } from '../../lib/supabase';
import { date, todayIn } from '../leads/format';
import { useAction } from '../leads/queries';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';

/** Tasks for one lead, or your own open tasks when no lead is given. */
export function TaskList({ data, leadId, canAdd }: { data: WorkspaceData; leadId?: string; canAdd: boolean }) {
  const { orgId, userId, org } = data;
  const action = useAction();
  const today = todayIn(org.data!.timezone);
  const tasks = useQuery({
    queryKey: ['tasks', orgId, userId, leadId ?? 'mine'],
    queryFn: async () => {
      let q = supabase.from('tasks').select('*').eq('organisation_id', orgId);
      q = leadId ? q.eq('opportunity_id', leadId) : q.eq('assignee_id', userId).is('completed_at', null);
      return must(await q.order('completed_at', { nullsFirst: true }).order('due_date').limit(500));
    },
  });

  return (
    <Panel title={leadId ? 'Tasks' : 'To do'}>
      {canAdd && (
        <div className="px-6 pb-6">
          <ActionForm submit="Add task" action={async (d) => {
            must(await supabase.from('tasks').insert({
              organisation_id: orgId, opportunity_id: leadId ?? null, assignee_id: userId,
              title: String(d.get('title')), due_date: String(d.get('due')) || null,
            }).select('id'));
            await tasks.refetch();
          }}>
            <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
              <Field label="Task" name="title" maxLength={200} />
              <Field label="Due" name="due" type="date" required={false} />
            </div>
          </ActionForm>
        </div>
      )}
      {action.error && <div className="px-6 pb-4"><Alert>{action.error}</Alert></div>}
      {tasks.error && <div className="px-6 pb-4"><Alert>{tasks.error.message}</Alert></div>}
      {tasks.isPending && <Skeleton />}
      {tasks.data?.length === 0 && <p className="px-6 pb-6 text-muted">Nothing to do here.</p>}
      <ul className="divide-y divide-line border-t border-line">
        {tasks.data?.map((t) => {
          const overdue = !t.completed_at && !!t.due_date && t.due_date < today;
          return (
            <li key={t.id} className="flex items-center gap-3 px-6 py-3">
              <input type="checkbox" className="size-5 accent-ink" aria-label={`Done: ${t.title}`} checked={!!t.completed_at}
                onChange={(e) => void action.run(supabase.from('tasks').update({ completed_at: e.target.checked ? new Date().toISOString() : null }).eq('id', t.id))} />
              <span className={`flex-1 ${t.completed_at ? 'text-muted line-through' : ''}`}>{t.title}</span>
              {!leadId && t.opportunity_id && <Link className="link text-sm" to={`/o/${orgId}/leads/${t.opportunity_id}`}>Open lead</Link>}
              {t.due_date && <span className={`text-sm ${overdue ? 'font-medium text-danger' : 'text-muted'}`}>{overdue ? 'Overdue, ' : ''}{date(t.due_date)}</span>}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

export function MyWork(data: WorkspaceData) {
  return (
    <>
      <PageHeader title="My work" subtitle="Your open tasks, soonest first." />
      <TaskList data={data} canAdd={rankOf(data.org.data!.role) >= 20} />
    </>
  );
}
