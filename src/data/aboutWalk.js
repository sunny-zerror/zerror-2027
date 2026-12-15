/*
 * The About walk (docs/about-copy-deck.md, "The planet walk", wording approved 2026-12-01): one
 * camera walk through About's world (src/lib/webgl/about-world.js), a stop at a time. Each stop:
 * `id`, the camera's shot there; `at`, where on the scroll it holds (0–1 across the pinned walk),
 * the camera holding while its words show; and what it says — `heading` lines, the word in `accent`
 * set in italics, an optional `label` and `line`, and where the words sit (`place`, the calm part of
 * the frame). At the lake (`values`) the four values stand in the water together, lit in turn by
 * the scroll, each one's name and line under the label (walkValues). `still` is the frame
 * shown instead where WebGL can't run. The first stop's heading is the page's title. The moves
 * between stops get about a screen of scroll each (the user, 2026-12-09: the camera "too fast, too
 * rigid"); the last stop holds to the walk's end, its words staying, then the camera climbs on into
 * the stars as the team comes up over them (about-world.js, AboutStage).
 */
export const walkStops = [
  {
    id: "room",
    at: [0, 0.06],
    heading: ["A studio for brands", "that refuse to look average."],
    accent: "average.",
    place: "bottom-right",
    still: "room",
  },
  {
    id: "table",
    at: [0.16, 0.23],
    label: "How we work",
    heading: ["Made to look good.", "Built to perform."],
    accent: "perform.",
    line: "We work where design, technology and scale meet, so everything we make feels simple and is built to grow.",
    place: "middle-left",
    still: "table",
  },
  {
    id: "arch",
    at: [0.33, 0.4],
    label: "Why we exist",
    heading: ["Zerror.", "Zero error."],
    accent: "error.",
    line: "Naming a studio after perfection is a risk. Every launch keeps the promise.",
    place: "middle-right",
    still: "arch",
  },
  {
    id: "values",
    at: [0.52, 0.79],
    label: "What we stand for",
    place: "middle-left",
    still: "lake",
  },
  {
    id: "sky",
    at: [0.89, 1],
    label: "Who we build for",
    heading: ["For founders who", "dream in beta."],
    accent: "beta.",
    line: "Made in Mumbai, for founders wherever they are.",
    place: "middle-left",
    still: "sky",
  },
];

/**
 * What we stand for (the lake): the four values, each standing in the water as its icon (`key`:
 * about-world/lake.js ICONS) — on hover, focus or a tap it glows and its `title` and `line` show
 */
export const walkValues = [
  { key: "bulb", title: "Creativity.", line: "Ideas that refuse to look average." },
  { key: "bolt", title: "Efficiency.", line: "Fast, without cutting corners." },
  { key: "smile", title: "Entertainment.", line: "Work people enjoy coming back to." },
  { key: "heart", title: "Empathy.", line: "Built around the people who use it." },
];

/** The designer's frames of the walk (public/images/about/walk/), shown where WebGL can't run */
export const walkStills = [
  {
    id: "room",
    alt: "The Zerror studio at night: the zerror sign on the wall, a lounge chair and a low table, light through tall fins",
  },
  { id: "table", alt: "Across the room: a laptop and a glowing crystal on the marble table beside the chair" },
  { id: "arch", alt: "The arched door at the end of the room, and through it the four value icons standing in a lake" },
  {
    id: "lake",
    alt: "The lake under a starry night sky: a bolt, a heart, a light bulb and a smile, built from glowing bricks, standing in the water",
  },
  { id: "sky", alt: "A black, starry night sky over the planet's dark horizon" },
];
