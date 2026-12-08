/*
 * Whether something opaque fills the screen in front of the page's fixed WebGL backdrop — Home's
 * hero, its planet all there in front of What we do's engine. The backdrop rests meanwhile
 * (particle-volume.js): there's nothing of it to see, and the GPU is better spent on what covers it.
 *
 * And whether the backdrop is drawing at all: Home's closing call makes its world while it rests
 * (closing-world.js), so the long frames of the making never stall something moving on screen.
 *
 * And the page's curtain: Home's hero loads behind a black cover, so while it's down nothing anyone
 * sees moves — the moment for the page's other worlds to do what stalls a frame (compile their
 * shaders, upload their textures): warmUp(). The hero lowers it as it mounts (HeroStage.jsx) and
 * lifts it before its intro only once what began behind it is done (brick-world.js).
 */

const covers = new Set();
const drawing = new Set();
/** The curtain while it's down: the warm-ups begun behind it */
let curtain = null;

/** `owner` covers the backdrop now — or no longer does */
export function setCovering(owner, covering) {
  if (covering) covers.add(owner);
  else covers.delete(owner);
}

/** Whether anything covers the backdrop */
export function backdropCovered() {
  return covers.size > 0;
}

/** `owner` (a backdrop) draws its frames now — or rests */
export function setBackdropDrawing(owner, on) {
  if (on) drawing.add(owner);
  else drawing.delete(owner);
}

/** Whether a backdrop is drawing: something moving on screen behind the page */
export function backdropDrawing() {
  return drawing.size > 0;
}

/** The page is behind its cover from now (Home's hero, as it mounts) — till liftCurtain() */
export function lowerCurtain() {
  curtain ??= { tasks: [] };
}

/**
 * Runs `task` (it may return a promise) behind the cover, the curtain waiting for it — or, the page
 * not behind one (no hero, or it's lifted), returns false and leaves it to the caller
 */
export function warmUp(task) {
  if (!curtain) return false;
  curtain.tasks.push(
    Promise.resolve()
      .then(task)
      .catch(() => {}),
  );
  return true;
}

/**
 * The cover's about to lift: resolves once every warm-up begun behind it is done (those begun while
 * it waits too), or after `limit` ms whatever happens; from then on warmUp() declines
 */
export async function liftCurtain(limit = 4000) {
  const lifting = curtain;
  if (!lifting) return;
  const timeout = new Promise((resolve) => setTimeout(resolve, limit));
  let waited = 0;
  while (waited < lifting.tasks.length) {
    const tasks = lifting.tasks.slice(waited);
    waited = lifting.tasks.length;
    if ((await Promise.race([Promise.all(tasks).then(() => false), timeout.then(() => true)])) === true) break;
  }
  if (curtain === lifting) curtain = null;
}
