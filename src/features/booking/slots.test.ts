import { describe, expect, it } from 'vitest';
import { byDay, dayName } from './slots';

describe('booking times', () => {
  it('groups by day and names them', () => {
    expect(byDay([{ day: '2027-01-04', at: '09:00' }, { day: '2027-01-04', at: '09:30' }, { day: '2027-01-05', at: '10:00' }]))
      .toEqual([['2027-01-04', ['09:00', '09:30']], ['2027-01-05', ['10:00']]]);
    expect(dayName('2027-01-04')).toBe('Mon 4 Jan');
  });
});
