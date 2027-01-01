import { describe, expect, it } from 'vitest';
import { checkDraft, starter } from './fields';

describe('form builder', () => {
  it('accepts the starter form and rejects unusable ones', () => {
    expect(checkDraft(starter())).toHaveProperty('form');
    expect(checkDraft({ ...starter(), name: ' ' })).toHaveProperty('problem');
    expect(checkDraft({ ...starter(), privacy_url: 'javascript:alert(1)' })).toHaveProperty('problem');
    expect(checkDraft({ ...starter(), fields: [{ id: '1', label: 'Job', type: 'choice', required: true, options: ['One', ' One '] }] })).toHaveProperty('problem');
  });
});
