import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Alert } from '../../app/ui';
import { addDays } from '../leads/queue';
import { WAIT, type Contact, type Result } from './log';
import type { Channel } from './rules';

export type Draft = { result?: Result; note: string; next: Channel; followUp: string; time: string };

const WORD: Record<Channel, string> = { call: 'Call', email: 'Email', meeting: 'Meeting' };
const TITLE: Record<Channel, string> = { call: 'Call with', email: 'Email to', meeting: 'Meeting with' };
const RESULTS: Record<Channel, [string, string]> = { call: ['We spoke', 'No answer'], email: ['Email sent', 'No reply'], meeting: ['We met', 'Didn’t happen'] };
const choice = (on: boolean) => `min-h-11 rounded-full border-2 px-4 font-semibold transition ${on ? 'border-cobalt bg-cobalt text-white' : 'border-line hover:border-cobalt'}`;

/** A pop-up that stays open until saved or cancelled, so a stray click never loses the notes. */
function Modal({ title, onCancel, children }: { title: string; onCancel: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onCancel(); }}
      className="enter m-auto max-h-[92dvh] w-[min(34rem,94vw)] overflow-y-auto rounded-3xl bg-surface p-6 text-ink shadow-2xl backdrop:bg-night/70">
      <h2 className="mb-4 text-2xl font-extrabold">{title}</h2>
      {children}
    </dialog>
  );
}

function Notes({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <label className="block space-y-1.5">
      <span className="font-semibold">{label}</span>
      <textarea autoFocus rows={4} maxLength={4000} value={value} onChange={(e) => onChange(e.target.value)}
        placeholder="What was said, what they need, what happens next" className="field h-auto! py-3" />
    </label>
  );
}

const Buttons = ({ save, disabled, onCancel }: { save: string; disabled: boolean; onCancel: () => void }) => (
  <div className="flex gap-2 pt-1">
    <button type="submit" className="btn btn-primary flex-1" disabled={disabled}>{save}</button>
    <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
  </div>
);

export function ContactDialog({ name, channel, today, closed, initial, error, onSave, onCancel }: {
  name: string; channel: Channel; today: string; closed?: boolean; initial: Draft; error?: string;
  onSave: (contact: Contact) => void; onCancel: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const { result } = draft;
  const followUp = draft.followUp || addDays(today, WAIT[result ?? 'spoke']);
  const results: [Result, string][] = [
    ['spoke', RESULTS[channel][0]], ['no_reply', RESULTS[channel][1]],
    ...(closed ? [] : [['booked', 'Booked next step'], ['won', 'Won the deal']] as [Result, string][]),
  ];

  return (
    <Modal title={`${TITLE[channel]} ${name}`} onCancel={onCancel}>
      <form className="space-y-4" onSubmit={(e) => {
        e.preventDefault();
        if (!result || busy) return;
        setBusy(true);
        onSave({ channel, result, note: draft.note, next: draft.next, followUp, time: draft.time });
      }}>
        {error && <Alert>{error}</Alert>}
        <div role="group" aria-label="How did it go?" className="space-y-1.5">
          <span className="font-semibold">How did it go?</span>
          <div className="flex flex-wrap gap-2">
            {results.map(([key, label]) => <button key={key} type="button" aria-pressed={result === key} className={choice(result === key)} onClick={() => set(key === 'booked' && result !== key ? { result: key, next: 'meeting' } : { result: key })}>{label}</button>)}
          </div>
        </div>
        <Notes label="Notes" value={draft.note} onChange={(note) => set({ note })} />
        {result !== 'won' && <>
          <div role="group" aria-label="Follow up on" className="space-y-1.5">
            <span className="font-semibold">{result === 'booked' ? 'When is the next step?' : 'Follow up on'}</span>
            <div className="flex flex-wrap items-center gap-2">
              {([['Tomorrow', 1], ['In 3 days', 3], ['Next week', 7]] as const).map(([label, days]) => (
                <button key={label} type="button" aria-pressed={followUp === addDays(today, days)} className={choice(followUp === addDays(today, days))} onClick={() => set({ followUp: addDays(today, days) })}>{label}</button>
              ))}
              <input type="date" aria-label="Follow-up date" min={today} required value={followUp} onChange={(e) => set({ followUp: e.target.value })} className="field w-auto!" />
              <label className="flex items-center gap-2 text-muted">Time (optional)<input type="time" value={draft.time} onChange={(e) => set({ time: e.target.value })} className="field w-auto!" /></label>
            </div>
          </div>
          <div role="group" aria-label="Next time" className="flex items-center gap-2">
            <span className="mr-1 font-semibold">Next time</span>
            {(['call', 'email', 'meeting'] as const).map((c) => <button key={c} type="button" aria-pressed={draft.next === c} className={choice(draft.next === c)} onClick={() => set({ next: c })}>{WORD[c]}</button>)}
          </div>
        </>}
        <Buttons save={result ? 'Save' : 'Choose how it went'} disabled={!result || busy} onCancel={onCancel} />
      </form>
    </Modal>
  );
}

/** For a task that belongs to a lead: an optional note for the lead's history. */
export function TaskDialog({ title, initial, error, onSave, onCancel }: {
  title: string; initial: string; error?: string; onSave: (note: string) => void; onCancel: () => void;
}) {
  const [note, setNote] = useState(initial);
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={title} onCancel={onCancel}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (busy) return; setBusy(true); onSave(note); }}>
        {error && <Alert>{error}</Alert>}
        <Notes label="Anything to add? (optional)" value={note} onChange={setNote} />
        <Buttons save="Mark as done" disabled={busy} onCancel={onCancel} />
      </form>
    </Modal>
  );
}
