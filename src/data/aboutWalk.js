/*
 * The About walk (docs/about-copy-deck.md, "The planet walk"; words from the website copy deck of
 * 2026-12-18): one camera walk through About's world (src/lib/webgl/about-world.js), a stop at a
 * time. Each stop: `id`, the camera's shot there; `at`, where on the scroll it holds (0–1 across the
 * walk), the camera holding while its words show; and what it says — `heading` lines, the words in
 * `accent` set in italics, an optional `label` and `line` (a paragraph, in the body size), and where
 * the words sit: `place` from md up and `phone` below it, each the calm part of that frame, never
 * over the objects. At the lake (`values`) the four values stand in the water together, lit in turn
 * by the scroll, each one's name, line and paragraph under the label (walkValues). `still` is the
 * frame shown instead where WebGL can't run. The first stop's heading is the page's title.
 *
 * Each scroll gesture moves the walk one stop and holds it there (the design team, 2026-12-18:
 * "each scroll move one stop and hold the text until the next scroll") — each value at the lake
 * counts as a stop (AboutWalk); the last stop holds, its words staying, then the page scrolls on
 * and the camera climbs into the stars as the team comes up over them (about-world.js, AboutStage).
 */
export const walkStops = [
  {
    id: "room",
    at: [0, 0.06],
    heading: ["Designers who think in code.", "Developers who care how it looks."],
    accent: "how it looks.",
    line: "Zerror is a design and technology studio in Mumbai. We started in 2022 because great ideas kept getting lost between the people who design them and the people who build them. So we put both in one room.",
    place: "bottom-right",
    phone: "split",
    still: "room",
  },
  {
    id: "table",
    at: [0.16, 0.23],
    label: "How we work",
    heading: ["Made to look good.", "Built to perform."],
    accent: "perform.",
    line: "One team designs it, builds it and looks after it. You talk to the people doing the work, from the first call to every month after launch. Nothing starts from a template, nothing goes live until it's fast on an ordinary phone, and your team can change it without calling us.",
    place: "top-left",
    phone: "split-low",
    still: "table",
  },
  {
    id: "arch",
    at: [0.33, 0.4],
    label: "Why we exist",
    heading: ["Zerror.", "We start at zero."],
    accent: "zero.",
    line: "Every project begins on a blank page: no themes, no kits, nothing borrowed. It's slower to start that way. It's also the only way to make something that's only yours.",
    place: "top-right",
    phone: "top",
    still: "arch",
  },
  {
    id: "values",
    at: [0.52, 0.79],
    label: "What we stand for",
    place: "middle-left",
    phone: "top",
    still: "lake",
  },
  {
    id: "sky",
    at: [0.89, 1],
    label: "Who we build for",
    heading: ["For founders who", "dream in beta."],
    accent: "beta.",
    line: "Brands that would rather be remembered than blend in. In Mumbai, and wherever they are.",
    place: "middle-left",
    phone: "top",
    still: "sky",
  },
];

/**
 * What we stand for (the lake): the four values, each standing in the water as its icon (`key`:
 * about-world/lake.js ICONS), lit in turn by the scroll — its `title`, its `line` (in bold) and its
 * `text` (a paragraph, in the body size) shown while it glows
 */
export const walkValues = [
  {
    key: "bulb",
    title: "Creativity.",
    line: "Start at zero, every time.",
    text: "We don't keep a drawer of layouts. Every project starts with your brand, your buyers and a blank page, and we keep going until it couldn't belong to anyone else.",
  },
  {
    key: "bolt",
    title: "Efficiency.",
    line: "Fast, never rushed.",
    text: "Design and code sit in the same room, so nothing is lost in a handover. That's how we ship in weeks without cutting the corner you'd notice later.",
  },
  {
    key: "smile",
    title: "Entertainment.",
    line: "Worth a second scroll.",
    text: "A business website doesn't have to be boring. A little play, one surprise, and people stay longer and remember you after they leave.",
  },
  {
    key: "heart",
    title: "Empathy.",
    line: "Built for the person on the other side.",
    text: "The shopper on a slow phone. The editor updating the site at 11 PM. The founder explaining it to investors. We design for all of them.",
  },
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
