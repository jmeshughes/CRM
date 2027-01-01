import { describe, expect, it } from 'vitest';

describe('file names', () => {
  // Windows ignores capitals, so Deck.tsx and deck.ts would be picked up as the same import there
  it('are unique in each folder, ignoring capitals and extensions', () => {
    const names = Object.keys(import.meta.glob('./**/*.{ts,tsx}')).map((p) => p.replace(/\.tsx?$/, '').toLowerCase());
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
  });
});
