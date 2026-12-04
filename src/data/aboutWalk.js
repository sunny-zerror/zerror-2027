/*
 * The About walk (docs/about-copy-deck.md, "The planet walk"): one camera move through the planet
 * world, a stop at a time — each a still (public/images/about/walk/), where on the scroll it holds
 * (0–1 across the pinned walk), and what it says. `heading` is two lines; the word in `accent` is
 * set in italics. The first stop's heading is the page's title.
 */
export const walkStops = [
  {
    image: "room",
    alt: "The Zerror studio at night: the zerror sign on the wall, a lounge chair and a low table, light through tall fins",
    at: [0, 0.12],
    heading: ["A studio for brands", "that refuse to look average."],
    accent: "average.",
    place: "bottom-right",
  },
  {
    image: "table",
    alt: "Across the room: a laptop and a glowing crystal on the marble table beside the chair",
    at: [0.12, 0.24],
    label: "How we work",
    heading: ["Made to look good.", "Built to perform."],
    accent: "perform.",
    line: "We work where design, technology and scale meet, so everything is built to grow.",
  },
  {
    image: "arch",
    alt: "The arched door at the end of the room, and through it the four value icons standing in a lake",
    at: [0.24, 0.32],
    label: "Why we exist",
    heading: ["Zerror.", "Zero error."],
    accent: "error.",
    line: "Naming a studio after perfection is a risk. Every launch has to keep the promise. That is the point.",
    place: "middle-left",
  },
  {
    image: "glide",
    alt: "Out through the arch, down the slope towards the water",
    at: [0.32, 0.38],
  },
  {
    image: "lake",
    alt: "The lake under the Milky Way: a bolt, a heart, a light bulb and a smile, built from glowing bricks, standing in the water",
    at: [0.38, 0.66],
    label: "What we stand for",
    heading: ["Four things", "we never trade."],
    accent: "never",
    values: ["Creativity", "Efficiency", "Entertainment", "Empathy"],
  },
  {
    image: "sky",
    alt: "The Milky Way over the planet's dark horizon",
    at: [0.66, 0.84],
    label: "Who we build for",
    heading: ["For founders who", "dream in beta."],
    accent: "beta.",
    line: "Made in Mumbai, for founders wherever they are.",
  },
];
