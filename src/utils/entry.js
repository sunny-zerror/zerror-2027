/*
 * The site's door. A page first opens behind the loading screen (components/layout/Loader.jsx),
 * which stays up while the name's definition types in and the page loads: only once it goes does the
 * page play what it opens with — the entrances (GlobalAnimations), Home's intro (brick-world.js) —
 * and start counting towards letting the chrome in (chrome.js). Once per page load: pages reached
 * later, by a link, find the door already open.
 */

let open = () => {};
const entered = new Promise((resolve) => {
  open = resolve;
});

/** Resolves once the visitor has entered the site (at once, if they already have) */
export function whenEntered() {
  return entered;
}

/** The site opens: the loading screen going */
export function enterSite() {
  open();
  entered.at = performance.now();
}

/** How long the loading screen takes to fade once the visitor enters (ms) — Loader.jsx uses it */
export const ENTER_FADE = 600;

/**
 * Resolves once the page is seen: the visitor has entered and the loading screen has faded off.
 * At once for pages reached later by a link
 */
export async function whenShown() {
  await entered;
  const left = ENTER_FADE - (performance.now() - entered.at);
  if (left > 0) await new Promise((resolve) => setTimeout(resolve, left));
}
