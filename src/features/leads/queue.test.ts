import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, followUpGroups } from './queue';

describe('today queue', () => {
  it('handles month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(daysBetween('2026-12-30', '2027-01-01')).toBe(2);
  });
  it('groups open leads by follow-up date and ignores closed ones', () => {
    const lead = (next_follow_up: string | null, kind = 'open') => ({ next_follow_up, kind });
    const groups = followUpGroups([lead('2026-12-30'), lead('2027-01-01'), lead('2027-01-05'), lead(null), lead('2026-12-01', 'won'), lead('2027-03-01')], '2027-01-01');
    expect(groups.map((g) => g.rows.length)).toEqual([1, 1, 1, 1]);
  });
});
