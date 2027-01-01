import { streak } from '../deck/rules';

export const GOAL_PER_PERSON = 10;

export type Row = { user_id: string; name: string; points: number; conversations: number; moved: number; first_reply_seconds: number | null; active_days: string[] };

export const duration = (seconds: number) => {
  const minutes = Math.max(1, Math.round(seconds / 60));
  return minutes < 60 ? `${minutes} min` : minutes < 1440 ? `${Math.round(minutes / 60)} hr` : `${Math.round(minutes / 1440)} days`;
};

/** Top three plus your own place, so nobody is shown as last. */
export function ranking(rows: Row[], userId: string) {
  const sorted = [...rows].sort((a, b) => b.points - a.points || b.conversations - a.conversations || a.name.localeCompare(b.name));
  // equal points share a place
  const placed = sorted.map((r) => ({ ...r, place: 1 + sorted.filter((o) => o.points > r.points).length }));
  const shown = placed.filter((r, i) => (i < 3 && r.points > 0) || r.user_id === userId);
  return shown;
}

export function badges(rows: Row[], today: string) {
  const best = (label: string, value: (r: Row) => number, text: (v: number) => string, lowest = false) => {
    const scored = rows.map((r) => ({ r, v: value(r) })).filter((x) => x.v > 0);
    if (!scored.length) return [];
    const top = (lowest ? Math.min : Math.max)(...scored.map((x) => x.v));
    return [{ label, text: text(top), names: new Intl.ListFormat('en-GB').format(scored.filter((x) => x.v === top).map((x) => x.r.name)) }];
  };
  return [
    ...best('Most conversations', (r) => r.conversations, (v) => `${v}`),
    ...best('Most deals moved forward', (r) => r.moved, (v) => `${v}`),
    ...best('Fastest first reply', (r) => r.first_reply_seconds ?? 0, duration, true),
    ...best('Longest streak', (r) => streak(r.active_days, today), (v) => `${v} ${v === 1 ? 'day' : 'days'}`),
  ];
}

export function teamGoal(rows: Row[]) {
  const done = rows.reduce((t, r) => t + r.conversations, 0);
  const goal = rows.length * GOAL_PER_PERSON;
  return { done, goal, percent: goal ? Math.min(100, Math.round((done / goal) * 100)) : 0 };
}
