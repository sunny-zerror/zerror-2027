import { siteConfig } from "@/config/site";
import { projects } from "@/data/projects";

/**
 * The pitch deck (/pitchdeck), slide by slide. The copy is DUMMY TEXT for now (lorem ipsum): the
 * layouts are final, the words are to come. What isn't dummy is read from elsewhere: the brand's
 * name and contact details (siteConfig) and the projects (src/data/projects.js, by slug).
 */

/** The cover's year, set in its first cell */
const DECK_YEAR = "2027";

/**
 * The cover: a grid of cells over the brand's blue — twelve across and three down from md up, three
 * by three on phones (the cells without `wide`) — a few of them holding a word or two, which read
 * across the grid as one line. A cell may have:
 *
 *   lines  its words, a line each
 *   foot   set at the cell's foot instead of its head (hovered, they change ends)
 *   right  set to the right
 *   mark   a caret block instead of words
 *   wide   only in the twelve-across grid
 */
const COVER_CELLS = {
  0: { lines: ["Pitch deck", `${DECK_YEAR} —`], foot: true },
  2: { lines: ["Lorem", "ipsum"] },
  7: { lines: ["dolor"], right: true },
  8: { mark: true },
  11: { lines: ["sit amet", "deck."] },
  23: { mark: true },
  26: { mark: true },
  27: { lines: ["Tempor"], foot: true },
  31: { lines: ["sed do", "eiusmod"], right: true },
  33: { lines: ["labore."], right: true, foot: true },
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
 * The studio, a slide each: a `title` across the top; at the foot an `eyebrow` on the left and, on
 * the right, either `paragraphs` or a ruled list of `points`.
 */
export const deckStatements = [
  {
    id: "hello",
    label: "Hello",
    title: `Hello, we are ${siteConfig.name}.`,
    eyebrow: "Lorem ipsum dolor sit amet",
    paragraphs: [
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
      "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo.",
    ],
  },
  {
    id: "approach",
    label: "Approach",
    title: "Lorem ipsum dolor sit.",
    eyebrow: "Consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore.",
    points: [
      "Duis aute irure dolor in reprehenderit",
      "Excepteur sint occaecat cupidatat non proident",
      "Sunt in culpa qui officia deserunt",
      "Mollit anim id est laborum sed ut perspiciatis",
    ],
  },
  {
    id: "experience",
    label: "Experience",
    title: "Consectetur adipiscing elit sed do eiusmod",
    eyebrow: "Ut enim ad minim veniam quis nostrud exercitation",
    paragraphs: [
      "Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo.",
    ],
  },
];

/** What the studio does: four groups, side by side */
export const deckCapabilities = {
  id: "capabilities",
  label: "Capabilities",
  title: "Ut enim ad minim",
  groups: [
    { name: "Lorem ipsum", items: ["Dolor sit amet", "Consectetur adipiscing", "Sed do eiusmod"] },
    { name: "Tempor", items: ["Incididunt ut labore", "Dolore magna", "Aliqua ut enim", "Minim veniam"] },
    {
      name: "Quis nostrud",
      items: [
        "Exercitation",
        "Ullamco laboris",
        "Nisi ut aliquip",
        "Ex ea commodo consequat",
        "Duis aute irure",
        "Reprehenderit",
        "Voluptate velit",
      ],
    },
    { name: "Esse cillum", items: ["Fugiat nulla", "Pariatur", "Excepteur sint"] },
  ],
};

/**
 * The work: a slide listing the projects, then a slide for each. `project` is its slug in
 * src/data/projects.js — its name, pictures, reel, industry, services, year and page come from
 * there; `title` is the slide's line about it (dummy for now).
 */
export const deckWork = {
  id: "work",
  label: "Selected work",
  title: "Duis aute irure dolor",
  projects: [
    { project: "disrptve", title: "Lorem ipsum dolor sit amet consectetur adipiscing elit sed do" },
    { project: "salman-khan-films", title: "Ut enim ad minim veniam quis nostrud exercitation ullamco." },
    { project: "nahara", title: "Duis aute irure dolor in reprehenderit" },
    { project: "label-nobo", title: "Excepteur sint occaecat cupidatat non proident sunt in culpa" },
    { project: "bros-moving", title: "Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit" },
  ],
};

/** The last slide: the studio's contact details and social links (siteConfig) under this title */
export const deckContact = {
  id: "contact",
  label: "Contact",
  title: "Sed ut perspiciatis",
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
