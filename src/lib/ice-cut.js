/*
 * The ice cut (first ported from the IGLOO clone's section composite; textures our own since 2026-12-18):
 * the crack between two scenes — frosted along its edge by a texture of ice, its blocks jolted
 * sideways, both sides smeared with chromatic aberration about it. The clone's crack climbs the
 * screen on a slant, its first scene drifting up only a little above it, its second rising the last
 * of the way into place below it: the Work page's page cut keeps that (src/lib/page-cut.js, cutShift).
 *
 * Home: What we do → Clients, the clone's own with the crack level (PARALLAX_SCROLL); hero → What we
 * do, edge by edge with half a screen of black between (CUT_SCROLL, below — the user, 2026-12-11).
 *
 * About's sections (the user, 2026-12-10: "don't make it diagonally … perfectly
 * horizontal"; the older section "will normally scroll", a vacant space between the two for the
 * transition, then the next section): the crack is level, and nothing is held or drifts — each
 * section scrolls as the page does, a gap between them (globals.css --spacing-cut-gap: the night
 * behind the page shows there), and each one's own edge is cut as it crosses the screen. Leaving, its
 * foot: the crack's band runs along it, the section frosted away into it (CUT_SCROLL.leave). Coming
 * in, its top: the band runs along that, the section frosted in out of it (CUT_SCROLL.arrive). A
 * section's WebGL cuts its own side (src/lib/webgl/ice-cut.js, SECTION_CUT); its words follow the
 * crack with a soft-edged mask (cutMask). Nothing of three.js here: the page reads it as well as the
 * worlds.
 */

/**
 * The clone's numbers: the slant (up `slope` px for each px leftwards), the reach of its bend (the
 * noise's, as a share of the slant), how far each scene travels (`parallax` screens, cubic), the
 * blocks' jolt (`shift` screens), the aberration's strength (`distort`); the falloffs' margins — the
 * smear's (`blur`), the jolt's along the slant (`jolt`) and through the blocks (`blocks`), the
 * slant's (`cut`: the crack's band, screens) and the ice's (`ice`)
 */
export const ICE_CUT = {
  slope: 0.2,
  bend: 0.4,
  parallax: 0.4,
  shift: 0.025,
  distort: 12,
  margins: { blur: 2, jolt: 0.9, blocks: 1, cut: 0.2, ice: 2 },
};

/** Home's and About's section cuts: the clone's, the crack level */
export const SECTION_CUT = { slope: 0 };

/** The textures' means (public/images/home/transition): the ice's grey — where the words' mask puts the crack */
const MEAN = { ice: 0.4 };

const BAND = ICE_CUT.margins.cut;

/**
 * The scroll a section's edge is cut over (ScrollTrigger start and end) — its progress is the cut's:
 * coming in, from its top at the screen's foot till the crack's band, along it, is off the top;
 * leaving, from the band coming up from below the screen, along its foot, till that's at the top
 */
export const CUT_SCROLL = {
  arrive: { start: "top bottom", end: `top ${-100 * BAND}%` },
  leave: { start: `bottom ${100 * (1 + BAND)}%`, end: "bottom top" },
};

/**
 * Where a section's edge is `progress` into its cut (screens): coming in, its top down from the
 * screen's top; leaving, its foot up from the screen's foot
 */
export const cutEdge = {
  arrive: (progress) => 1 - (1 + BAND) * progress,
  leave: (progress) => (1 + BAND) * progress - BAND,
};

/**
 * The clone's own cut between two sections that meet (Home's What we do → Clients, the user,
 * 2026-12-10: "with the parallax effect my old section will be there and with the parallax effect my
 * client section will appear", no snap): over the one screen of scroll in which the second's top
 * comes up the screen — the first's foot with it — the level crack climbs the screen, the first held
 * above it, drifting up only cutShift's way, the second below it, rising the last of the way into
 * place. Scrubbed by the scroll itself, so it moves with Lenis's ease and nothing else
 */
export const PARALLAX_SCROLL = {
  arrive: { start: "top bottom", end: "top top" },
  leave: { start: "bottom bottom", end: "bottom top" },
};

