export const COLOURS = ['cobalt', 'lime', 'coral', 'amber', 'mint'] as const;
export const colourVar = (colour: string) => (colour ? `var(--color-${colour})` : 'var(--color-dot)');
