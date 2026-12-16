/*
 * The Home hero's pinned scroll, as its story. The story — the view pulling back, the land going,
 * the gate coming apart into its two halves, their bricks winding one by one into the sphere
 * (BEATS, brick-world/bricks.js STORY), the captions and the sphere's moments (HeroStage) — runs
 * with the scroll, evenly from its start to its end: no stretch where it holds still while the page
 * scrolls on (the user, 2026-12-14: "scrolling should be equal for all overall complete animation").
 *
 * Nothing of three.js here: the page reads it as well as the world.
 */

/**
 * The story's beats, its progress (the user, 2026-12-14): the camera pulls back to a wide view
 * (`wide`) and the first caption scrambles in there (the user, 2026-12-15); then the gate comes apart
 * on the planet (`detach`, the second caption's first line) and its bricks form the two halves
 * (`apart`, its second); over `close` both halves' bricks fly into one sphere between them at once,
 * in a random order — in about a scroll and a half (the user, 2026-12-14); `merging`, a little into
 * that, the third caption's first line, and the planet's surface starts fading away (`land`), gone
 * before the sphere's whole (the user, 2026-12-16: the land stays while the gate splits, and goes
 * smoothly as the halves merge — it used to go before the gate came apart); whole at `one`, held
 * still, the third caption's second line; then the words go and the sphere turns (`spin`)
 */
export const BEATS = {
  wide: 0.08,
  detach: 0.22,
  apart: 0.44,
  close: [0.48, 0.72],
  merging: 0.56,
  land: [0.56, 0.68],
  one: 0.72,
  spin: 0.86,
};

/**
 * A half's key points, under the pointer as the halves hang apart (HeroIdeas, brick-world): one
 * every `step` s, top down — its label in, then its line drawing over `draw` s towards its brick,
 * which pops out of the half as the line reaches it (the user, 2026-12-11: one by one, never all at
 * once); all gone at once when the pointer leaves
 */
export const KEY_POINTS = { step: 0.35, draw: 0.3 };

/** The story's progress for the scroll's (0–1 across the pinned hero): the same, evenly all the way */
export function storyAt(scroll) {
  return { story: Math.min(1, Math.max(0, scroll)) };
}
