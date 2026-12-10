/*
 * The Home hero and Why Zerror (one pinned scroll, docs/home-r83-storyboard.md and the Why Zerror
 * slider, figma_frames/new): the hero's lines, the pairs of paragraphs beside the halves while they hang
 * apart, the statement under the sphere once they've locked (Business Deck p2) with its accent word
 * and when it shows (the story's progress, src/lib/hero-story.js), and what each half of the sphere
 * stands for (its hover card).
 */

/** The hero: its heading (the page's h1) and the line beside it */
export const hero = {
  kicker: ["Design and tech partner.", "Mumbai, since 2022."],
  statement: ["Your next version", "starts here."],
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
 * Read across the gap as the gate's two halves hang apart (the Business Deck's lines): a pair of
 * paragraphs a scroll, one beside each half — design's on the left, development's on the right —
 * the next pair taking the last one's place
 */
export const pairs = [
  {
    design: "Great ideas often get lost between design and development.",
    development: "Few can do both, fewer still do it fast.",
  },
  {
    design: "When design and tech move as one,",
    development: "ideas don't just survive, they shine.",
  },
];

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
