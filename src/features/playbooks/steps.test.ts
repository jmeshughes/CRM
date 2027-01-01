import { describe, expect, it } from 'vitest';
import { readSteps, when } from './steps';

describe('playbook steps', () => {
  it('reads good steps and refuses nonsense', () => {
    expect(readSteps([{ day: 0, method: 'call', what: 'Ring' }])).toHaveLength(1);
    expect(readSteps([{ day: 'x' }])).toEqual([]);
    expect(readSteps(null)).toEqual([]);
  });
  it('says when in plain words', () => {
    expect(when(0, true)).toBe('Today');
    expect(when(1, false)).toBe('1 day later');
    expect(when(3, true)).toBe('3 days from now');
  });
});
