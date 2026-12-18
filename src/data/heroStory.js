/*
 * The Home hero and Why Zerror (one pinned scroll; the user's storyboard, 2026-12-11): the hero's
 * lines; a caption at the bottom centre as the view pulls back, the next as the gate comes apart and
 * its bricks form two halves, held till they've locked into one sphere; each half's key points, shown
 * beside it while the pointer is on it; the statement after the hero, in its own short section
 * (Business Deck p2, HomeStatement) with its accent word; and what each half of the sphere stands
 * for (its hover card).
 */

/** The hero: its heading (the page's h1) and the line beside it (the copy deck, 2026-12-18) */
export const hero = {
  kicker: ["Based in Bombay,", " since 2022."],
  statement: ["Design and", "technology studio."],
};

export const whyZerror = {
  label: "Why Zerror",
  // Its own short section after the hero (HomeStatement; the user, 2026-12-14), on its own (2026-12-10: no line under it)
  statement: {
    lines: ["We built Zerror", "to erase that gap."],
    accent: "gap.",
  },
};

/**
 * At the bottom centre, one after another in the same place, each scrambling into the next (the
 * Business Deck's lines; the user, 2026-12-14): the first as the view pulls back; the second a line
 * at a time — its first line as the gate starts coming apart, its second once the bricks have formed
 * the two halves (the user, 2026-12-16; HeroStage CAPTION_STEPS), held till the sphere has formed:
 * the statement after the hero answers it (the copy deck, 2026-12-18 — the third caption, "When
 * design and tech move as one…", is gone)
 */
export const captions = [
  ["Great ideas often get lost", "between design and development."],
  ["Few can do both,", "fewer still do it fast."],
];

/** Each half's key points, beside it while the pointer is on it as the halves hang apart */
export const keyPoints = {
  design: { label: "Design", points: ["Wireframing", "Colour palette", "Typography"] },
  development: { label: "Development", points: ["UI layout", "Animation", "Performance"] },
};

/** The sphere's halves: its white bricks are design, its faded blue ones development (the copy deck, 2026-12-18) */
export const sphereHalves = {
  design: {
    label: "Design",
    line: "How your brand looks, reads and moves.",
  },
  development: {
    label: "Development",
    line: "How it runs: fast, stable and easy to change.",
  },
};
