/** Reading a spreadsheet saved as CSV into leads. Pure functions, so they can be tested. */
export const MAX_ROWS = 500;

export type ImportRow = { first: string; last: string; email: string; phone: string; company: string; value: number; source: string };
export type Known = { name: string; company: string; email: string };
export type Plan = { ready: ImportRow[]; skipped: { line: number; reason: string }[]; ignored: string[] };

export function parseCsv(text: string): string[][] {
  const body = text.replace(/^\uFEFF/, '');
  const header = body.split(/\r?\n/, 1)[0] ?? '';
  const sep = [',', ';', '\t'].sort((a, b) => header.split(b).length - header.split(a).length)[0];
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false;
  for (let i = 0; i < body.length; i++) {
    const c = body.charAt(i);
    if (quoted) {
      if (c !== '"') cell += c;
      else if (body[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"' && !cell) quoted = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && body[i + 1] === '\n') i++;
      rows.push([...row, cell]); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) rows.push([...row, cell]);
  return rows;
}

const HEADINGS: Record<string, keyof ImportRow | 'name'> = {
  firstname: 'first', forename: 'first', lastname: 'last', surname: 'last', name: 'name', fullname: 'name', contact: 'name', contactname: 'name',
  email: 'email', emailaddress: 'email', phone: 'phone', phonenumber: 'phone', telephone: 'phone', mobile: 'phone',
  company: 'company', companyname: 'company', business: 'company', value: 'value', estimatedvalue: 'value', source: 'source', leadsource: 'source',
};
const LIMITS = { first: 80, last: 80, email: 254, phone: 40, company: 160, source: 80 } as const;

const key = (name: string, company: string) => `${name}|${company}`.trim().toLowerCase();

export function planImport(table: string[][], existing: Known[]): Plan {
  const [header = [], ...lines] = table;
  const columns = header.map((h) => HEADINGS[h.toLowerCase().replace(/[^a-z]/g, '')]);
  if (!columns.includes('first') && !columns.includes('name')) throw new Error('The first row needs a "First name" or "Name" column.');
  const filled = lines.map((cells, i) => ({ cells, line: i + 2 })).filter((r) => r.cells.some((c) => c.trim()));
  if (filled.length > MAX_ROWS) throw new Error(`Import up to ${MAX_ROWS} leads at a time. This file has ${filled.length}.`);
  const emails = new Set(existing.map((e) => e.email.toLowerCase()).filter(Boolean));
  const names = new Set(existing.map((e) => key(e.name, e.company)));
  const plan: Plan = { ready: [], skipped: [], ignored: header.filter((h, i) => h.trim() && !columns[i]) };
  for (const { cells, line } of filled) {
    // Exports prefix a quote to anything a spreadsheet might run as a formula
    const get = (field: string) => (cells[columns.indexOf(field as keyof ImportRow)] ?? '').trim().replace(/^'(?=[=+\-@])/, '');
    const full = get('name').split(/\s+/);
    const first = get('first') || (full[0] ?? '');
    const last = get('last') || (get('first') ? '' : full.slice(1).join(' '));
    const row = { first, last, email: get('email').toLowerCase(), phone: get('phone'), company: get('company'), source: get('source') };
    const amount = get('value').replace(/[£$€,\s]/g, '');
    const value = Number(amount || 0);
    const long = (Object.keys(LIMITS) as (keyof typeof LIMITS)[]).find((f) => row[f].length > LIMITS[f]);
    const name = [first, last].filter(Boolean).join(' ');
    const reason = !first ? 'no name'
      : long ? `${long} is too long`
      : row.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email) ? 'email address is not valid'
      : !Number.isFinite(value) || value < 0 ? 'value is not a number'
      : (row.email ? emails.has(row.email) : names.has(key(name, row.company))) ? 'already a lead'
      : null;
    if (reason) { plan.skipped.push({ line, reason }); continue; }
    if (row.email) emails.add(row.email);
    names.add(key(name, row.company));
    plan.ready.push({ ...row, value });
  }
  return plan;
}

/** Excel on Windows often saves CSV in the old Windows encoding rather than UTF-8. */
export function decodeCsv(bytes: ArrayBuffer): string {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { return new TextDecoder('windows-1252').decode(bytes); }
}
