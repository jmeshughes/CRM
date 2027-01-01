import { useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { money } from '../leads/format';
import { addDays } from '../leads/queue';
import { channelFor, HEAT, heatOf, opener, preference, quietDays, whyNow, type Channel, type DeckLead } from './rules';

export type Card =
  | { type: 'lead'; id: string; lead: DeckLead; biggest: boolean; canEdit: boolean }
  | { type: 'task'; id: string; title: string; due: string | null; leadId: string | null; leadName: string };

export type Outcome =
  | { kind: 'later' }
  | { kind: 'done' }
  | { kind: 'contact'; channel: Channel; result: 'spoke' | 'no_reply' | 'booked' | 'won'; next: Channel };

type Exit = 'right' | 'left' | 'up';
const AWAY: Record<Exit, string> = {
  right: 'translate(120vw,40px) rotate(24deg)', left: 'translate(-120vw,40px) rotate(-24deg)', up: 'translate(0,-130vh) rotate(6deg)',
};
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const button = 'flex min-h-15 items-center justify-center rounded-full px-3 text-center font-extrabold transition hover:brightness-105 active:scale-[0.98] disabled:opacity-50';

/** One card at a time. Swipe or press a button; the card only leaves once the result is saved. */
export function Deck({ cards, today, currency, base, onOutcome, empty }: {
  cards: Card[]; today: string; currency: string; base: string;
  onOutcome: (card: Card, outcome: Outcome) => Promise<boolean>; empty: ReactNode;
}) {
  const card = cards[0];
  const [drag, setDrag] = useState<{ x: number; y: number }>();
  const [exit, setExit] = useState<{ id: string; to: Exit }>();
  const [asking, setAsking] = useState<{ id: string; channel: Channel }>();
  const [next, setNext] = useState<{ id: string; channel: Channel }>();
  const start = useRef({ x: 0, y: 0 });
  const busy = useRef(false);

  if (!card) return <>{empty}</>;
  const editable = card.type === 'task' || card.canEdit;
  const channel = card.type === 'lead' ? channelFor(card.lead) : null;
  const question = asking?.id === card.id ? asking.channel : null;
  const nextChannel = next?.id === card.id ? next.channel : (question ?? channel ?? 'call');

  async function commit(to: Exit, outcome: Outcome) {
    if (busy.current || !card) return;
    busy.current = true;
    setAsking(undefined);
    setDrag(undefined);
    setExit({ id: card.id, to });
    await new Promise((r) => setTimeout(r, calm() ? 0 : 330)); // let the card fly first
    await onOutcome(card, outcome);
    setExit(undefined); // if saving failed the card comes back, with the error above it
    busy.current = false;
  }
  const ask = (c: Channel) => editable && setAsking({ id: card.id, channel: c });
  const later = () => void commit('left', { kind: 'later' });
  const contact = (result: 'spoke' | 'no_reply' | 'booked' | 'won', to: Exit) =>
    void commit(to, { kind: 'contact', channel: question!, result, next: nextChannel });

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
      if (card.type === 'task') void commit('right', { kind: 'done' });
      else if (channel) ask(channel);
    }
  };

  const link = channel && card.type === 'lead'
    ? (c: Channel) => (c === 'call' ? `tel:${card.lead.phone}` : `mailto:${card.lead.email}`)
    : null;
  const other: Channel = channel === 'call' ? 'email' : 'call';
  const hasOther = card.type === 'lead' && (other === 'call' ? !!card.lead.phone : !!card.lead.email);
  const word = (c: Channel) => (c === 'call' ? 'Call' : 'Email');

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
        : question ? (
          <div className="enter space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
              <span>How did it go?</span>
              <span className="flex items-center gap-2">Next time
                {(['call', 'email'] as const).map((c) => (
                  <button key={c} type="button" aria-pressed={nextChannel === c} onClick={() => setNext({ id: card.id, channel: c })}
                    className={`h-11 rounded-full px-4 ${nextChannel === c ? 'bg-white text-navy' : 'bg-cobalt text-white'}`}>{word(c)}</button>
                ))}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <button type="button" className={`${button} bg-cobalt text-white`} onClick={() => contact('no_reply', 'left')}>No reply</button>
              <button type="button" className={`${button} bg-lime text-navy`} onClick={() => contact('spoke', 'right')}>{question === 'email' ? 'Sent it' : 'Spoke to them'}</button>
              <button type="button" className={`${button} bg-mint text-navy`} onClick={() => contact('booked', 'up')}>Booked next step</button>
              <button type="button" className={`${button} bg-white text-navy`} onClick={() => contact('won', 'up')}>Won the deal</button>
            </div>
            <button type="button" className="block min-h-7 w-full text-muted-navy underline" onClick={() => setAsking(undefined)}>Back</button>
          </div>
        ) : (
          <div className="grid grid-cols-[1fr_1.7fr_1fr] gap-2.5">
            <button type="button" className={`${button} bg-cobalt text-white`} onClick={later}>Later</button>
            {card.type === 'task'
              ? <button type="button" className={`${button} col-span-2 bg-lime text-lg text-navy`} onClick={() => void commit('right', { kind: 'done' })}>Done</button>
              : link ? <>
                <a className={`${button} bg-lime text-lg text-navy`} href={link(channel!)} onClick={() => ask(channel!)}>{word(channel!)} {card.lead.first}</a>
                {hasOther && <a className={`${button} bg-white text-navy`} href={link(other)} onClick={() => ask(other)}>{word(other)} instead</a>}
              </> : <Link className={`${button} col-span-2 bg-white text-navy`} to={`${base}/leads/${card.id}`}>Add a phone or email</Link>}
          </div>
        )}
      <p className="text-center text-sm text-muted-navy">
        {card.type === 'task' ? 'Swipe right when done, left for tomorrow.' : 'Swipe right or up when you have been in touch, left for tomorrow.'}
        <span className="sr-only"> The buttons do the same as swiping. Tomorrow is {addDays(today, 1)}.</span>
      </p>
    </div>
  );
}
