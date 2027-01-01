import { describe, expect, it } from 'vitest';
import { groupOf, statusOf } from './groups';

const lead = (patch = {}) => ({ kind: 'open' as const, value: 1, next_follow_up: null, lastContact: null, created: '2027-01-10', ...patch });
const today = '2027-01-10';

describe('lead groups', () => {
  it('puts due, overdue and quiet leads under Needs you', () => {
    for (const l of [lead({ next_follow_up: today }), lead({ next_follow_up: '2027-01-08' }), lead({ created: '2027-01-01' })]) expect(groupOf(l, today)).toBe('needs');
  });
  it('separates new, on track and closed', () => {
    expect(groupOf(lead(), today)).toBe('new');
    expect(groupOf(lead({ next_follow_up: '2027-01-12' }), today)).toBe('track');
    expect(groupOf(lead({ kind: 'won', next_follow_up: '2027-01-01' }), today)).toBe('closed');
  });
  it('says why in plain words', () => {
    expect(statusOf(lead({ next_follow_up: '2027-01-11' }), today)).toBe('Due tomorrow');
    expect(statusOf(lead({ created: '2027-01-05' }), today)).toBe('Quiet 5 days');
  });
});
