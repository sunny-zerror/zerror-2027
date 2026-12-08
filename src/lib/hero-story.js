/*
 * The Home hero's pinned scroll, as its story. The story — the gate coming apart into its two
 * halves, the halves closing into the sphere (brick-world/bricks.js STORY), the statements and the
 * sphere's moments (HeroStage) — runs with the scroll, except for a stretch where it holds still
 * (HOLD): the two halves apart, design and development, while their key points come up on their
 * bricks, a step at a time (src/data/heroStory.js keyPoints). The section is that much longer
 * (globals.css --spacing-hero-story), so every other beat keeps its length of scroll.
 *
 * Nothing of three.js here: the page reads it as well as the world.
 */

/**
 * Where the story holds — its progress: the halves formed and apart, the first statement showing —
 * and for how long, as a share of the story's own length of scroll
 */
export const HOLD = { at: 0.47, length: 0.3 };

/** The key points' part of the hold: none in its first `lead` or its last `tail`, the steps sharing the rest evenly */
export const POINTS = { lead: 0.06, tail: 0.08 };

/** The story's progress for the scroll's (0–1 across the pinned hero), and how far through the hold the scroll is (`held`: 0 before it, 1 after) */
export function storyAt(scroll) {
  const at = scroll * (1 + HOLD.length);
  if (at <= HOLD.at) return { story: at, held: 0 };
  if (at < HOLD.at + HOLD.length) return { story: HOLD.at, held: (at - HOLD.at) / HOLD.length };
  return { story: Math.min(1, at - HOLD.length), held: 1 };
}

/** The step of the key points that's up `held` of the way through the hold, of `steps` — or −1, none */
export function pointsStepAt(held, steps) {
  const span = 1 - POINTS.lead - POINTS.tail;
  if (held <= POINTS.lead || held >= 1 - POINTS.tail) return -1;
  return Math.min(steps - 1, Math.floor(((held - POINTS.lead) / span) * steps));
}
