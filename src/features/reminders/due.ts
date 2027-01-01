/** Minutes from `now` to `time`, both written as HH:MM. Negative once it has passed. */
export const minutesUntil = (time: string, now: string) => {
  const at = (hm: string) => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5));
  return at(time) - at(now);
};
/** Shown from ten minutes before until half an hour after. */
export const isDue = (minutes: number) => minutes <= 10 && minutes >= -30;
export const inWords = (minutes: number) => (minutes > 1 ? `in ${minutes} minutes` : minutes === 1 ? 'in 1 minute' : minutes === 0 ? 'now' : `${-minutes} ${minutes === -1 ? 'minute' : 'minutes'} ago`);
