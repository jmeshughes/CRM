import { describe, expect, it } from 'vitest';
import { fill, mailto } from './fill';

const v = { first_name: 'Jo', company: 'Acme & Co', my_name: 'James' };

describe('email templates', () => {
  it('fills the gaps and leaves anything unknown', () => {
    expect(fill('Hi {first_name} at {company}, {other} from {my_name}', v)).toBe('Hi Jo at Acme & Co, {other} from James');
  });
  it('makes a safe mail link', () => {
    expect(mailto('jo@example.test', 'For {company}', 'a\nb', v)).toBe('mailto:jo@example.test?subject=For%20Acme%20%26%20Co&body=a%0D%0Ab');
  });
});
