import { daysBetween } from '../leads/queue';

type Act = { day: string; created_at: string; type: string; outcome: string | null; opportunity_id: string };
type Lead = { id: string; kind: string; created_at: string };
export type Badge = { icon: string; name: string; how: string; earned: boolean };

const talked = (a: Act) => a.outcome === 'spoke' || a.outcome === 'sent';

/** Earned from what you have actually done in the last 90 days. `leads` are your own. */
export function badges(activities: Act[], leads: Lead[], streak: number, today: string): Badge[] {
  const perDay = new Map<string, number>();
  activities.filter(talked).forEach((a) => perDay.set(a.day, (perDay.get(a.day) ?? 0) + 1));
  const byLead = (id: string) => activities.filter((a) => a.opportunity_id === id).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const quick = leads.some((l) => {
    const first = byLead(l.id).find((a) => a.type !== 'system' && a.type !== 'note');
    return !!first && Date.parse(first.created_at) - Date.parse(l.created_at) <= 3_600_000;
  });
  const comeback = leads.filter((l) => l.kind === 'won').some((l) => {
    const history = byLead(l.id);
    return history.some((a, i) => i > 0 && daysBetween(history[i - 1]!.day, a.day) >= 7);
  });
  return [
    { icon: '🥇', name: 'First blood', how: 'Have a conversation today', earned: perDay.has(today) },
    { icon: '⚡', name: 'Quick draw', how: 'Reach a new lead within an hour', earned: quick },
    { icon: '🎩', name: 'Hat-trick', how: 'Three conversations in one day', earned: [...perDay.values()].some((n) => n >= 3) },
    { icon: '🔥', name: 'On fire', how: 'A five working day streak', earned: streak >= 5 },
    { icon: '🧟', name: 'Comeback', how: 'Win a lead that went quiet for a week', earned: comeback },
    { icon: '🏆', name: 'Closer', how: 'Win five deals', earned: leads.filter((l) => l.kind === 'won').length >= 5 },
  ];
}
