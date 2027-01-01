import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { ActionForm, Alert, Field, Skeleton } from '../../app/ui';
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
    <section className="space-y-3">
      <h3 className="text-lg font-semibold">{leadId ? 'Tasks' : 'To do'}</h3>
      {canAdd && (
        <details>
          <summary className="link list-none text-muted">+ Add a task</summary>
          <div className="pt-3">
          <ActionForm submit="Add task" action={async (d) => {
            must(await supabase.from('tasks').insert({
              organisation_id: orgId, opportunity_id: leadId ?? null, assignee_id: userId,
              title: String(d.get('title')), due_date: String(d.get('due')) || null,
            }).select('id'));
            await tasks.refetch();
          }}>
            <div className="grid gap-3">
              <Field label="Task" name="title" maxLength={200} />
              <Field label="Due" name="due" type="date" required={false} />
            </div>
          </ActionForm>
          </div>
        </details>
      )}
      {action.error && <div className=""><Alert>{action.error}</Alert></div>}
      {tasks.error && <div className=""><Alert>{tasks.error.message}</Alert></div>}
      {tasks.isPending && <Skeleton />}
      {tasks.data?.length === 0 && <p className="text-muted">No tasks.</p>}
      <ul className="divide-y divide-line">
        {tasks.data?.map((t) => {
          const overdue = !t.completed_at && !!t.due_date && t.due_date < today;
          return (
            <li key={t.id} className="flex flex-wrap items-center gap-3 py-2.5">
              <input type="checkbox" className="size-5 accent-ink" aria-label={`Done: ${t.title}`} checked={!!t.completed_at}
                onChange={(e) => void action.run(supabase.from('tasks').update({ completed_at: e.target.checked ? new Date().toISOString() : null }).eq('id', t.id))} />
              <span className={`flex-1 ${t.completed_at ? 'text-muted line-through' : ''}`}>{t.title}</span>
              {!leadId && t.opportunity_id && <Link className="link text-sm" to={`/o/${orgId}/leads/${t.opportunity_id}`}>Open lead</Link>}
              {t.due_date && <span className={`text-sm ${overdue ? 'font-medium text-danger' : 'text-muted'}`}>{overdue ? 'Overdue, ' : ''}{date(t.due_date)}</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

