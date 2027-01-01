/** Date maths and grouping for the Today screen. Dates are YYYY-MM-DD. */
export function addDays(date: string, days: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);

export function followUpGroups<T extends { kind: string; next_follow_up: string | null }>(leads: T[], today: string) {
  const open = leads.filter((l) => l.kind === 'open');
  const byDate = (a: T, b: T) => (a.next_follow_up ?? '').localeCompare(b.next_follow_up ?? '');
  const week = addDays(today, 7);
  return [
    { title: 'Overdue', rows: open.filter((l) => l.next_follow_up && l.next_follow_up < today).sort(byDate) },
    { title: 'Due today', rows: open.filter((l) => l.next_follow_up === today) },
    { title: 'Next 7 days', rows: open.filter((l) => l.next_follow_up && l.next_follow_up > today && l.next_follow_up <= week).sort(byDate) },
    { title: 'No follow-up set', rows: open.filter((l) => !l.next_follow_up) },
  ];
}
