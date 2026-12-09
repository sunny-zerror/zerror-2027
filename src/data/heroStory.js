/*
 * The Home hero and Why Zerror (one pinned scroll, docs/home-r83-storyboard.md and the Why Zerror
 * slider, figma_frames/new): the hero's lines, the ideas beside each half while the halves hang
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
  // Once the locked sphere has risen (brick-world PATH)
  statement: {
    from: 0.85,
    lines: ["We built Zerror", "to erase that gap."],
    accent: "gap.",
  },
};

/**
 * What gets lost between design and development, from each side: as the gate's two halves hang
 * apart, three ideas beside each — a brick of its half lighting up for each (brick-world marks
 * one) — all coming up together, one after another in this order, a side at a time. Each at most
 * two lines in its column (HeroIdeas cuts it there): about 40 characters.
 */
export const ideas = [
  { half: "design", text: "Screens handed off as flat files." },
  { half: "development", text: "Code that works but misses the design." },
  { half: "design", text: "Interactions that never get built." },
  { half: "development", text: "Spacing and type left to guesswork." },
  { half: "design", text: "A brand that drifts once it's coded." },
  { half: "development", text: "Weeks lost going back and forth." },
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
