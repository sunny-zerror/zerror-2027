/*
 * The IGLOO clone's planet surface as a model (src/lib/webgl/planet/igloo-land.js draws it): where
 * it's served — and a lighter one for phones, its textures at half the size — kept apart from the
 * engine so a page can have the browser fetch it with its HTML (NightWorld.jsx `preload`), without
 * three.js coming along.
 */
export const IGLOO_LAND_FILES = {
  url: "/models/home/hero/igloo-land.glb",
  small: "/models/home/hero/igloo-land-small.glb",
  /** Screens this wide get the full model (the night world's choice, and its preload's) */
  wide: "(min-width: 48rem)",
};
