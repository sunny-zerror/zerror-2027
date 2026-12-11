/*
 * The Home hero and Why Zerror (one pinned scroll; the user's storyboard, 2026-12-11): the hero's
 * lines; a caption at the bottom centre as the gate comes apart, the next as its bricks gather into
 * two halves and those split apart, the third while they hang apart; each half's key points, shown
 * beside it while the pointer is on it; the statement under the
 * sphere once they've locked (Business Deck p2) with its accent word and when it shows (the story's
 * progress, src/lib/hero-story.js); and what each half of the sphere stands for (its hover card).
 */

/** The hero: its heading (the page's h1) and the line beside it */
export const hero = {
  kicker: ["Based in Bombay,", " since 2022."],
  statement: ["Multidisciplinary", "Design Studio."],
};

export const whyZerror = {
  label: "Why Zerror",
  // Once the locked sphere has risen (brick-world PATH), on its own (the user, 2026-12-10: no line under it)
  statement: {
    from: 0.85,
    lines: ["We built Zerror", "to erase that gap."],
    accent: "gap.",
  },
};

/**
 * At the bottom centre, one after another (the Business Deck's lines): the first as the gate's
 * bricks break loose, the second as they gather into the two halves and the halves split apart, the
 * third while the halves hang apart (the user, 2026-12-11: there, not between them — one sentence,
 * its lines rising as one)
 */
export const captions = [
  ["Great ideas often get lost", "between design and development."],
  ["Few can do both,", "fewer still do it fast."],
  ["When design and tech move as one,", "ideas don't just survive, they shine."],
];

/** Each half's key points, beside it while the pointer is on it as the halves hang apart */
export const keyPoints = {
  design: { label: "Design", points: ["Wireframing", "Colour palette", "Typography"] },
  development: { label: "Development", points: ["UI layout", "Animation", "Performance"] },
};

/** The sphere's halves: its white bricks are design, its faded blue ones development */
export const sphereHalves = {
  design: {
    label: "Design",
    title: "Beautiful design.",
    line: "How your brand looks, reads and moves.",
  },
  development: {
    label: "Development",
    title: "Reliable tech.",
    line: "Built fast, stable and easy to run.",
  },
};
