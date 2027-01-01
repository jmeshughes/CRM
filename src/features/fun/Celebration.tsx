import { useEffect, useState } from 'react';
import { Confetti } from '../deck/Confetti';
import { gong, isMuted, setMuted } from './celebrate';

/** Full-screen moment for a won deal. Sits in the app shell and listens for wins. */
export function Celebration() {
  const [{ amount, title }, setWin] = useState({ amount: '', title: '' });
  const close = () => setWin({ amount: '', title: '' });
  const [muted, setState] = useState(isMuted);
  useEffect(() => {
    const onWon = (e: Event) => { setWin((e as CustomEvent<{ amount: string; title: string }>).detail); gong(); };
    window.addEventListener('filead:won', onWon);
    return () => window.removeEventListener('filead:won', onWon);
  }, []);
  useEffect(() => {
    if (!amount) return;
    const timer = setTimeout(close, 6000);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => { clearTimeout(timer); window.removeEventListener('keydown', onKey); };
  }, [amount]);
  if (!amount) return null;
  return (
    <div role="alertdialog" aria-label={title} className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-night/95 p-6 text-center text-white" onClick={close}>
      <Confetti />
      <p className="enter text-6xl leading-none font-extrabold text-lime md:text-8xl">{title}</p>
      <p className="text-5xl font-extrabold tabular-nums md:text-7xl">{amount}</p>
      <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
        <button type="button" autoFocus className="btn btn-primary" onClick={close}>Carry on</button>
        <button type="button" className="btn bg-white/10 text-white" onClick={() => { setMuted(!muted); setState(!muted); }}>{muted ? 'Turn sound on' : 'Turn sound off'}</button>
      </div>
    </div>
  );
}
