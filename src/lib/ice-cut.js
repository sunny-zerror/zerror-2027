import { CustomEase } from "@/lib/gsap";

/*
 * The IGLOO clone's ice cut (its webgl/compositor/CompositeMaterial.js, driven by MainController.js):
 * the transition between two sections over the one screen of scroll in which the second's top comes
 * up from the bottom of the screen to its top — `progress` 0 → 1. A crack climbs the screen on a
 * slant, higher on the left: frosted along its edge by a texture of ice, its blocks jolted sideways,
 * bent by a slow noise. Above it the first section drifts up 0.4 of a screen as the cut goes on
 * (easing in); below it the second rises the last 0.4 of a screen into place (easing out) — both
 * smeared with chromatic aberration about the crack. Left resting part of the way through, the page
 * eases on to whichever end is nearer (the clone's auto-centre).
 *
 * Here: Home's hero → What we do. Each one's WebGL cuts its own side (src/lib/webgl/ice-cut.js);
 * their words follow the crack with a soft-edged mask (cutMask), and the drift is a transform
 * (cutShift). With reduced motion the sections scroll as they always do and nothing eases on its
 * own; the crack still follows the scroll. Nothing of three.js here: the page reads it as well as
 * the worlds.
 */

/**
 * The clone's numbers: the slant (up `slope` px for each px leftwards), the reach of its bend (the
 * noise's, as a share of the slant), how far each section travels (`parallax` screens, cubic), the
 * blocks' jolt (`shift` screens), the aberration's strength (`distort`); the falloffs' margins — the
 * smear's (`blur`), the jolt's along the slant (`jolt`) and through the blocks (`blocks`), the
 * slant's (`cut`) and the ice's (`ice`); the auto-centre: once the scroll has rested `idle` s, over
 * `duration` s, on the clone's inOut3 curve
 */
export const ICE_CUT = {
  slope: 0.2,
  bend: 0.4,
  parallax: 0.4,
  shift: 0.025,
  distort: 12,
  margins: { blur: 2, jolt: 0.9, blocks: 1, cut: 0.2, ice: 2 },
  snap: { idle: 1.4, duration: 2, ease: "M0,0 C0.6,0 0,1 1,1" },
};

/** For gsap.matchMedia: the cut as the clone has it, or — reduced motion — without its drift or its snap */
export const CUT_MOTION = {
  motion: "(prefers-reduced-motion: no-preference)",
  calm: "(prefers-reduced-motion: reduce)",
};

/** The textures' means (public/images/home/transition): the ice's grey, the bend's — where the words' mask puts the crack */
const MEAN = { ice: 0.4, bend: 0.32 };

/** Nearer than this to either end, the cut is at rest (a scroll a fraction of a pixel short) */
const EDGE = 0.002;

/** The slant as a CSS gradient's angle (0deg points up, turning clockwise) */
const ANGLE = Math.atan(ICE_CUT.slope);
const DEGREES = `${((ANGLE * 180) / Math.PI).toFixed(3)}deg`;

/**
 * How far each section has travelled `progress` into the cut, in screens: the first up (`leaving`),
 * the second still to rise (`arriving`). With reduced motion (`calm`) they move with the page, as
 * ever — only the crack crosses them
 */
export function cutShift(progress, calm = false) {
  if (calm) return { leaving: progress, arriving: 1 - progress };
  return { leaving: ICE_CUT.parallax * progress ** 3, arriving: ICE_CUT.parallax * (1 - progress) ** 3 };
}

/**
 * The mask for a section's words `progress` into the cut — "" at rest. Their box spans the screen
 * (`width` × `height` px), its bottom edge `bottom` px above the screen's; the first section's show
 * above the crack, the second's (`second`) below it. The crack is soft: all cut below one line, not
 * at all above another parallel to it — where the shaders' cut is 1 and 0, the ice and the bend at
 * their means.
 */
export function cutMask(progress, { width, height, bottom }, second = false) {
  if (progress <= 0 || progress >= 1) return "";
  const { slope, bend, margins } = ICE_CUT;
  const slant = slope * (width / height);
  // How far the slant's falloff has climbed (screen heights), and the bend's mean push on it
  const climb = -margins.cut + (1 + margins.cut) * progress * (1 + slant);
  const push = slant * (2 * MEAN.bend - 1) * bend;
  const cut = climb + (margins.cut * (1 - MEAN.ice)) / (1 + margins.ice);
  const clear = climb + margins.cut * (1 - MEAN.ice / (1 + margins.ice));
  // Along the gradient, in px from the box's bottom left corner
  const along = (at) => (((at - push) * height - bottom) * Math.cos(ANGLE)).toFixed(1);
  const [below, above] = second ? ["#000", "transparent"] : ["transparent", "#000"];
  return `linear-gradient(${DEGREES}, ${below} ${along(cut)}px, ${above} ${along(clear)}px)`;
}

/**
 * The clone's auto-centre for a cut: `update(progress, start, end)` with every scroll through it
 * (`start` and `end`: the cut's two ends, as scroll positions). Left resting part of the way through
 * for `snap.idle` s, the page eases on to the nearer end — not while a finger's on the screen. Only
 * for those who don't mind motion (Lenis would jump otherwise)
 */
export function createCutSnap() {
  const { idle, duration, ease } = ICE_CUT.snap;
  const easing = CustomEase.create("igloo-inOut3", ease, { precision: 2 });
  let timer = 0;
  const update = (progress, start, end) => {
    window.clearTimeout(timer);
    if (progress <= EDGE || progress >= 1 - EDGE) return;
    timer = window.setTimeout(() => {
      const { lenis } = window;
      if (!lenis || lenis.isStopped) return;
      if (lenis.isTouching) update(progress, start, end);
      else lenis.scrollTo(progress < 0.5 ? start : end, { duration, easing });
    }, idle * 1000);
  };
  return { update, kill: () => window.clearTimeout(timer) };
}
