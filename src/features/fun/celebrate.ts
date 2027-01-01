const MUTE = 'filead-muted';

export const isMuted = () => { try { return localStorage.getItem(MUTE) === '1'; } catch { return false; } };
export const setMuted = (muted: boolean) => { try { localStorage.setItem(MUTE, muted ? '1' : '0'); } catch { /* private window */ } };

/** A gong made in the browser, so there is no sound file to load. */
export function gong() {
  if (isMuted() || typeof AudioContext === 'undefined') return;
  const audio = new AudioContext();
  const now = audio.currentTime;
  [[110, 0.5, 3], [164, 0.3, 2.4], [233, 0.22, 1.9], [347, 0.12, 1.3], [523, 0.07, 0.8]].forEach(([pitch, loud, length]) => {
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.frequency.value = pitch!;
    volume.gain.setValueAtTime(0.0001, now);
    volume.gain.exponentialRampToValueAtTime(loud!, now + 0.01);
    volume.gain.exponentialRampToValueAtTime(0.0001, now + length!);
    tone.connect(volume).connect(audio.destination);
    tone.start(now);
    tone.stop(now + length!);
  });
  setTimeout(() => void audio.close(), 3500);
}

/** Call when a deal is won or a quote accepted, from anywhere. */
export const celebrate = (amount: string, title = 'Deal won!') => window.dispatchEvent(new CustomEvent('filead:won', { detail: { amount, title } }));
