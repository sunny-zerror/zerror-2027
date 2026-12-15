import { AmbientLight, DirectionalLight, Vector3 } from "three";

/*
 * The planet's night, shared by the worlds that stand on it — Home's hero (brick-world.js) and the
 * night world behind the pages' calls (night-world.js): the moon behind the gate and the lights it
 * gives the land, the moonlit sand, the crystals' brand blue and the light inside them, and the
 * wind's noise that drifts snow over the ground (planet/igloo-land.js) and sand over the dunes
 * (planet/terrain.js).
 */

/** The moon behind the gate (top right, the script's MOON_DIR), in three's units */
export const MOON = new Vector3(0.269, 0.218, -0.937).normalize();

/** The planet's lights: the moon, a fill from the sky, one along the slope, and the night's own blue */
export const LIGHTS = {
  moon: { color: [0.78, 0.84, 1.0], intensity: 2.3 },
  skyFill: { color: [0.55, 0.65, 1.0], intensity: 0.34, from: [-5, 6, 9], to: [0, 1.4, 0] },
  slopeFill: { color: [0.6, 0.7, 1.0], intensity: 0.2, from: [-3.5, 1.2, 7.5], to: [0, -0.7, 2.6] },
  night: { color: [0.25, 0.35, 1.0], intensity: 0.07 },
};

/**
 * The crystals: the brand's blue (--color-brand, read from the page; `fallback` without it), and the
 * light inside each cluster — the same blue lifted a little, so it still shows on the dust
 */
export const CRYSTALS = { fallback: [0, 17 / 255, 208 / 255], light: [0.05, 0.12, 1.0] };

/** The ground: moonlit sand (linear) */
export const GROUND = [0.06, 0.063, 0.078];

/** The wind's noise (the IGLOO clone's wind_noise), for the sand it drifts over the land */
export const WIND_URL = "/images/home/hero/wind-noise.webp";

/**
 * The planet's lights, added to `scene`: the moon from MOON — casting shadows when `shadow` is given
 * ({ size }: the map's, over the gate's box) — the two fills and the night's ambient. Each keeps its
 * strength in userData.strength, for a world to fade it by. Returns { moon, skyFill, slopeFill, night }.
 */
export function createNightLights(scene, { shadow = null } = {}) {
  const light = (kind, { color, intensity }) => {
    const it = kind === "ambient" ? new AmbientLight() : new DirectionalLight();
    it.color.setRGB(...color);
    it.intensity = intensity;
    it.userData.strength = intensity;
    scene.add(it);
    if (it.target) scene.add(it.target);
    return it;
  };
  const lights = {};
  lights.moon = light("directional", LIGHTS.moon);
  lights.moon.position
    .copy(MOON)
    .multiplyScalar(14)
    .add(new Vector3(0, 1.5, 0));
  lights.moon.target.position.set(0, 1.5, 0);
  if (shadow) {
    lights.moon.castShadow = true;
    const map = lights.moon.shadow;
    map.mapSize.setScalar(shadow.size);
    Object.assign(map.camera, { left: -4, right: 4, top: 4, bottom: -3.4, near: 4, far: 26 });
    map.bias = -0.0004;
    map.normalBias = 0.015;
    map.radius = 3;
  }
  for (const name of ["skyFill", "slopeFill"]) {
    lights[name] = light("directional", LIGHTS[name]);
    lights[name].position.set(...LIGHTS[name].from);
    lights[name].target.position.set(...LIGHTS[name].to);
  }
  lights.night = light("ambient", LIGHTS.night);
  return lights;
}
