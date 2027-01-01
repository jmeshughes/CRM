export const HOUR = 60 * 60 * 1000;

export type Run = { start: number; base: number; day: string };

export const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
