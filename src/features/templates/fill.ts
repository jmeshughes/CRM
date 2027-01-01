export type Fill = { first_name: string; company: string; my_name: string };

/** Swaps {first_name}, {company} and {my_name} for the real thing. Anything else is left alone. */
export const fill = (text: string, values: Fill) => text.replace(/\{(first_name|company|my_name)\}/g, (_, key: keyof Fill) => values[key]);

export const mailto = (email: string, subject: string, body: string, values: Fill) =>
  `mailto:${email}?subject=${encodeURIComponent(fill(subject, values))}&body=${encodeURIComponent(fill(body, values).replace(/\r?\n/g, '\r\n'))}`;
