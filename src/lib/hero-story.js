/*
 * The Home hero's pinned scroll, as its story. The story — the gate coming apart into its two
 * halves, the halves closing into the sphere (brick-world/bricks.js STORY), the captions, the closing
 * statement and the sphere's moments (HeroStage) — runs with the scroll, except for a stretch where
 * it holds still (HOLD): the two halves split apart, design and development, the third caption under
 * them (src/data/heroStory.js captions) and each half's key points under the pointer. The section is
 * that much longer (globals.css --spacing-hero-story), so every other beat keeps its length of scroll.
 *
 * Nothing of three.js here: the page reads it as well as the world.
 */

/**
 * Where the story holds — its progress: the halves formed and split apart — and for how long, as a
 * share of the story's own length of scroll (the user, 2026-12-10: a step a scroll — so about 70svh
 * of scroll a step on desktop); the third caption comes once `lead` of it has passed
 */
export const HOLD = { at: 0.47, length: 0.4, lead: 0.06 };

/**
 * A half's key points, under the pointer as the halves hang apart (HeroIdeas, brick-world): one
 * every `step` s, top down — its label in, then its line drawing over `draw` s towards its brick,
 * which pops out of the half as the line reaches it (the user, 2026-12-11: one by one, never all at
 * once); all gone at once when the pointer leaves
 */
export const KEY_POINTS = { step: 0.35, draw: 0.3 };

/** The story's progress for the scroll's (0–1 across the pinned hero), and how far through the hold the scroll is (`held`: 0 before it, 1 after) */
export function storyAt(scroll) {
  const at = scroll * (1 + HOLD.length);
  if (at <= HOLD.at) return { story: at, held: 0 };
  if (at < HOLD.at + HOLD.length) return { story: HOLD.at, held: (at - HOLD.at) / HOLD.length };
  return { story: Math.min(1, at - HOLD.length), held: 1 };
}
