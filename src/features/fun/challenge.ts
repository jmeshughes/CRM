export const METRICS = { conversations: 'conversations', meetings: 'meetings held', moved: 'deals moved forward', won: 'deals won' } as const;
export type Metric = keyof typeof METRICS;
