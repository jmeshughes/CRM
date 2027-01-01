import { ArrowRight, CalendarDays, Info, Mail, Phone, PhoneMissed, StickyNote, Trophy, type LucideIcon } from 'lucide-react';
import { describeEntry, type Kind } from './historyKind';

const STYLE: Record<Kind, [LucideIcon, string, string]> = {
  call: [Phone, 'var(--color-cobalt)', '#fff'],
  missed: [PhoneMissed, 'var(--color-coral)', 'var(--color-navy)'],
  email: [Mail, '#8b5cf6', '#fff'],
  meeting: [CalendarDays, 'var(--color-lime)', 'var(--color-navy)'],
  note: [StickyNote, 'var(--color-amber)', 'var(--color-navy)'],
  won: [Trophy, 'var(--color-mint)', 'var(--color-navy)'],
  moved: [ArrowRight, 'var(--color-mint)', 'var(--color-navy)'],
  update: [Info, 'var(--color-line)', 'var(--color-ink)'],
};

type Entry = { id: number; type: string; outcome: string | null; body: string; actor_id: string | null; created_at: string };

/** A timeline: conversations and notes stand out as coloured cards, automatic updates stay quiet. */
export function History({ entries, who, timezone }: { entries: Entry[]; who: (id: string | null) => string; timezone: string }) {
  const when = new Intl.DateTimeFormat('en-GB', { timeZone: timezone, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  return (
    <ol>
      {entries.map((a) => {
        const { kind, title, body } = describeEntry(a);
        const [Icon, colour, on] = STYLE[kind];
        const card = a.type !== 'system' || kind === 'won';
        return (
          <li key={a.id} className="relative flex gap-3 pb-3 last:pb-0 [&:last-child>.rail]:hidden">
            <span aria-hidden className="rail absolute top-10 bottom-0 left-5 w-0.5 bg-line" />
            <span aria-hidden className="relative flex size-10 shrink-0 items-center justify-center rounded-full" style={{ background: colour, color: on }}><Icon size={18} /></span>
            <div className={`min-w-0 flex-1 ${card ? 'rounded-2xl px-4 py-3' : 'py-2'}`} style={card ? { background: `color-mix(in srgb, ${colour} 12%, var(--color-surface))` } : undefined}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className={card ? 'font-extrabold' : 'font-medium'}>{title}</p>
                <p className="text-sm text-muted">{who(a.actor_id)}, {when.format(new Date(a.created_at))}</p>
              </div>
              {body && <p className="mt-1 break-words whitespace-pre-wrap">{body}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
