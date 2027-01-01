import { useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { money } from '../leads/format';
import { addDays } from '../leads/queue';
import type { Contact, Result } from './log';
import { ContactDialog, TaskDialog, type Draft } from './LogDialog';
import { channelFor, HEAT, heatOf, opener, preference, quietDays, whyNow, type Channel, type DeckLead } from './rules';

export type Card =
  | { type: 'lead'; id: string; lead: DeckLead; biggest: boolean; canEdit: boolean }
  | { type: 'task'; id: string; title: string; due: string | null; leadId: string | null; leadName: string };

export type Outcome =
  | { kind: 'later' }
  | { kind: 'done'; note: string }
  | ({ kind: 'contact' } & Contact);

type Exit = 'right' | 'left' | 'up';
const AWAY: Record<Exit, string> = {
  right: 'translate(120vw,40px) rotate(24deg)', left: 'translate(-120vw,40px) rotate(-24deg)', up: 'translate(0,-130vh) rotate(6deg)',
};
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const button = 'flex min-h-15 items-center justify-center rounded-full px-3 text-center font-extrabold transition hover:brightness-105 active:scale-[0.98] disabled:opacity-50';

/** One card at a time. Swipe or press a button; the card only leaves once the result is saved. */
export function Deck({ cards, today, currency, base, onOutcome, empty, extra }: {
  cards: Card[]; today: string; currency: string; base: string;
  onOutcome: (card: Card, outcome: Outcome) => Promise<boolean>; empty: ReactNode;
  /** more ways to act on the top card; call `emailed` once an email has been opened */
  extra?: (card: Card, emailed: () => void) => ReactNode;
}) {
  const card = cards[0];
  const [drag, setDrag] = useState<{ x: number; y: number }>();
  const [exit, setExit] = useState<{ id: string; to: Exit }>();
  /** the pop-up keeps its own copy of the card, so a background refresh cannot swap it mid-note */
  const [asking, setAsking] = useState<{ card: Card; channel: Channel; draft: Draft; error?: string }>();
  const start = useRef({ x: 0, y: 0 });
  const busy = useRef(false);

  async function commit(target: Card, to: Exit, outcome: Outcome) {
    if (busy.current) return false;
    busy.current = true;
    setDrag(undefined);
    setExit({ id: target.id, to });
    await new Promise((r) => setTimeout(r, calm() ? 0 : 330)); // let the card fly first
    const saved = await onOutcome(target, outcome);
    setExit(undefined); // if saving failed the card comes back, with the error above it
    busy.current = false;
    return saved;
  }

  /** if saving fails, the pop-up comes back with everything still typed in */
  async function save(outcome: Outcome, to: Exit, draft: Draft) {
    const open = asking!;
    setAsking(undefined);
    if (!(await commit(open.card, to, outcome))) setAsking({ ...open, draft, error: 'That did not save. Your notes are still here, so try again.' });
  }

  const dialog = !asking ? null : asking.card.type === 'task'
    ? <TaskDialog title={asking.card.title} initial={asking.draft.note} error={asking.error} onCancel={() => setAsking(undefined)}
        onSave={(note) => void save({ kind: 'done', note }, 'right', { ...asking.draft, note })} />
    : <ContactDialog name={asking.card.lead.name} channel={asking.channel} today={today} initial={asking.draft} error={asking.error}
        onCancel={() => setAsking(undefined)}
        onSave={(c) => void save({ kind: 'contact', ...c }, c.result === 'no_reply' ? 'left' : c.result === 'spoke' ? 'right' : 'up', c)} />;

  if (!card) return <>{empty}{dialog}</>;
  const editable = card.type === 'task' || card.canEdit;
  const channel = card.type === 'lead' ? channelFor(card.lead) : null;

  const ask = (c: Channel, result?: Result) => editable && setAsking({ card, channel: c, draft: { result, note: '', next: c, followUp: '', time: '' } });
  const later = () => void commit(card, 'left', { kind: 'later' });
  /** only a task tied to a lead has somewhere to keep a note */
  const done = () => (card.type === 'task' && card.leadId ? ask('call') : void commit(card, 'right', { kind: 'done', note: '' }));

  const lean = !drag ? '' : drag.y < -60 && Math.abs(drag.y) > Math.abs(drag.x) ? 'up' : drag.x > 40 ? 'right' : drag.x < -40 ? 'left' : '';
  const stamp = { up: ['Big win', 'var(--color-mint)'], right: ['Done', 'var(--color-lime)'], left: ['Tomorrow', '#c5c9ff'] } as const;

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (!editable || busy.current || (e.target as HTMLElement).closest('a,button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, y: e.clientY };
    setDrag({ x: 0, y: 0 });
  };
  const move = (e: PointerEvent) => drag && setDrag({ x: e.clientX - start.current.x, y: e.clientY - start.current.y });
  const up = () => {
    if (!drag) return;
    const { x, y } = drag;
    setDrag(undefined);
    const up_ = y < -110 && Math.abs(y) > Math.abs(x);
    if (x < -100 && !up_) later();
    else if (up_ || x > 100) {
      if (card.type === 'task') done();
      else if (channel) ask(channel, up_ ? 'booked' : undefined);
    }
  };

  const link = channel && channel !== 'meeting' && card.type === 'lead'
    ? (c: Channel) => (c === 'call' ? `tel:${card.lead.phone}` : `mailto:${card.lead.email}`)
    : null;
  const other: Channel = channel === 'call' ? 'email' : 'call';
  const hasOther = card.type === 'lead' && (other === 'call' ? !!card.lead.phone : !!card.lead.email);
  const word = (c: Channel) => (c === 'email' ? 'Email' : 'Call');

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="relative min-h-[27.5rem] [@media(max-height:700px)]:min-h-[24.375rem] flex-1">
        {cards.slice(0, 3).map((c, i) => {
          const top = i === 0;
          const leaving = exit?.id === c.id;
          const l = c.type === 'lead' ? c.lead : null;
          const heat = l ? HEAT[heatOf(quietDays(l, today))] : null;
          return (
            <div key={c.id} data-testid={top ? 'top-card' : undefined} aria-hidden={!top} inert={!top}
              onPointerDown={top ? down : undefined} onPointerMove={top ? move : undefined}
              onPointerUp={top ? up : undefined} onPointerCancel={top ? () => setDrag(undefined) : undefined}
              className={`deck-card ${top && editable ? 'cursor-grab touch-none' : ''}`}
              style={{
                zIndex: 3 - i,
                transform: leaving ? AWAY[exit.to] : top ? `translate(${drag?.x ?? 0}px,${drag?.y ?? 0}px) rotate(${(drag?.x ?? 0) / 18}deg)` : `translateY(${i * 12}px) scale(${1 - i * 0.05})`,
                transition: top && drag ? 'none' : undefined,
              }}>
              <div className="flex items-center justify-between gap-3">
                <span className="chip" style={{ background: heat?.colour ?? '#c5c9ff' }}>{heat?.label ?? 'Task'}</span>
                {l && <span className="text-2xl font-extrabold tabular-nums md:text-4xl">{money(l.value, currency)}</span>}
              </div>
              {l ? <>
                <div>
                  <h2 className="text-4xl leading-[1.05] font-extrabold break-words md:text-6xl">{quietDays(l, today) >= 2 ? 'Chase' : l.lastContact ? 'Follow up with' : 'Say hello to'} {l.first}</h2>
                  <p className="mt-2 text-lg text-[#4d5180]"><Link className="underline-offset-4 hover:underline" to={`${base}/leads/${c.id}`}>{l.name}</Link>{l.company && `, ${l.company}`}</p>
                </div>
                <div className="rounded-2xl bg-[#eef0ff] px-4 py-3"><b>Why now</b><p>{whyNow(l, today, c.type === 'lead' && c.biggest)}</p></div>
                <div className="rounded-2xl border-2 border-[#eef0ff] px-4 py-3 [@media(max-height:700px)]:hidden"><b>Try saying</b><p>{opener(l)}</p></div>
                <p className="mt-auto text-[0.9375rem] text-[#4d5180]">{preference(l)}
                  {top && <span className="hidden md:block">{[l.phone, l.email].filter(Boolean).join('  |  ')}</span>}
                </p>
              </> : c.type === 'task' && <>
                <h2 className="text-4xl leading-tight font-extrabold break-words md:text-5xl">{c.title}</h2>
                {c.leadId && <p className="text-lg"><Link className="underline underline-offset-4" to={`${base}/leads/${c.leadId}`}>{c.leadName || 'Open lead'}</Link></p>}
                <p className="mt-auto text-[#4d5180]">{c.due && c.due < today ? 'Overdue task.' : 'Task due today.'}</p>
              </>}
              {top && lean && (
                <span className="pointer-events-none absolute top-20 right-6 rotate-8 rounded-2xl px-4 py-2 text-3xl font-extrabold" style={{ background: stamp[lean][1] }}>{stamp[lean][0]}</span>
              )}
            </div>
          );
        }).reverse()}
      </div>

      {!editable ? <Link className={`${button} bg-white text-navy`} to={`${base}/leads/${card.id}`}>Open lead</Link>
        : (
          <div className="grid grid-cols-[1fr_1.7fr_1fr] gap-2.5">
            <button type="button" className={`${button} bg-cobalt text-white`} onClick={later}>Later</button>
            {card.type === 'task'
              ? <button type="button" className={`${button} col-span-2 bg-lime text-lg text-navy`} onClick={done}>Done</button>
              : channel === 'meeting' ? <button type="button" className={`${button} col-span-2 bg-lime text-lg text-navy`} onClick={() => ask('meeting')}>How did the meeting go?</button>
              : link ? <>
                <a className={`${button} bg-lime text-lg text-navy`} href={link(channel!)} onClick={() => ask(channel!)}>{word(channel!)} {card.lead.first}</a>
                {hasOther && <a className={`${button} bg-white text-navy`} href={link(other)} onClick={() => ask(other)}>{word(other)} instead</a>}
              </> : <Link className={`${button} col-span-2 bg-white text-navy`} to={`${base}/leads/${card.id}`}>Add a phone or email</Link>}
          </div>
        )}
      {editable && extra && <div className="flex flex-wrap justify-center gap-2">{extra(card, () => ask('email'))}</div>}
      <p className="text-center text-sm text-muted-navy">
        {card.type === 'task' ? 'Swipe right when done, left for tomorrow.' : 'Swipe right or up when you have been in touch, left for tomorrow.'}
        <span className="sr-only"> The buttons do the same as swiping. Tomorrow is {addDays(today, 1)}.</span>
      </p>
      {dialog}
    </div>
  );
}
