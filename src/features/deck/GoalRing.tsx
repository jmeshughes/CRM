/** Progress towards today's goal, for use on a dark or cobalt background. */
export function GoalRing({ done, goal }: { done: number; goal: number }) {
  const filled = (Math.min(done, goal) / goal) * 251;
  return (
    <svg role="img" aria-label={`${done} of ${goal} done today`} width="96" height="96" viewBox="0 0 96 96">
      <circle cx="48" cy="48" r="40" fill="none" stroke="#1b1f6b" strokeWidth="14" />
      {filled > 0 && <circle cx="48" cy="48" r="40" fill="none" stroke="var(--color-lime)" strokeWidth="14" strokeLinecap="round" strokeDasharray={`${filled} 251`} transform="rotate(-90 48 48)" />}
    </svg>
  );
}
