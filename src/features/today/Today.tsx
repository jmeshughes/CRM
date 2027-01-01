import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { Alert } from '../../app/ui';
import { rankOf } from '../../lib/permissions';
import { must, supabase } from '../../lib/supabase';
import { Confetti } from '../deck/Confetti';
import { Deck, type Card, type Outcome } from '../deck/Deck';
import { logContact } from '../deck/log';
import { GoalRing } from '../deck/GoalRing';
import { celebrate } from '../fun/celebrate';
import { PowerHour } from '../fun/PowerHour';
import { UseTemplate } from '../templates/UseTemplate';
import { buildQueue, channelFor, type DeckLead } from '../deck/rules';
import { DAILY_GOAL, useStats } from '../deck/stats';
import { money } from '../leads/format';
import { useLeads } from '../leads/queries';
import { addDays } from '../leads/queue';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';
import { TaskList } from '../tasks/TaskList';

type Undo = () => PromiseLike<{ error: { message: string } | null }>;

export function Today(data: WorkspaceData) {
  const { org, orgId, userId } = data;
  const { currency, timezone, role } = org.data!;
  const client = useQueryClient();
  const { rows, stages, isPending, error } = useLeads(data);
  const stats = useStats(orgId, userId, timezone);
  const today = stats.today;
  const tasks = useQuery({
    queryKey: ['tasks', orgId, userId, 'due'],
    queryFn: async () => must(await supabase.from('tasks').select('*').eq('organisation_id', orgId)
      .eq('assignee_id', userId).is('completed_at', null).lte('due_date', today).order('due_date').limit(100)),
  });
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState('');
  const [undo, setUndo] = useState<Undo>();
  const [burst, setBurst] = useState(0);
  /** cards worked in a row, without putting one off */
  const [combo, setCombo] = useState(0);
  /** cards finished on this screen, so they stay gone while the data reloads */
  const [gone, setGone] = useState<string[]>([]);

  const dayIn = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(new Date(iso));
  const leads = rows.map((l): DeckLead => ({
    ...l, first: l.contacts?.first_name || l.name, phone: l.contacts?.phone ?? null, email: l.contacts?.email ?? null,
    lastContact: l.last_contact_at ? dayIn(l.last_contact_at) : null, created: dayIn(l.created_at),
  }));
  const queue = buildQueue(leads, userId, rankOf(role) >= 30, today);
  const biggest = leads.filter((l) => l.kind === 'open' && l.owner_id === userId).sort((a, b) => b.value - a.value)[0];
  const canEdit = (owner: string | null) => rankOf(role) >= 30 || (rankOf(role) >= 20 && owner === userId);
  const cards: Card[] = [
    ...queue.map((l): Card => ({ type: 'lead', id: l.id, lead: l, biggest: l.id === biggest?.id && l.value > 0, canEdit: canEdit(l.owner_id) })),
    ...(tasks.data ?? []).map((t): Card => ({ type: 'task', id: t.id, title: t.title, due: t.due_date, leadId: t.opportunity_id, leadName: rows.find((l) => l.id === t.opportunity_id)?.name ?? '' })),
  ].filter((c) => !gone.includes(c.id));

  async function onOutcome(card: Card, outcome: Outcome) {
    setFailed('');
    const tomorrow = addDays(today, 1);
    let call: PromiseLike<{ error: { message: string } | null }>;
    let back: Undo | undefined;
    let text = 'Back tomorrow.';
    if (card.type === 'task') {
      const set = (patch: { completed_at?: string | null; due_date?: string | null }) => supabase.from('tasks').update(patch).eq('id', card.id);
      if (outcome.kind === 'done') {
        if (outcome.note.trim() && card.leadId) {
          const noted = await supabase.from('activities').insert({ organisation_id: orgId, opportunity_id: card.leadId, type: 'note', body: outcome.note.trim() });
          if (noted.error) { setFailed(noted.error.message); return false; }
        }
        call = set({ completed_at: new Date().toISOString() }); back = () => set({ completed_at: null }); text = '+10. Nice one.';
      }
      else { call = set({ due_date: tomorrow }); back = () => set({ due_date: card.due }); }
    } else if (outcome.kind === 'contact') {
      const { result } = outcome;
      call = logContact(card.id, today, outcome);
      // at the last open stage there is nowhere further to move, so no bonus
      const lastStage = stages.filter((s) => s.kind === 'open').at(-1)?.id === rows.find((l) => l.id === card.id)?.stage_id;
      text = result === 'won' ? '+50. That is how it’s done!' : result === 'booked' ? (lastStage ? '+10. Booked in.' : '+50. Moved forward.')
        : result === 'spoke' ? (stats.done >= 2 ? 'You’re flying.' : '+10. Nice one.') : 'No answer. Back tomorrow.';
    } else {
      const set = (date: string | null) => supabase.from('opportunities').update({ next_follow_up: date }).eq('id', card.id);
      call = set(tomorrow);
      back = () => set(card.lead.next_follow_up);
    }
    const saved = await call;
    if (saved.error) { setFailed(saved.error.message); return false; }
    setGone((g) => [...g, card.id]);
    setCombo((c) => (outcome.kind === 'later' ? 0 : c + 1));
    if (outcome.kind === 'contact' && outcome.result === 'won' && card.type === 'lead') celebrate(money(card.lead.value, currency));
    setMessage(text);
    setUndo(back ? () => async () => { const r = await back!(); if (!r.error) setGone((g) => g.filter((id) => id !== card.id)); return r; } : undefined);
    const won = outcome.kind === 'contact' && (outcome.result === 'won' || outcome.result === 'booked');
    if (won || (cards.length === 1 && outcome.kind !== 'later')) { setBurst((n) => n + 1); setTimeout(() => setBurst(0), 2400); }
    await client.invalidateQueries();
    return true;
  }

  async function runUndo() {
    const call = undo!;
    setUndo(undefined);
    const result = await call();
    setMessage(result.error ? result.error.message : 'Undone.');
    await client.invalidateQueries();
  }

  const loading = isPending || tasks.isPending;
  const count = cards.length;
  const slots = Math.max(DAILY_GOAL, Math.min(stats.marks.length, 12));
  const marks = [...stats.marks].reverse();
  const colour = (mark: string | undefined) => !mark ? 'bg-dot' : mark === 'won' || mark === 'advanced' ? 'bg-mint' : 'bg-lime';

  return (
    <div className="mx-auto flex w-full max-w-[68.75rem] flex-col gap-8 px-4 py-5 text-white xl:flex-row xl:items-start xl:px-8">
      <section aria-label="Your deck" className="mx-auto flex w-full max-w-[36.25rem] min-w-0 flex-1 flex-col gap-3 xl:min-h-[calc(100dvh-2.5rem)]">
        <h1 className="sr-only">Today</h1>
        <div className="flex gap-1.5" role="img" aria-label={`${stats.done} of ${DAILY_GOAL} done today`}>
          {Array.from({ length: slots }, (_, i) => <span key={i} className={`h-2.5 flex-1 rounded-full ${colour(marks[i])}`} />)}
        </div>
        <p role="status" className="min-h-7 text-center text-lg font-semibold text-lime">
          {message || (loading ? 'Loading your day…' : count ? `${count} ${count === 1 ? 'card' : 'cards'}. About ${Math.max(1, count * 3)} minutes.` : '')}
          {undo && <button type="button" className="ml-3 text-muted-navy underline" onClick={() => void runUndo()}>Undo</button>}
        </p>
        {combo >= 3 && <p key={combo} className="enter chip self-center bg-coral text-lg">🔥 On fire ×{combo}</p>}
        {(failed || error || tasks.error || stats.error) && <div className="rounded-2xl bg-surface p-3"><Alert>{failed || (error ?? tasks.error ?? stats.error)!.message}</Alert></div>}
        {!loading && (
          <Deck cards={cards} today={today} currency={currency} base={`/o/${orgId}`} onOutcome={onOutcome}
            extra={(card, emailed) => card.type === 'lead' && card.lead.email
              ? <UseTemplate key={card.id} orgId={orgId} leadId={card.id} stageId={rows.find((l) => l.id === card.id)?.stage_id ?? ''} contacted={!!card.lead.lastContact} email={card.lead.email} onSent={emailed} className="btn btn-small bg-white/10 text-white"
                  values={{ first_name: card.lead.first, company: card.lead.company, my_name: data.members.data?.find((m) => m.user_id === userId)?.name ?? '' }} />
              : null}
            empty={
            <div className="enter flex flex-1 flex-col items-center justify-center gap-4 py-16 text-center">
              <p className="text-6xl leading-none font-extrabold text-lime">{rows.length ? 'Day cleared.' : 'No leads yet.'}</p>
              <p className="text-xl">{rows.length ? `${stats.done} done, ${stats.points} points today.` : 'Add your first one and it will be waiting here.'}</p>
              {rankOf(role) >= 20 && <Link className="btn rounded-full bg-white text-navy" to={`/o/${orgId}/leads?new`}>Add a lead</Link>}
            </div>
          } />
        )}
      </section>

      <aside className="mx-auto w-full max-w-[36.25rem] space-y-4 xl:w-[20rem] xl:shrink-0">
        <div className="flex items-center gap-5 rounded-[1.75rem] bg-cobalt p-6">
          <GoalRing done={stats.done} goal={DAILY_GOAL} />
          <div><p className="text-3xl leading-none font-extrabold">{stats.done} of {DAILY_GOAL}</p><p>{stats.points} points today</p></div>
        </div>
        <PowerHour userId={userId} done={stats.done} today={today} />
        {cards.length > 1 && <>
          <h2 className="text-xl font-extrabold">Up next</h2>
          <ul className="space-y-2">
            {cards.slice(1, 4).map((c) => (
              <li key={c.id} className="flex justify-between gap-3 rounded-2xl bg-night px-4 py-3">
                <span className="min-w-0">
                  <b className="block truncate">{c.type === 'lead' ? c.lead.name : c.title}</b>
                  <span className="text-sm text-muted-navy">{c.type === 'task' ? 'Task' : channelFor(c.lead) === 'email' ? 'Email' : channelFor(c.lead) === 'meeting' ? 'Meeting' : 'Call'}</span>
                </span>
                {c.type === 'lead' && <b className="tabular-nums">{money(c.lead.value, currency)}</b>}
              </li>
            ))}
          </ul>
        </>}
        <div className="rounded-[1.75rem] bg-surface p-5 text-ink"><TaskList data={data} canAdd={rankOf(role) >= 20} /></div>
      </aside>
      {burst > 0 && <Confetti key={burst} />}
    </div>
  );
}
