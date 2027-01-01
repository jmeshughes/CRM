import { describe, expect, it } from 'vitest';
import { addDays, daysBetween } from './queue';

describe('date maths', () => {
  it('handles month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(daysBetween('2026-12-30', '2027-01-01')).toBe(2);
  });
});
