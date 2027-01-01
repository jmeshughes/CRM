export interface LeadFigures {
  value: number;
  kind: 'open' | 'won' | 'lost';
  probability: number;
  next_follow_up: string | null;
  owner_id: string | null;
}

const sum = (rows: LeadFigures[], f: (r: LeadFigures) => number) => rows.reduce((t, r) => t + f(r), 0);

/** Definitions are recorded in docs/PRODUCT_SPEC.md. `today` is YYYY-MM-DD. */
export function metrics(leads: LeadFigures[], today: string) {
  const open = leads.filter((l) => l.kind === 'open');
  const won = leads.filter((l) => l.kind === 'won');
  const closed = leads.filter((l) => l.kind !== 'open').length;
  return {
    open: open.length,
    pipelineValue: sum(open, (l) => l.value),
    weightedValue: sum(open, (l) => (l.value * l.probability) / 100),
    wonCount: won.length,
    wonValue: sum(won, (l) => l.value),
    conversion: closed ? Math.round((won.length / closed) * 100) : null,
    overdue: open.filter((l) => l.next_follow_up !== null && l.next_follow_up < today).length,
    unassigned: open.filter((l) => l.owner_id === null).length,
  };
}
