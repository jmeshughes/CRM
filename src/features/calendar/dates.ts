import { weekStart } from '../deck/rules';
import { addDays } from '../leads/queue';

/** The days on screen: one week, or the whole weeks that cover a month. */
export function visibleDays(anchor: string, view: 'week' | 'month'): string[] {
  const first = view === 'week' ? weekStart(anchor) : weekStart(`${anchor.slice(0, 7)}-01`);
  if (view === 'week') return Array.from({ length: 7 }, (_, i) => addDays(first, i));
  const days: string[] = [];
  for (let d = first; days.length % 7 || d.slice(0, 7) <= anchor.slice(0, 7); d = addDays(d, 1)) days.push(d);
  return days;
}

/** The same screen one step earlier or later. */
export function shift(anchor: string, view: 'week' | 'month', step: 1 | -1) {
  if (view === 'week') return addDays(anchor, 7 * step);
  const d = new Date(`${anchor.slice(0, 7)}-01T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + step);
  return d.toISOString().slice(0, 10);
}
