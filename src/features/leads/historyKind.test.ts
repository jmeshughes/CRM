import { describe, expect, it } from 'vitest';
import { describeEntry } from './historyKind';

const entry = (type: string, body: string, outcome: string | null = null) => describeEntry({ type, body, outcome });

describe('describeEntry', () => {
  it('tells a missed call from one that connected', () => {
    expect(entry('call', 'No reply', 'no_reply')).toEqual({ kind: 'missed', title: 'Call, no answer', body: '' });
    expect(entry('call', 'Wants a quote', 'spoke')).toEqual({ kind: 'call', title: 'Phone call', body: 'Wants a quote' });
  });
  it('picks out wins, stage moves and other updates', () => {
    expect(entry('system', 'Moved to Won', 'won').kind).toBe('won');
    expect(entry('system', 'Moved to Qualified').kind).toBe('moved');
    expect(entry('system', 'Lead created').kind).toBe('update');
  });
});
