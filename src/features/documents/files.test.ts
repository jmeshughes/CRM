import { describe, expect, it } from 'vitest';
import { checkFile, MAX_BYTES, storagePath } from './files';

describe('documents', () => {
  it('allows office files and images up to 10 MB only', () => {
    expect(checkFile({ name: 'Quote.PDF', size: 10 })).toEqual({ type: 'application/pdf' });
    expect(checkFile({ name: 'page.html', size: 10 })).toHaveProperty('problem');
    expect(checkFile({ name: 'big.pdf', size: MAX_BYTES + 1 })).toHaveProperty('problem');
  });
  it('keeps a file name inside its lead folder', () => {
    expect(storagePath('org', 'lead', 'id', '../../other/év il.pdf')).toBe('org/lead/id-.._.._other_v_il.pdf');
  });
});
