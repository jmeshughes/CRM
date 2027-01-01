import { describe, expect, it } from 'vitest';
import { exact, readLines, totals } from './lines';

describe('quote figures', () => {
  it('adds up with VAT to the penny', () => {
    expect(totals([{ name: 'a', qty: 3, price: 19.99 }], 20)).toEqual({ subtotal: 59.97, vat: 11.99, total: 71.96 });
    expect(totals([], 20).total).toBe(0);
    expect(exact(71.96, 'GBP')).toBe('£71.96');
  });
  it('refuses nonsense lines', () => expect(readLines([{ name: 1 }])).toEqual([]));
});