/**
 * The clone's cut with the second section scrolling in at the page's pace (every expertise hero →
 * its reel, the user, 2026-12-14: the reel "will come normally as normal scroll"): the first held
 * above the crack, drifting up only cutShift's way, the crack running along the second's top — read
 * off the first's foot, so its progress is the second's CUT_SCROLL.arrive and both cut at one crack
 */
export const HAND_OFF = { start: "bottom bottom", end: `bottom ${-100 * BAND}%` };

/**
 * How far each section has travelled `progress` into the clone's cut, in screens: the first up
 * (`leaving`), the second still to rise (`arriving`) — the Work page's page cut, and Home's What we do
 * → Clients. With reduced motion (`calm`) they move with the page, as ever — only the crack crosses them
 */
export function cutShift(progress, calm = false) {
  if (calm) return { leaving: progress, arriving: 1 - progress };
  return { leaving: ICE_CUT.parallax * progress ** 3, arriving: ICE_CUT.parallax * (1 - progress) ** 3 };
}

/**
 * The mask for a section's words as its edges are cut — "" at rest: `arrive` and `leave`, how far
 * the cut at its top and at its foot have gone (0–1); its box's bottom edge `bottom` px above the
 * screen's, the screen `screen` px tall. It shows below the crack at its top and above the one at its
 * foot. The crack is soft: all cut past one line, not at all short of another parallel to it — where
 * the shaders' cut is 1 and 0, the ice at its mean.
 *
 * `slope` (the clone's own crack, ICE_CUT.slope — What we do → Clients, the user 2026-12-15): the crack
 * slants as the shaders' does, lower to the right — up `slope` px for each px leftwards, sweeping that
 * much faster to cross the whole screen — so the mask needs the box's `left` and `width` (px across
 * the screen) and `height` too. Its bend, the ice's wander along the crack, it can't follow: the
 * crack's straight middle
 */
export function cutMask({ arrive = 0, leave = 0 }, { bottom, screen, slope = 0, left = 0, width, height }) {
  const arriving = arrive > 0 && arrive < 1;
  const leaving = leave > 0 && leave < 1;
  if (!arriving && !leaving) return "";
  const { ice } = ICE_CUT.margins;
  const across = typeof window === "undefined" ? screen : window.innerWidth;
  // The shaders' slope over the screen's height (uIceSlope × aspect), and how far a gradient stop is
  // along the mask's gradient for a point of the crack — a level crack: px from the box's foot; a
  // slanted one: along the gradient square to it, from where it starts (its corner's projection)
  const tilt = slope * (across / screen);
  const angle = Math.atan(slope);
  const length = slope ? (width ?? across) * Math.sin(angle) + (height ?? screen) * Math.cos(angle) : 0;
  const start = slope
    ? bottom +
      (height ?? screen) / 2 -
      (Math.cos(angle) * length) / 2 +
      slope * (left + (width ?? across) / 2 - (Math.sin(angle) * length) / 2)
    : 0;
  const at = (line) => `${(slope ? (line * screen - start) * Math.cos(angle) : line * screen - bottom).toFixed(1)}px`;
  // The band's two lines up the screen (screens) — where the shaders' cut is 1 and 0
  const lines = (progress) => {
    const band = -BAND + (1 + BAND) * progress * (1 + tilt);
    return { cut: at(band + (BAND * (1 - MEAN.ice)) / (1 + ice)), clear: at(band + BAND * (1 - MEAN.ice / (1 + ice))) };
  };
  const stops = [];
  if (leaving) {
    const { cut, clear } = lines(leave);
    stops.push(`transparent ${cut}`, `#000 ${clear}`);
  }
  if (arriving) {
    const { cut, clear } = lines(arrive);
    stops.push(`#000 ${cut}`, `transparent ${clear}`);
  }
  const direction = slope ? `${((angle * 180) / Math.PI).toFixed(3)}deg` : "to top";
  return `linear-gradient(${direction}, ${stops.join(", ")})`;
}
