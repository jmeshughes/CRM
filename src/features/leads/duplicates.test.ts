import { describe, expect, it } from 'vitest';
import { duplicatesOf, phoneKey } from './duplicates';

const lead = { id: '1', name: 'Jo Bloggs', company: 'Acme', contacts: { email: 'jo@example.test', phone: '01632 960 000' } };
const none = { name: '', company: '', email: '', phone: '' };

describe('duplicates', () => {
  it('reads UK numbers the same however they are written', () => {
    expect(phoneKey('+44 (0)1632 960000')).toBe('01632960000');
    expect(phoneKey('0044 1632 960000')).toBe('01632960000');
  });
  it('matches on email, phone, or name and company', () => {
    expect(duplicatesOf({ ...none, email: 'JO@example.test ' }, [lead])).toHaveLength(1);
    expect(duplicatesOf({ ...none, phone: '+44 1632 960000' }, [lead])).toHaveLength(1);
    expect(duplicatesOf({ ...none, name: 'jo  bloggs', company: 'acme' }, [lead])).toHaveLength(1);
  });
  it('does not match on a name alone or on nothing', () => {
    expect(duplicatesOf({ ...none, name: 'Jo Bloggs' }, [lead])).toHaveLength(0);
    expect(duplicatesOf(none, [{ ...lead, contacts: null }])).toHaveLength(0);
  });
});
