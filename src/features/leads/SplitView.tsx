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
