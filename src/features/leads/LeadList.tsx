import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { money } from './format';
import { GROUPS, groupOf, statusOf, type GroupKey } from './groups';
import type { Lead } from './LeadPane';

export type ListLead = Lead & { lastContact: string | null; created: string };

const initials = (name: string) => name.split(/\s+/).filter(Boolean).map((w) => w[0]).filter((_, i, all) => i === 0 || i === all.length - 1).join('').toUpperCase();

/** The order rows appear in: by group, biggest first. */
export const inOrder = (leads: ListLead[], today: string) =>
  GROUPS.flatMap((g) => leads.filter((l) => groupOf(l, today) === g.key).sort((a, b) => b.value - a.value));

export function LeadList({ leads, today, currency, selectedId, searching, ownerOf, onSelect }: {
  leads: ListLead[]; today: string; currency: string; selectedId?: string; searching: boolean;
  /** null when the lead is yours, so your own name is not repeated down the list */
  ownerOf: (l: ListLead) => string | null; onSelect: (id: string) => void;
}) {
  const [toggled, setToggled] = useState<GroupKey[]>([]);
  return (
    <div className="space-y-2 px-3">
      {GROUPS.map(({ key, title, colour }) => {
        const rows = inOrder(leads, today).filter((l) => groupOf(l, today) === key);
        if (!rows.length) return null;
        // closed deals start folded away; a search or the open lead unfolds its group
        const open = searching || rows.some((l) => l.id === selectedId) || (key === 'closed') === toggled.includes(key);
        const total = rows.reduce((t, l) => t + l.value, 0);
        return (
          <section key={key} aria-label={title}>
            <h2>
              <button type="button" aria-expanded={open} onClick={() => setToggled((t) => (t.includes(key) ? t.filter((k) => k !== key) : [...t, key]))}
                className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left hover:bg-canvas/60">
                <span aria-hidden className="size-3 rounded-full" style={{ background: colour }} />
                <span className="font-extrabold">{title}</span>
                <span className="rounded-full bg-canvas px-2 text-sm font-semibold">{rows.length}</span>
                <span className="ml-auto text-sm text-muted tabular-nums">{money(total, currency)}</span>
                <ChevronDown size={16} aria-hidden className={`text-muted transition-transform ${open ? '' : '-rotate-90'}`} />
              </button>
            </h2>
            {open && (
              <ul className="space-y-1.5 pt-1">
                {rows.map((l) => (
                  <li key={l.id}>
                    <button type="button" aria-current={l.id === selectedId} onClick={() => onSelect(l.id)}
                      className={`flex w-full items-center gap-3 rounded-2xl border-2 px-3 py-2.5 text-left transition-colors ${l.id === selectedId ? 'border-cobalt bg-canvas' : 'border-transparent hover:bg-canvas/60'}`}
                      style={l.id === selectedId ? undefined : { background: `color-mix(in srgb, ${colour} 10%, var(--color-surface))` }}>
                      <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full font-extrabold"
                        style={{ background: colour, color: key === 'closed' ? 'var(--color-ink)' : 'var(--color-navy)' }}>{initials(l.name)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="flex justify-between gap-2"><span className="truncate font-extrabold">{l.name}</span><span className="font-semibold tabular-nums">{money(l.value, currency)}</span></span>
                        <span className="block truncate text-sm text-muted">{[l.company, ownerOf(l)].filter(Boolean).join(', ')}</span>
                        <span className="block truncate text-sm"><span className="font-semibold">{statusOf(l, today)}</span>{l.kind === 'open' && <span className="text-muted">, {l.stageName}</span>}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
