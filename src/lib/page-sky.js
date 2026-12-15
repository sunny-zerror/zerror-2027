import { ScrollTrigger } from "@/lib/gsap";

/*
 * Home's one sky (the user, 2026-12-15: every section in the same universe — not the hero's stars,
 * a blue gradient behind the sphere and What we do, other stars behind Clients and others again
 * behind the closing call). The page's fixed backdrop draws it behind everything (particle-volume.js,
 * view.backdrop "stars": planet/universe.js, the hero's black sky of twinkling, wheeling stars and
 * shooting stars), and the worlds over it leave a sky of their own out and see through to it
 * (planet/post.js `skyBehind`) — so the stars never change from one section to the next.
 *
 * Here, which way it's seen and how much of it is out — nothing of three.js, so the page reads it as
 * well as the worlds (webgl/sky-view.js turns it into a camera). While the hero tells its story the
 * sky is seen as the hero's camera sees it (aimSky), turning as that does; its intro brings the stars
 * up out of the black (holdSky). Past the hero, as the page scrolls on, the view climbs up into the
 * stars (SKY_CLIMB, climbSky) — till the closing call, whose view comes down out of them onto the snow
 * (night-world.js RISE: the same tilt, the same ease) and takes the sky down with it. The call's mouse
 * turns it as it turns the call's view (lookSky).
 */

/**
 * The climb: how far up into the stars the view has turned by the time the closing call comes in
 * (°) — the call's view comes down from the same height (night-world.js RISE). Both move in step with
 * the page's smooth scroll, no lag of their own, eased in and out over the way (the user, 2026-12-15:
 * the call's camera in sync with the scrolling, as About's)
 */
export const SKY_CLIMB = { tilt: 42 };

export const pageSky = {
  // The hero's camera as it last drew: its turn (camera to world, a quaternion's x, y, z, w), its lens
  aim: [0, 0, 0, 1],
  fov: 35.6,
  zoom: 1,
  // Up into the stars, 0–1 of the climb's tilt: as drawn, and where the scroll has it
  climb: { now: 0, to: 0 },
  // The call's view turned after the mouse (radians)
  look: { yaw: 0, pitch: 0 },
  // What holds the stars back (the hero's intro): each a share of them, or a function giving one
  holds: new Map(),
  // Counts every change, for a still frame (reduced motion) to be drawn again when one comes
  version: 0,
};

/** The hero's camera, as it draws a frame: the sky is seen as it sees it */
export function aimSky({ quaternion: { x, y, z, w }, fov, zoom }) {
  const { aim } = pageSky;
  if (aim[0] === x && aim[1] === y && aim[2] === z && aim[3] === w && pageSky.fov === fov && pageSky.zoom === zoom) {
    return;
  }
  pageSky.aim = [x, y, z, w];
  pageSky.fov = fov;
  pageSky.zoom = zoom;
  pageSky.version += 1;
}

/** `owner` holds the stars back to `opacity` (0–1, or a function giving it each frame) — till released */
export function holdSky(owner, opacity) {
  pageSky.holds.set(owner, opacity);
  pageSky.version += 1;
}

export function releaseSky(owner) {
  if (pageSky.holds.delete(owner)) pageSky.version += 1;
}

/** The call's view turned after the mouse, `yaw` about the upright and `pitch` up (radians) */
export function lookSky(yaw, pitch) {
  const { look } = pageSky;
  if (look.yaw === yaw && look.pitch === pitch) return;
  look.yaw = yaw;
  look.pitch = pitch;
  pageSky.version += 1;
}

/**
 * The climb, scrubbed by the scroll: up into the stars as the page goes on from `from`'s foot at the
 * screen's foot till `to`'s top comes up there, then back down as `to`'s top comes up the screen to
 * its top (the closing call coming down onto the snow). Returns its undoing
 */
export function climbSky(from, to) {
  const parts = { up: 0, down: 0 };
  const set = () => {
    pageSky.climb.to = parts.down > 0 ? 1 - parts.down : parts.up;
    pageSky.version += 1;
  };
  const track = (part) => {
    const update = (self) => {
      parts[part] = self.progress;
      set();
    };
    return { onUpdate: update, onRefresh: update };
  };
  const up = ScrollTrigger.create({
    trigger: from,
    start: "bottom bottom",
    endTrigger: to,
    end: "top bottom",
    ...track("up"),
  });
  const down = ScrollTrigger.create({ trigger: to, start: "top bottom", end: "top top", ...track("down") });
  return () => {
    up.kill();
    down.kill();
    pageSky.climb.to = 0;
    pageSky.version += 1;
  };
}

/** How much of the sky is out now (0–1): as little as anything holding it back says */
export function skyOpacity() {
  let opacity = 1;
  for (const hold of pageSky.holds.values()) opacity = Math.min(opacity, typeof hold === "function" ? hold() : hold);
  return Math.min(Math.max(opacity, 0), 1);
}

/** What changes whenever the sky does — its stars coming up, its climb still easing too */
export function skyVersion() {
  const { climb } = pageSky;
  return `${pageSky.version} ${skyOpacity().toFixed(3)} ${Math.abs(climb.to - climb.now) > 1e-4}`;
}
