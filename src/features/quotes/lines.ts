import { z } from 'zod';

const line = z.object({ name: z.string(), qty: z.number(), price: z.number() });
export type Line = z.infer<typeof line>;
export const readLines = (json: unknown): Line[] => z.array(line).catch([]).parse(json);

/** Shown while typing. The database works the figures out again when it saves. */
export function totals(lines: Line[], vatRate: number) {
  const pence = Math.round(lines.reduce((t, l) => t + l.qty * l.price, 0) * 100);
  const total = Math.round(pence * (1 + vatRate / 100));
  return { subtotal: pence / 100, vat: (total - pence) / 100, total: total / 100 };
}
export const exact = (value: number, currency: string) => new Intl.NumberFormat('en-GB', { style: 'currency', currency }).format(value);
