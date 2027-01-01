import { describe, expect, it } from 'vitest';
import { inWords, isDue, minutesUntil } from './due';

describe('reminders', () => {
  it('counts down and stops nagging', () => {
    expect(minutesUntil('14:00', '13:50:12')).toBe(10);
    expect(isDue(11)).toBe(false);
    expect(isDue(10)).toBe(true);
    expect(isDue(-31)).toBe(false);
    expect(inWords(1)).toBe('in 1 minute');
    expect(inWords(-5)).toBe('5 minutes ago');
  });
});
