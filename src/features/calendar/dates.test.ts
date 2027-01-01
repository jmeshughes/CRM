import { describe, expect, it } from 'vitest';
import { shift, visibleDays } from './dates';

describe('calendar dates', () => {
  it('shows Monday to Sunday', () => {
    expect(visibleDays('2027-01-01', 'week')).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
  });
  it('covers a whole month in whole weeks', () => {
    const days = visibleDays('2027-01-15', 'month');
    expect([days[0], days.at(-1), days.length]).toEqual(['2026-12-28', '2027-01-31', 35]);
  });
  it('steps across a year', () => {
    expect(shift('2027-01-31', 'month', -1)).toBe('2026-12-01');
    expect(shift('2026-12-29', 'week', 1)).toBe('2027-01-05');
  });
});
