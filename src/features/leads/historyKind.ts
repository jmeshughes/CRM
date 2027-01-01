/** What one history entry was, in plain words, and which colour family it belongs to. */
export type Kind = 'call' | 'missed' | 'email' | 'meeting' | 'note' | 'won' | 'moved' | 'update';

/** Text the app writes itself when no note was typed. The title already says it. */
const FILLER = ['Spoke to them', 'Sent an email', 'No reply'];

export function describeEntry(a: { type: string; outcome: string | null; body: string }): { kind: Kind; title: string; body: string } {
  const said = FILLER.includes(a.body) ? '' : a.body;
  if (a.type === 'system') {
    if (a.outcome === 'won') return { kind: 'won', title: 'Won the deal', body: '' };
    return { kind: a.body.startsWith('Moved to ') ? 'moved' : 'update', title: a.body, body: '' };
  }
  if (a.outcome === 'no_reply') return { kind: 'missed', title: a.type === 'email' ? 'Email, no reply' : a.type === 'meeting' ? 'Meeting didn’t happen' : 'Call, no answer', body: said };
  if (a.type === 'call') return { kind: 'call', title: 'Phone call', body: said };
  if (a.type === 'email') return { kind: 'email', title: 'Email', body: said };
  if (a.type === 'meeting') return { kind: 'meeting', title: 'Meeting', body: said };
  return { kind: 'note', title: 'Note', body: said };
}
