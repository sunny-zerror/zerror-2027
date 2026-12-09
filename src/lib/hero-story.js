/*
 * The Home hero's pinned scroll, as its story. The story — the gate coming apart into its two
 * halves, the halves closing into the sphere (brick-world/bricks.js STORY), the closing statement
 * and the sphere's moments (HeroStage) — runs with the scroll, except for a stretch where it holds
 * still (HOLD): the two halves apart, design and development, their ideas beside them — all coming
 * up together as it starts, one after another (src/data/heroStory.js ideas). The section is that
 * much longer (globals.css --spacing-hero-story), so every other beat keeps its length of scroll.
 *
 * Nothing of three.js here: the page reads it as well as the world.
 */

/**
 * Where the story holds — its progress: the halves formed and apart — and for how long, as a share
 * of the story's own length of scroll
 */
export const HOLD = { at: 0.47, length: 0.3 };

/** The ideas' part of the hold: in once `lead` of it has passed, gone for its last `tail` */
export const IDEAS = { lead: 0.06, tail: 0.08 };

/** The story's progress for the scroll's (0–1 across the pinned hero), and how far through the hold the scroll is (`held`: 0 before it, 1 after) */
export function storyAt(scroll) {
  const at = scroll * (1 + HOLD.length);
  if (at <= HOLD.at) return { story: at, held: 0 };
  if (at < HOLD.at + HOLD.length) return { story: HOLD.at, held: (at - HOLD.at) / HOLD.length };
  return { story: Math.min(1, at - HOLD.length), held: 1 };
}

/** Whether the ideas show, `held` of the way through the hold */
export function ideasAt(held) {
  return held > IDEAS.lead && held < 1 - IDEAS.tail;
}
