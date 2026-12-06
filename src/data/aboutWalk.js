/*
 * The About walk (docs/about-copy-deck.md, "The planet walk", wording approved 2026-12-01): one
 * camera walk through About's world (src/lib/webgl/about-world.js), a stop at a time. Each stop:
 * `id`, the camera's shot there; `at`, where on the scroll it holds (0–1 across the pinned walk),
 * the camera holding while its words show; and what it says — `heading` lines, the word in `accent`
 * set in italics, an optional `label` and `line`, and where the words sit (`place`, the calm part of
 * the frame). The four values have a stop each, their icon in the lake coming into focus. `still`
 * is the frame shown instead where WebGL can't run. The first stop's heading is the page's title.
 */
export const walkStops = [
  {
    id: "room",
    at: [0, 0.07],
    heading: ["A studio for brands", "that refuse to look average."],
    accent: "average.",
    place: "bottom-right",
    still: "room",
  },
  {
    id: "table",
    at: [0.12, 0.2],
    label: "How we work",
    heading: ["Made to look good.", "Built to perform."],
    accent: "perform.",
    line: "We work where design, technology and scale meet, so everything we make feels simple and is built to grow.",
    place: "top-left",
    still: "table",
  },
  {
    id: "arch",
    at: [0.25, 0.33],
    label: "Why we exist",
    heading: ["Zerror.", "Zero error."],
    accent: "error.",
    line: "Naming a studio after perfection is a risk. Every launch has to keep the promise. That is the point.",
    place: "middle-left",
    still: "arch",
  },
  {
    id: "bulb",
    at: [0.43, 0.5],
    label: "What we stand for",
    heading: ["Creativity."],
    line: "Ideas that refuse to look average.",
    place: "top-left",
    still: "lake",
  },
  {
    id: "bolt",
    at: [0.53, 0.6],
    label: "What we stand for",
    heading: ["Efficiency."],
    line: "Fast, without cutting corners.",
    place: "top-left",
    still: "lake",
  },
  {
    id: "smile",
    at: [0.63, 0.7],
    label: "What we stand for",
    heading: ["Entertainment."],
    line: "Work people enjoy coming back to.",
    place: "top-left",
    still: "lake",
  },
  {
    id: "heart",
    at: [0.73, 0.8],
    label: "What we stand for",
    heading: ["Empathy."],
    line: "Built around the people who use it.",
    place: "top-left",
    still: "lake",
  },
  {
    id: "sky",
    at: [0.86, 0.94],
    label: "Who we build for",
    heading: ["For founders who", "dream in beta."],
    accent: "beta.",
    line: "Made in Mumbai, for founders wherever they are.",
    place: "middle-left",
    still: "sky",
  },
];

/** The sky darkens into the team's black over the walk's last part */
export const walkDusk = [0.94, 1];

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
    alt: "The lake under the Milky Way: a bolt, a heart, a light bulb and a smile, built from glowing bricks, standing in the water",
  },
  { id: "sky", alt: "The Milky Way over the planet's dark horizon" },
];
