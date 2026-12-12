/*
 * The site's door. A page first opens behind the loading screen (components/layout/Loader.jsx),
 * which stays up until the visitor presses its button: only then does the page play what it opens
 * with — the entrances (GlobalAnimations), Home's intro (brick-world.js) — and start counting
 * towards letting the chrome in (chrome.js). Once per page load: pages reached later, by a link,
 * find the door already open.
 */

let open = () => {};
const entered = new Promise((resolve) => {
  open = resolve;
});

/** Resolves once the visitor has entered the site (at once, if they already have) */
export function whenEntered() {
  return entered;
}

/** The visitor enters: the loading screen's button */
export function enterSite() {
  open();
}
