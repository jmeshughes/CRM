import { describe, expect, it } from 'vitest';
import { csvCell } from './format';

describe('csvCell', () => {
  it('neutralises formulas and escapes quotes', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe('"\'=HYPERLINK(""x"")"');
    expect(csvCell('Acme')).toBe('"Acme"');
  });
});
