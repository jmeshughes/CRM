import { describe, expect, it } from 'vitest';
import { buildQueue, channelFor, heatOf, score, streak, weekStart, whyNow, type DeckLead } from './rules';

const lead = (over: Partial<DeckLead>): DeckLead => ({
  id: 'x', name: 'Alex Morgan', first: 'Alex', company: '', value: 100, kind: 'open', owner_id: 'me', stageName: 'Contacted',
  probability: 20, next_follow_up: null, follow_up_method: null, last_contact_type: null, lastContact: null, created: '2027-01-01',
  phone: '01632 960000', email: 'a@example.test', ...over,
});
const today = '2027-01-08';

describe('deck rules', () => {
  it('only queues your open leads that need you, new ones first then by value', () => {
    const queue = buildQueue([
      lead({ id: 'due', value: 500, next_follow_up: '2027-01-07', lastContact: '2027-01-01' }),
      lead({ id: 'new', value: 10, created: today }),
      lead({ id: 'later', next_follow_up: '2027-01-09' }),
      lead({ id: 'theirs', owner_id: 'them', next_follow_up: today }),
      lead({ id: 'won', kind: 'won', next_follow_up: today }),
      lead({ id: 'fresh', lastContact: today }),
    ], 'me', false, today);
    expect(queue.map((l) => l.id)).toEqual(['new', 'due']);
  });
  it('picks the way to get in touch', () => {
    expect(channelFor(lead({}))).toBe('call');
    expect(channelFor(lead({ last_contact_type: 'email' }))).toBe('email');
    expect(channelFor(lead({ last_contact_type: 'email', follow_up_method: 'call' }))).toBe('call');
    expect(channelFor(lead({ phone: null }))).toBe('email');
    expect(channelFor(lead({ phone: null, email: null }))).toBeNull();
  });
  it('explains why now', () => {
    expect(whyNow(lead({ lastContact: '2027-01-01', next_follow_up: '2027-01-06' }), today, false)).toBe('Follow-up was due 2 days ago. At Contacted.');
    expect([heatOf(1), heatOf(2), heatOf(6)]).toEqual(['hot', 'cooling', 'cold']);
  });
  it('scores the best result once per lead per day', () => {
    const e = (outcome: string, l: string | null = 'a') => ({ day: today, lead: l, outcome });
    expect(score([e('spoke'), e('advanced'), e('spoke'), e('no_reply', 'b'), e('task', null)])).toEqual({ points: 60, count: 2, marks: ['advanced', 'task'] });
  });
  it('keeps a streak across a weekend and while today is still open', () => {
    // 2027-01-08 is a Friday; the 2nd and 3rd are a weekend
    expect(streak(['2027-01-01', '2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07'], today)).toBe(5);
    expect(streak(['2027-01-05', '2027-01-07'], today)).toBe(1);
    expect(weekStart('2027-01-10')).toBe('2027-01-04');
  });
});
