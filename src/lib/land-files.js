/*
 * The planet's land as made ahead (src/lib/webgl/planet/land.js draws it): the designer's regolith's
 * heights, baked from planet/terrain.js's own height (createHeight) over the hero's grids, and its
 * relief — a lighter one for phones, fewer points to its grids. Kept apart from the engine so a page
 * can have the browser fetch it with its HTML (NightWorld.jsx `preload`), without three.js coming
 * along.
 */
export const LAND_FILES = {
  url: "/models/land/regolith.bin",
  small: "/models/land/regolith-small.bin",
  /** Screens this wide get the full land (the night world's choice, and its preload's) */
  wide: "(min-width: 48rem)",
};
