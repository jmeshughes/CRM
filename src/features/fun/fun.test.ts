import { describe, expect, it } from 'vitest';
import { badges } from './badges';
import { clock } from './hourClock';
import { level } from './levels';

const act = (day: string, outcome: string, lead = 'l', hour = '10') => ({ day, outcome, opportunity_id: lead, type: 'call', created_at: `${day}T${hour}:00:00Z` });
const earned = (b: ReturnType<typeof badges>) => b.filter((x) => x.earned).map((x) => x.name);

describe('badges', () => {
  it('gives none for nothing', () => expect(earned(badges([], [], 0, '2027-01-10'))).toEqual([]));
  it('spots a quick first contact and a comeback', () => {
    const leads = [{ id: 'l', kind: 'won', created_at: '2027-01-01T09:30:00Z' }];
    expect(earned(badges([act('2027-01-01', 'spoke'), act('2027-01-10', 'spoke')], leads, 5, '2027-01-10'))).toEqual(['First blood', 'Quick draw', 'On fire', 'Comeback']);
  });
});

describe('power hour clock', () => {
  it('counts down in minutes and seconds', () => {
    expect([clock(3_600_000), clock(61_500), clock(-5)]).toEqual(['60:00', '1:02', '0:00']);
  });
});

describe('levels', () => {
  it('moves up at each threshold', () => {
    expect([level(0).name, level(249).toGo, level(250).name, level(5000).name, level(5000).next]).toEqual(['Rookie', 1, 'Hunter', 'Legend', undefined]);
  });
});
