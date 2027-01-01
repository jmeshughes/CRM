import { useQuery } from '@tanstack/react-query';
import { must, supabase } from '../../lib/supabase';
import { todayIn } from '../leads/format';
import { score, streak, type Event } from './rules';

export const DAILY_GOAL = 5;

const dayOf = (iso: string, timeZone: string) => new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date(iso));

/** What you have done in the last 90 days, from the lead history and completed tasks. */
export function useStats(orgId: string | undefined, userId: string, timezone: string) {
  const query = useQuery({
    queryKey: ['stats', orgId, userId],
    enabled: !!orgId,
    queryFn: async () => {
      const since = new Date(Date.now() - 90 * 86_400_000).toISOString();
      const [activities, tasks] = await Promise.all([
        supabase.from('activities').select('created_at,outcome,type,opportunity_id').eq('organisation_id', orgId!)
          .eq('actor_id', userId).not('outcome', 'is', null).gte('created_at', since).order('created_at', { ascending: false }).limit(1000),
        supabase.from('tasks').select('completed_at').eq('organisation_id', orgId!)
          .eq('assignee_id', userId).gte('completed_at', since).order('completed_at', { ascending: false }).limit(1000),
      ]);
      return { activities: must(activities), tasks: must(tasks) };
    },
  });
  const activities = (query.data?.activities ?? []).map((a) => ({ ...a, day: dayOf(a.created_at, timezone) }));
  const events: Event[] = [
    ...activities.map((a) => ({ day: a.day, lead: a.opportunity_id, outcome: a.outcome })),
    ...(query.data?.tasks ?? []).map((t) => ({ day: dayOf(t.completed_at!, timezone), lead: null, outcome: 'task' })),
  ];
  const today = todayIn(timezone);
  const total = score(events.filter((e) => e.day === today));
  return {
    today, events, activities,
    points: total.points,
    done: total.count,
    /** one entry per thing done today, newest first */
    marks: total.marks,
    streak: streak(events.map((e) => e.day), today),
    error: query.error,
  };
}
