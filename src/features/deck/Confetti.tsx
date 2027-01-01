const COLOURS = ['var(--color-lime)', 'var(--color-coral)', 'var(--color-mint)', 'var(--color-amber)', '#fff'];

export const Confetti = () => (
  <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
    {Array.from({ length: 48 }, (_, n) => (
      <span key={n} className="confetti" style={{ left: `${(n * 37) % 100}%`, background: COLOURS[n % 5], animationDelay: `${(n % 12) * 0.05}s` }} />
    ))}
  </div>
);
