/*
 * The Home hero's pinned scroll, as its story. The story — the gate coming apart into its two
 * halves, the halves closing into the sphere (brick-world/bricks.js STORY), the closing statement
 * and the sphere's moments (HeroStage) — runs with the scroll, except for a stretch where it holds
 * still (HOLD): the two halves apart, design and development, a pair of paragraphs beside them —
 * the next pair with the next step of scroll (src/data/heroStory.js pairs). The section is that
 * much longer (globals.css --spacing-hero-story), so every other beat keeps its length of scroll.
 *
 * Nothing of three.js here: the page reads it as well as the world.
 */

/**
 * Where the story holds — its progress: the halves formed and apart — and for how long, as a share
 * of the story's own length of scroll (the user, 2026-12-10: a pair a scroll — so about 70svh of
 * scroll a pair on desktop)
 */
export const HOLD = { at: 0.47, length: 0.4 };

/** The pairs' part of the hold: the first in once `lead` of it has passed, the last gone for its last `tail` */
export const PAIRS = { lead: 0.06, tail: 0.08 };

/** The story's progress for the scroll's (0–1 across the pinned hero), and how far through the hold the scroll is (`held`: 0 before it, 1 after) */
export function storyAt(scroll) {
  const at = scroll * (1 + HOLD.length);
  if (at <= HOLD.at) return { story: at, held: 0 };
  if (at < HOLD.at + HOLD.length) return { story: HOLD.at, held: (at - HOLD.at) / HOLD.length };
  return { story: Math.min(1, at - HOLD.length), held: 1 };
}

/**
 * Which of `count` pairs shows, `held` of the way through the hold: −1 before the first (till
 * `lead`), then each for an equal step of it, and `count` once they've all gone (the `tail`)
 */
export function pairAt(held, count) {
  if (held <= PAIRS.lead) return -1;
  if (held >= 1 - PAIRS.tail) return count;
  const step = (1 - PAIRS.lead - PAIRS.tail) / count;
  return Math.min(count - 1, Math.floor((held - PAIRS.lead) / step));
}
