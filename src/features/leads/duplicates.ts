type Person = { id: string; name: string; company: string; contacts: { email: string | null; phone: string | null } | null };
export type Candidate = { name: string; company: string; email: string; phone: string };

/** Digits only, with +44 and 0044 written the UK way, so the same number matches however it was typed. */
export const phoneKey = (phone: string) => phone.replace(/\D/g, '').replace(/^(0044|44)0?/, '0');
const text = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

/** Leads that look like the same person: same email, same phone, or same name at the same company. */
export function duplicatesOf<T extends Person>(who: Candidate, leads: T[]): T[] {
  const email = text(who.email);
  const phone = phoneKey(who.phone);
  const name = text(who.name);
  const company = text(who.company);
  return leads.filter((l) => (!!email && text(l.contacts?.email ?? '') === email)
    || (phone.length >= 7 && phoneKey(l.contacts?.phone ?? '') === phone)
    || (!!name && !!company && text(l.name) === name && text(l.company) === company));
}
