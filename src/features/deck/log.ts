import { supabase } from '../../lib/supabase';
import { addDays } from '../leads/queue';
import type { Channel } from './rules';

export type Result = 'spoke' | 'no_reply' | 'booked' | 'won';
export type Contact = { channel: Channel; result: Result; note: string; next: Channel; followUp: string; time: string };

/** Days until the next follow-up, unless the person picks their own. */
export const WAIT: Record<Result, number> = { spoke: 3, no_reply: 1, booked: 2, won: 0 };

/** Saves the note, the outcome, the next follow-up and any stage move in one go. */
export const logContact = (leadId: string, today: string, c: Contact) => supabase.rpc('log_outcome', {
  p_lead: leadId, p_channel: c.channel, p_outcome: c.result === 'no_reply' ? 'no_reply' : c.channel === 'email' ? 'sent' : 'spoke',
  p_note: c.note.trim(), p_method: c.next, p_follow_up: c.followUp || addDays(today, WAIT[c.result]),
  p_move: c.result === 'booked' ? 'next' : c.result === 'won' ? 'won' : 'none',
  p_time: c.time || undefined,
});
