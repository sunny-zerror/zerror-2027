import { siteConfig } from "@/config/site";
import { projects } from "@/data/projects";

/**
 * The pitch deck (/pitchdeck), slide by slide, in the Website copy PDF's words (18 December 2026).
 * What isn't written here is read from elsewhere: the brand's name and contact details (siteConfig)
 * and the projects (src/data/projects.js, by slug).
 */

/** The cover's year, set in its first cell */
const DECK_YEAR = "2027";

/**
 * The cover: a grid of cells over the brand's blue — twelve across and three down from md up, three
 * by three on phones (the cells without `wide`) — a few of them holding a word or two, which read
 * across the grid as one line: "Pitch deck 2027 — Design and technology studio — Bombay, since 2022".
 * The words sit in cells both grids show, so phones read the whole line too. A cell may have:
 *
 *   lines  its words, a line each
 *   foot   set at the cell's foot instead of its head (hovered, they change ends)
 *   right  set to the right
 *   mark   a caret block instead of words
 *   wide   only in the twelve-across grid
 */
const COVER_CELLS = {
  0: { lines: ["Pitch deck", `${DECK_YEAR} —`], foot: true },
  2: { lines: ["Design and", "technology"] },
  7: { lines: ["studio"], right: true },
  8: { mark: true },
  11: { lines: ["Bombay,", "since 2022"] },
  23: { mark: true },
  26: { mark: true },
  35: { mark: true, foot: true },
};

/** The nine cells of the phones' grid, by their place in the wide one */
const COVER_NARROW = [0, 1, 2, 3, 4, 5, 7, 8, 11];

export const deckCover = {
  id: "cover",
  cells: Array.from({ length: 36 }, (_, index) => ({
    ...COVER_CELLS[index],
    wide: !COVER_NARROW.includes(index),
  })),
};

/**
 * The studio, a slide each: a `title` across the top; at the foot an `eyebrow` on the left (optional)
 * and, on the right, either `paragraphs` or a ruled list of `points`.
 */
export const deckStatements = [
  {
    id: "hello",
    label: "Hello",
    title: `Hello, we are ${siteConfig.name}.`,
    eyebrow: "A design and technology studio.",
    paragraphs: [
      "We design and build one-of-a-kind websites, online stores and custom software.",
      "One team, from the first sketch to launch, and long after.",
    ],
  },
  {
    id: "gap",
    label: "The gap",
    title: "Great ideas often get lost between design and development.",
    eyebrow: "Few can do both. Fewer still do it fast.",
    points: [
      "Designed for you, never a template",
      "Built by the people who designed it",
      "Live in weeks, not months",
      "Looked after every month",
    ],
  },
  {
    id: "statement",
    label: "Statement",
    title: "We built Zerror to erase that gap.",
    paragraphs: ["Every project starts at zero: a blank page, a real brief and one team that sees it through."],
  },
];

/** What the studio does: four groups, side by side */
export const deckCapabilities = {
  id: "capabilities",
  label: "What we do",
  title: "What we do",
  groups: [
    { name: "Websites", items: ["Design", "GSAP motion", "Three.js moments", "Next.js", "SEO and AI search"] },
    { name: "eCommerce", items: ["Zcom", "Shopify", "Payments", "Shipping", "Ask Zcom"] },
    { name: "Software and tools", items: ["Custom CMS", "Dashboards", "Internal tools", "AI features", "Consulting"] },
    { name: "Branding, marketing and SEO", items: ["Identity", "Social", "Campaigns", "Search", "Reporting"] },
  ],
};

/**
 * The work: a slide listing the projects (its title, and a `line` over the list), then a slide for
 * each. `project` is its slug in src/data/projects.js — its name, pictures, reel, industry, services,
 * year and page come from there; `title` is the slide's line about it.
 */
export const deckWork = {
  id: "work",
  label: "Selected work",
  title: "Selected work",
  line: "A few brands we've built for.",
  projects: [
    { project: "disrptve", title: "A site that holds attention, for an agency that sells it." },
    { project: "salman-khan-films", title: "An official home that feels like the films." },
    { project: "nahara", title: "Fine jewellery, shown with the care it's made with." },
    { project: "label-nobo", title: "Collections that launch with their own story." },
    { project: "bros-moving", title: "A price in seconds, not a callback." },
  ],
};

/** The last slide: the studio's contact details and social links (siteConfig) under this title */
export const deckContact = {
  id: "contact",
  label: "Contact",
  title: "Got an idea? Start from zero.",
};

/**
 * The deck's order: each slide's `id` (what PitchdeckSlide names its title by) and its `label` (the
 * rail's and the overview's name for it). The slides are rendered in this order by
 * src/app/pitchdeck/page.js — add one there and here together.
 */
export const deckSlides = [
  { id: deckCover.id, label: "Cover" },
  ...deckStatements.map(({ id, label }) => ({ id, label })),
  { id: deckCapabilities.id, label: deckCapabilities.label },
  { id: deckWork.id, label: deckWork.label },
  ...deckWork.projects.map(({ project }) => ({
    id: project,
    label: projects.find(({ slug }) => slug === project).title,
  })),
  { id: deckContact.id, label: deckContact.label },
];
