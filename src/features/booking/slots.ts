export type Slot = { day: string; at: string };

/** Open times grouped by day, in the order given. */
export const byDay = (slots: Slot[]) => Object.entries(slots.reduce<Record<string, string[]>>((all, s) => { (all[s.day] ??= []).push(s.at); return all; }, {}));
export const dayName = (day: string) => new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
