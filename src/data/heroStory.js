/*
 * The Home hero and Why Zerror (one pinned scroll, docs/home-r83-storyboard.md): the hero's lines,
 * the story's three lines (Business Deck p1–2) each with the scroll range it shows in, and what
 * each half of the sphere stands for (its hover card).
 */

export const hero = {
  kicker: ["Design and tech partner.", "Mumbai, since 2022."],
  label: "Zerror Studios",
  statement: ["Your next version", "starts here."],
};

export const whyZerror = {
  label: "Why Zerror",
  steps: [
    {
      from: 0.4,
      to: 0.55,
      label: "01 / 03 · The problem",
      lines: ["Great ideas get lost between", "design and development."],
    },
    {
      from: 0.55,
      to: 0.8,
      label: "02 / 03 · The gap",
      lines: ["Few can do both.", "Fewer still do it fast."],
    },
    {
      from: 0.8,
      to: 1.01,
      label: "03 / 03 · The answer",
      lines: ["We built Zerror", "to erase that gap."],
    },
  ],
};

/** The sphere's halves: white glowing bricks are design, grey stone development */
export const sphereHalves = {
  design: {
    label: "01 · Design",
    title: "Beautiful design",
    line: "How your brand looks, reads and moves.",
    tags: ["Brand identity", "Websites", "Motion"],
  },
  development: {
    label: "02 · Development",
    title: "Reliable tech",
    line: "Built fast, stable and easy to run.",
    tags: ["eCommerce", "Custom software", "Platforms"],
  },
};
