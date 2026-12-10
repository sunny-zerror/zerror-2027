/** Whether the visitor asked for less motion: interface animations should then jump to their end */
export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Offsets for the blink (seconds), so no two pieces blink together — fixed, so every render matches */
const BLINK_DELAYS = [
  6.2, 1.4, 8.7, 3.9, 0.5, 7.3, 2.8, 9.6, 4.4, 5.8, 1.9, 7.9, 3.1, 6.8, 0.9, 8.2, 2.3, 5.1, 9.1, 4.8,
];

/** The footer's blink (animate-flicker) on its own beat: the `n`th piece's style, `style={blink(n)}` */
export const blink = (n) => ({ animationDelay: `${BLINK_DELAYS[n % BLINK_DELAYS.length]}s` });
