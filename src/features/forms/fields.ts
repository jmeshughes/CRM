export const TYPES = { text: 'Short answer', long: 'Long answer', choice: 'Choice', date: 'Date', email: 'Email', phone: 'Phone' } as const;
export type FieldType = keyof typeof TYPES;
export type FormField = { id: string; label: string; type: FieldType; required: boolean; options?: string[] };

export type Draft = { name: string; intro: string; privacy_url: string; fields: FormField[] };

/** A starting point for a new enquiry form. Name, email and phone are always asked, so they are not listed. */
export const starter = (): Draft => ({
  name: 'New enquiry', intro: 'Tell us what you need and we will be in touch.', privacy_url: '',
  fields: [
    { id: crypto.randomUUID(), label: 'What can we help with?', type: 'long', required: true },
    { id: crypto.randomUUID(), label: 'When would you like it?', type: 'date', required: false },
  ],
});

/** Tidies a draft before saving, or says what is wrong with it. */
export function checkDraft(draft: Draft): { problem: string } | { form: Draft } {
  const name = draft.name.trim();
  if (!name) return { problem: 'Give the form a name.' };
  const privacy_url = draft.privacy_url.trim();
  if (privacy_url && !privacy_url.startsWith('https://')) return { problem: 'The privacy notice link must start with https://' };
  const fields = draft.fields.map((f) => ({
    ...f, label: f.label.trim(),
    options: f.type === 'choice' ? [...new Set((f.options ?? []).map((o) => o.trim()).filter(Boolean))] : undefined,
  }));
  if (fields.some((f) => !f.label)) return { problem: 'Every question needs some wording.' };
  if (fields.some((f) => f.options && f.options.length < 2)) return { problem: 'A choice question needs at least two choices.' };
  return { form: { name, intro: draft.intro.trim(), privacy_url, fields } };
}

export const formUrl = (token: string) => `${window.location.origin}/f/${token}`;
export const onThisComputerOnly = () => ['localhost', '127.0.0.1'].includes(window.location.hostname);
