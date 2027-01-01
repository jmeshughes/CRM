import { describe, expect, it } from 'vitest';
import { badges, ranking, teamGoal, type Row } from './ranking';

const row = (user_id: string, points: number, over: Partial<Row> = {}): Row =>
  ({ user_id, name: user_id, points, conversations: 0, moved: 0, first_reply_seconds: null, active_days: [], ...over });

describe('leaderboard', () => {
  it('shows the top three and your own place, sharing places on equal points', () => {
    const shown = ranking([row('a', 50), row('b', 50), row('c', 20), row('d', 10), row('me', 0)], 'me');
    expect(shown.map((r) => [r.user_id, r.place])).toEqual([['a', 1], ['b', 1], ['c', 3], ['me', 5]]);
  });
  it('gives badges only for things that happened', () => {
    expect(badges([row('a', 0)], '2027-01-08')).toEqual([]);
    const got = badges([row('a', 0, { first_reply_seconds: 600 }), row('b', 0, { first_reply_seconds: 7200, conversations: 4 })], '2027-01-08');
    expect(got.map((b) => [b.names, b.text])).toEqual([['b', '4'], ['a', '10 min']]);
    expect(teamGoal([row('a', 0, { conversations: 5 }), row('b', 0)])).toEqual({ done: 5, goal: 20, percent: 25 });
  });
});
