const LEVELS = [['Rookie', 0], ['Hunter', 250], ['Closer', 1000], ['Legend', 3000]] as const;

/** Your rank from every point you have ever earned, and how far to the next one. */
export function level(points: number) {
  const i = LEVELS.filter(([, at]) => points >= at).length - 1;
  const [name, from] = LEVELS[Math.max(0, i)]!;
  const next = LEVELS[i + 1];
  return { name, next: next?.[0], toGo: next ? next[1] - points : 0, percent: next ? Math.round(((points - from) / (next[1] - from)) * 100) : 100 };
}
