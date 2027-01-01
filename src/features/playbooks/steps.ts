import { z } from 'zod';

const step = z.object({ day: z.number(), method: z.enum(['call', 'email', 'meeting']), what: z.string() });
export type Step = z.infer<typeof step>;

/** Steps come back from the database as plain JSON, so check them before use. */
export const readSteps = (json: unknown): Step[] => z.array(step).catch([]).parse(json);
export const ICON = { call: '📞', email: '✉️', meeting: '🤝' } as const;
export const when = (day: number, first: boolean) => (day === 0 ? (first ? 'Today' : 'Same day') : `${day} ${day === 1 ? 'day' : 'days'} ${first ? 'from now' : 'later'}`);
