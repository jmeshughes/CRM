import type { ReactNode } from 'react';

/** List on the left, detail on the right. On narrow screens only one shows. */
export function SplitView({ list, detail, showDetail }: { list: ReactNode; detail: ReactNode; showDetail: boolean }) {
  return (
    <div className="p-2 md:p-4">
    <div className="sheet lg:grid lg:h-[calc(100dvh-2rem-var(--tabs,0rem))] lg:grid-cols-[25rem_1fr]">
      <section className={`min-h-0 overflow-y-auto border-line pb-6 lg:block lg:border-r ${showDetail ? 'hidden' : ''}`}>{list}</section>
      <div className={`min-h-0 overflow-y-auto lg:block ${showDetail ? '' : 'hidden'}`}>{detail}</div>
    </div>
    </div>
  );
}

export function LeadRow({ selected, onSelect, name, note, right, sub }: {
  selected: boolean; onSelect: () => void; name: string; note: string; right: string; sub?: ReactNode;
}) {
  return (
    <button type="button" aria-current={selected} onClick={onSelect}
      className={`flex w-full justify-between gap-3 rounded-2xl px-3 py-3.5 text-left transition-colors ${selected ? 'bg-canvas' : 'hover:bg-canvas/60'}`}>
      <span className="min-w-0"><span className="block truncate font-medium">{name}</span><span className="block truncate text-muted">{note}</span></span>
      <span className="shrink-0 text-right"><span className="block font-medium tabular-nums">{right}</span>{sub}</span>
    </button>
  );
}
