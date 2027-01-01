import { describe, expect, it } from 'vitest';
import { decodeCsv, parseCsv, planImport } from './importCsv';

describe('parseCsv', () => {
  it('handles quotes, commas in cells, Windows line ends and a byte order mark', () => {
    expect(parseCsv('\uFEFFName,Company\r\n"Jo ""JJ"" Lee","Smith, Sons"\r\n')).toEqual([['Name', 'Company'], ['Jo "JJ" Lee', 'Smith, Sons']]);
  });
  it('spots semicolon files', () => {
    expect(parseCsv('a;b\n1;2')).toEqual([['a', 'b'], ['1', '2']]);
  });
});

describe('planImport', () => {
  const plan = (csv: string) => planImport(parseCsv(csv), [{ name: 'Alex Morgan', company: 'Northfield', email: 'alex@example.com' }]);
  it('splits a full name, reads money and lists ignored columns', () => {
    const p = plan('Name,Value,Notes\nSam de Vries,"£4,500",hello');
    expect(p.ready[0]).toMatchObject({ first: 'Sam', last: 'de Vries', value: 4500 });
    expect(p.ignored).toEqual(['Notes']);
  });
  it('skips existing leads, repeats and bad rows with the line number', () => {
    const p = plan('First name,Last name,Company,Email,Value\nA,M,,ALEX@example.com,\nAlex,Morgan,Northfield,,\nBo,,,bo@example.com,\nBo,,,bo@example.com,\n,,X,,\nCy,,,nope,\nDi,,,,lots');
    expect(p.ready.map((r) => r.first)).toEqual(['Bo']);
    expect(p.skipped.map((s) => [s.line, s.reason])).toEqual([
      [2, 'already a lead'], [3, 'already a lead'], [5, 'already a lead'], [6, 'no name'], [7, 'email address is not valid'], [8, 'value is not a number']]);
  });
  it('needs a name column', () => {
    expect(() => plan('Email\na@example.com')).toThrow(/Name/);
  });
  it('reads files saved in the Windows encoding', () => {
    expect(decodeCsv(new Uint8Array([0xa3, 0x35]).buffer)).toBe('£5');
  });
});
