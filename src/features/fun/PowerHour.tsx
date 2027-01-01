import { useEffect, useState } from 'react';
import { clock, HOUR, type Run } from './hourClock';

function read<T>(key: string): T | null { try { return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null; } catch { return null; } }
function write(key: string, value: unknown) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private window */ } }

/** Sixty minutes against your own best. Counts results, like the daily goal. Kept on this device. */
export function PowerHour({ userId, done, today }: { userId: string; done: number; today: string }) {
  const runKey = `filead-hour-${userId}`, bestKey = `filead-best-hour-${userId}`;
  const [run, setRun] = useState(() => read<Run>(runKey));
  const [best, setBest] = useState(() => read<number>(bestKey) ?? 0);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!run) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [run]);

  const live = run && run.day === today ? run : null;
  const count = live ? Math.max(0, done - live.base) : 0;
  const over = !!live && now - live.start >= HOUR;

  function stop() {
    if (count > best) { setBest(count); write(bestKey, count); }
    setRun(null); write(runKey, null);
  }
  function start() {
    const next = { start: Date.now(), base: done, day: today };
    setNow(next.start); setRun(next); write(runKey, next);
  }

  return (
    <section aria-label="Power hour" className="rounded-[1.75rem] bg-night p-5">
      <h2 className="text-xl font-extrabold">Power hour</h2>
      {!live ? <>
        <p className="text-muted-navy">{best ? `Your best is ${best}. Beat it.` : 'Sixty minutes. How many can you get done?'}</p>
        <button type="button" className="btn btn-primary mt-3" onClick={start}>Start the clock</button>
      </> : <>
        <div className="flex items-end justify-between gap-3">
          <p className="text-5xl font-extrabold tabular-nums" role="timer">{over ? 'Time!' : clock(HOUR - (now - live.start))}</p>
          <p className="text-right"><b className="block text-3xl leading-none text-lime">{count}</b>done</p>
        </div>
        <p className="text-muted-navy">{count > best && best > 0 ? 'New personal best!' : best ? `Best so far: ${best}` : 'Setting your first score.'}</p>
        <button type="button" className="btn mt-3 bg-white text-navy" onClick={stop}>{over ? 'Save score' : 'Stop'}</button>
      </>}
    </section>
  );
}
