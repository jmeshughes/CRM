/** The rules behind Today: what is on a card, why now, points and streak. No AI, no guessing. */
import { addDays, daysBetween } from '../leads/queue';

export type Channel = 'call' | 'email' | 'meeting';
export type Heat = 'hot' | 'cooling' | 'cold';

export type DeckLead = {
  id: string; name: string; first: string; company: string; value: number; kind: 'open' | 'won' | 'lost';
  owner_id: string | null; stageName: string; probability: number; next_follow_up: string | null;
  follow_up_method: string | null; last_contact_type: string | null;
  /** YYYY-MM-DD in the workspace's time zone */
  lastContact: string | null; created: string; phone: string | null; email: string | null;
};

export const HEAT: Record<Heat, { label: string; colour: string; width: string }> = {
  hot: { label: 'Hot', colour: 'var(--color-mint)', width: '95%' },
  cooling: { label: 'Cooling', colour: 'var(--color-amber)', width: '60%' },
  cold: { label: 'Going cold', colour: 'var(--color-coral)', width: '25%' },
};

export const quietDays = (l: Pick<DeckLead, 'lastContact' | 'created'>, today: string) =>
  Math.max(0, daysBetween(l.lastContact ?? l.created, today));

export const heatOf = (days: number): Heat => (days >= 6 ? 'cold' : days >= 2 ? 'cooling' : 'hot');

const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;

/** The way to get in touch: what you chose last time, else what you last did, else a call. */
export function channelFor(l: DeckLead): Channel | null {
  if (l.follow_up_method === 'meeting') return 'meeting';
  const wanted: Channel = l.follow_up_method === 'email' || (!l.follow_up_method && l.last_contact_type === 'email') ? 'email' : 'call';
  if (wanted === 'call') return l.phone ? 'call' : l.email ? 'email' : null;
  return l.email ? 'email' : l.phone ? 'call' : null;
}

export function preference(l: DeckLead) {
  if (l.follow_up_method) return `You chose ${l.follow_up_method === 'email' ? 'email' : l.follow_up_method === 'meeting' ? 'a meeting' : 'a call'} for next time.`;
  if (l.last_contact_type) return `Your last contact was ${l.last_contact_type === 'meeting' ? 'a meeting' : `by ${l.last_contact_type === 'email' ? 'email' : 'phone'}`}.`;
  return 'No contact yet.';
}

export function whyNow(l: DeckLead, today: string, biggest: boolean) {
  const parts: string[] = [];
  const quiet = quietDays(l, today);
  if (!l.lastContact) parts.push(quiet === 0 ? 'New today. Fast replies win more work.' : `Waiting ${days(quiet)} for a first reply.`);
  else if (l.next_follow_up && l.next_follow_up < today) parts.push(`Follow-up was due ${days(daysBetween(l.next_follow_up, today))} ago.`);
  else if (l.next_follow_up === today) parts.push('Follow-up is due today.');
  else parts.push(`No next step set, and quiet for ${days(quiet)}.`);
  if (biggest) parts.push('Your biggest open deal.');
  else if (l.stageName) parts.push(`At ${l.stageName}.`);
  return parts.join(' ');
}

export function opener(l: DeckLead) {
  if (!l.lastContact) return 'Thanks for getting in touch. What are you hoping to get done?';
  if (l.probability >= 60) return 'Do you have any questions about what we sent over?';
  if (l.probability >= 40) return 'Shall we put a date in to go through it?';
  return 'I wanted to check in. Is now still a good time?';
}

/** Open leads that need you today: new ones first, then due, then quiet ones. Biggest value first within each. */
export function buildQueue<T extends DeckLead>(leads: T[], userId: string, includeUnassigned: boolean, today: string): T[] {
  const rank = (l: T) => (!l.lastContact && quietDays(l, today) <= 1 ? 0 : l.next_follow_up ? 1 : 2);
  return leads
    .filter((l) => l.kind === 'open' && (l.owner_id === userId || (includeUnassigned && !l.owner_id)))
    .filter((l) => (l.next_follow_up ? l.next_follow_up <= today : !l.lastContact || quietDays(l, today) >= 2))
    .sort((a, b) => rank(a) - rank(b) || b.value - a.value || a.name.localeCompare(b.name));
}

export type Event = { day: string; lead: string | null; outcome: string | null };

const SCORE: Record<string, number> = { won: 50, advanced: 50, spoke: 10, sent: 10, task: 10 };

/** Points reward results: one score per lead per day, the best thing that happened. `marks` drives the progress bar. */
export function score(events: Event[]) {
  const best = new Map<string, { points: number; outcome: string }>();
  events.forEach((e, i) => {
    const outcome = e.outcome ?? '';
    const points = SCORE[outcome] ?? 0;
    const key = `${e.day}:${e.lead ?? `task${i}`}`;
    if (points > (best.get(key)?.points ?? 0)) best.set(key, { points, outcome });
  });
  const values = [...best.values()];
  return { points: values.reduce((t, v) => t + v.points, 0), count: values.length, marks: values.map((v) => v.outcome) };
}

const weekend = (day: string) => [0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay());

/** Working days in a row with something done. Weekends never break it, and today still counts as open. */
export function streak(activeDays: Iterable<string>, today: string) {
  const active = new Set(activeDays);
  let count = 0;
  for (let day = today, i = 0; i < 800; day = addDays(day, -1), i++) {
    if (weekend(day)) continue;
    if (active.has(day)) count++;
    else if (day !== today) break;
  }
  return count;
}

export const weekStart = (day: string) => addDays(day, -((new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7));
