export const TYPES = { text: 'Short answer', long: 'Long answer', choice: 'Choice', date: 'Date', email: 'Email', phone: 'Phone' } as const;
export const TYPE_ICONS: Record<keyof typeof TYPES, string> = { text: '✏️', long: '📝', choice: '☑️', date: '📅', email: '✉️', phone: '📞' };
export type FieldType = keyof typeof TYPES;
export type FormField = { id: string; label: string; type: FieldType; required: boolean; options?: string[] };

export type Draft = { name: string; intro: string; privacy_url: string; fields: FormField[] };

type Question = Omit<FormField, 'id'>;
const draftOf = (name: string, intro: string, questions: Question[]) => (): Draft =>
  ({ name, intro, privacy_url: '', fields: questions.map((q) => ({ id: crypto.randomUUID(), ...q })) });

/** A starting point for a new enquiry form. Name, email and phone are always asked, so they are not listed. */
export const starter = draftOf('New enquiry', 'Tell us what you need and we will be in touch.', [
  { label: 'What can we help with?', type: 'long', required: true },
  { label: 'When would you like it?', type: 'date', required: false },
]);

/** Ready-made forms to start from. Everything in them can be changed. */
export const STARTING_POINTS: { emoji: string; name: string; hint: string; make: () => Draft }[] = [
  { emoji: '👋', name: 'New enquiry', hint: 'What they need, and when.', make: starter },
  { emoji: '💷', name: 'Price request', hint: 'The job, a budget and a date.', make: draftOf('Price request', 'Tell us about the job and we will send you a price.', [
    { label: 'What do you need a price for?', type: 'long', required: true },
    { label: 'Do you have a budget in mind?', type: 'text', required: false },
    { label: 'When do you need it by?', type: 'date', required: false },
  ]) },
  { emoji: '📞', name: 'Call me back', hint: 'The quickest one to fill in.', make: draftOf('Call me back', 'Leave your number and we will ring you.', [
    { label: 'When is best to call?', type: 'choice', required: true, options: ['Morning', 'Afternoon', 'Evening'] },
  ]) },
  { emoji: '✨', name: 'Blank', hint: 'Write your own questions.', make: draftOf('', '', []) },
];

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
