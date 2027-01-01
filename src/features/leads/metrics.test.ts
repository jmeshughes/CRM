import { describe, expect, it } from 'vitest';
import { metrics, type LeadFigures } from './metrics';

const lead = (over: Partial<LeadFigures>): LeadFigures =>
  ({ value: 100, kind: 'open', probability: 50, next_follow_up: null, owner_id: 'u', ...over });

describe('metrics', () => {
  it('handles no leads without inventing a conversion rate', () => {
    expect(metrics([], '2027-01-01').conversion).toBeNull();
  });
  it('separates open, weighted and won values', () => {
    const m = metrics([lead({}), lead({ kind: 'won', value: 300 }), lead({ kind: 'lost' })], '2027-01-01');
    expect([m.pipelineValue, m.weightedValue, m.wonValue, m.conversion]).toEqual([100, 50, 300, 50]);
  });
  it('counts overdue and unassigned open leads only', () => {
    const m = metrics([
      lead({ next_follow_up: '2026-12-31', owner_id: null }),
      lead({ next_follow_up: '2027-01-01' }),
      lead({ next_follow_up: '2026-12-01', kind: 'lost' }),
    ], '2027-01-01');
    expect([m.overdue, m.unassigned]).toEqual([1, 1]);
  });
});
