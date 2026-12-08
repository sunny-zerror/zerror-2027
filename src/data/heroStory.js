/*
 * The Home hero and Why Zerror (one pinned scroll, docs/home-r83-storyboard.md and the Why Zerror
 * slider, figma_frames/new): the hero's lines, the story's three statements (Business Deck p1–2)
 * each with its accent word and the part of the story it shows in (src/lib/hero-story.js), the key
 * points each half's bricks state while the halves hang apart, and what each half of the sphere
 * stands for (its hover card).
 */

/** The hero: its heading (the page's h1) and the line beside it */
export const hero = {
  kicker: ["Design and tech partner.", "Mumbai, since 2022."],
  statement: ["Your next version", "starts here."],
};

export const whyZerror = {
  label: "Why Zerror",
  steps: [
    {
      from: 0.4,
      to: 0.55,
      lines: ["Great ideas get lost", "between design and development."],
      accent: "development.",
    },
    {
      from: 0.55,
      to: 0.8,
      lines: ["Few can do both.", "Fewer still do it fast."],
      accent: "fast.",
    },
    {
      from: 0.8,
      to: 1.01,
      lines: ["We built Zerror", "to erase that gap."],
      accent: "gap.",
    },
  ],
};

/**
 * What goes into each half, point by point: as the gate's two halves hang apart, a brick of each
 * half lights up and states one (brick-world marks a brick for each), two or three at a time —
 * `step` is when each comes up (the steps share that stretch of scroll evenly)
 */
export const keyPoints = [
  { half: "design", label: "Wireframing", step: 0 },
  { half: "design", label: "Colour palette", step: 0 },
  { half: "development", label: "Front-end build", step: 0 },
  { half: "design", label: "Typography", step: 1 },
  { half: "development", label: "Back-end & CMS", step: 1 },
  { half: "design", label: "Design system", step: 2 },
  { half: "development", label: "Performance & SEO", step: 2 },
  { half: "development", label: "Testing & launch", step: 2 },
];

/** The sphere's halves: its white bricks are design, its dark grey ones development */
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
