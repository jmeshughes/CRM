import { describe, expect, it } from 'vitest';
import { suggest } from './suggest';

const all = [
  { id: 'new', use_when: 'new', stage_id: null },
  { id: 'missed', use_when: 'no_reply', stage_id: null },
  { id: 'quoted', use_when: 'stage', stage_id: 's6' },
  { id: 'spare', use_when: 'any', stage_id: null },
];
const at = { stageId: 's1', contacted: false, lastOutcome: null };

describe('which email to suggest', () => {
  it('fits the moment', () => {
    expect(suggest(all, at)?.id).toBe('new');
    expect(suggest(all, { ...at, lastOutcome: 'no_reply' })?.id).toBe('missed');
    expect(suggest(all, { ...at, stageId: 's6', contacted: true })?.id).toBe('quoted');
  });
  it('suggests nothing rather than something odd', () => {
    expect(suggest(all, { ...at, contacted: true, lastOutcome: 'spoke' })).toBeUndefined();
  });
});
