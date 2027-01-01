/** Sorts the Leads list into what to do about each one. */
import { quietDays } from '../deck/rules';
import { daysBetween } from './queue';

export type GroupKey = 'needs' | 'new' | 'track' | 'closed';

export const GROUPS: { key: GroupKey; title: string; colour: string }[] = [
  { key: 'needs', title: 'Needs you', colour: 'var(--color-coral)' },
  { key: 'new', title: 'New', colour: 'var(--color-lime)' },
  { key: 'track', title: 'On track', colour: 'var(--color-mint)' },
  { key: 'closed', title: 'Won and lost', colour: 'var(--color-line)' },
];

type Lead = { kind: 'open' | 'won' | 'lost'; value: number; next_follow_up: string | null; lastContact: string | null; created: string };

export function groupOf(l: Lead, today: string): GroupKey {
  if (l.kind !== 'open') return 'closed';
  if (l.next_follow_up) return l.next_follow_up <= today ? 'needs' : 'track';
  if (quietDays(l, today) >= 2) return 'needs';
  return l.lastContact ? 'track' : 'new';
}

/** A few words saying why, shown on the row. */
export function statusOf(l: Lead, today: string) {
  if (l.kind !== 'open') return l.kind === 'won' ? 'Won' : 'Lost';
  if (l.next_follow_up) {
    const days = daysBetween(today, l.next_follow_up);
    return days < 0 ? 'Overdue' : days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : `Due in ${days} days`;
  }
  const quiet = quietDays(l, today);
  if (quiet >= 2) return `Quiet ${quiet} days`;
  return l.lastContact ? 'Just contacted' : 'Not contacted yet';
}
