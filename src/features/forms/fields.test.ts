import { describe, expect, it } from 'vitest';
import { checkDraft, starter, STARTING_POINTS } from './fields';

describe('form builder', () => {
  it('accepts the starter form and rejects unusable ones', () => {
    expect(checkDraft(starter())).toHaveProperty('form');
    expect(checkDraft({ ...starter(), name: ' ' })).toHaveProperty('problem');
    expect(checkDraft({ ...starter(), privacy_url: 'javascript:alert(1)' })).toHaveProperty('problem');
    expect(checkDraft({ ...starter(), fields: [{ id: '1', label: 'Job', type: 'choice', required: true, options: ['One', ' One '] }] })).toHaveProperty('problem');
  });
  it('has ready-made forms that can be saved as they are', () => {
    for (const s of STARTING_POINTS.filter((p) => p.name !== 'Blank')) expect(checkDraft(s.make()), s.name).toHaveProperty('form');
  });
});
