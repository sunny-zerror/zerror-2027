import {
  AmbientLight,
  DataTexture,
  DirectionalLight,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  Vector3,
} from "three";
import { seededRandom } from "@/lib/webgl/noise";

/*
 * The planet's night, shared by the worlds that stand on it — Home's hero (brick-world.js) and the
 * night world behind the pages' calls (night-world.js): the moon behind the gate and the lights it
 * gives the land, the moonlit regolith, the crystals' brand blue and the light inside them, and the
 * wind's noise that drifts dust over the land (planet/terrain.js).
 */

/** The moon behind the gate (top right, the script's MOON_DIR), in three's units */
export const MOON = new Vector3(0.269, 0.218, -0.937).normalize();

/** The planet's lights: the moon, a fill from the sky, one along the slope, and the night's own blue */
export const LIGHTS = {
  moon: { color: [0.78, 0.84, 1.0], intensity: 2.3 },
  skyFill: { color: [0.55, 0.65, 1.0], intensity: 0.62, from: [-5, 6, 9], to: [0, 1.4, 0] },
  slopeFill: { color: [0.6, 0.7, 1.0], intensity: 0.2, from: [-3.5, 1.2, 7.5], to: [0, -0.7, 2.6] },
  night: { color: [0.25, 0.35, 1.0], intensity: 0.12 },
};

/**
 * The crystals: the brand's blue (--color-brand, read from the page; `fallback` without it), and the
 * light inside each cluster — the same blue lifted a little, so it still shows on the dust
 */
export const CRYSTALS = { fallback: [0, 17 / 255, 208 / 255], light: [0.05, 0.12, 1.0] };

/** The ground: moonlit regolith (linear) */
export const GROUND = [0.06, 0.063, 0.078];

/**
 * The wind's noise, for the dust it drifts over the land: soft cloudy noise that tiles (periodic
 * value noise, `octaves` of it from `cells` across the tile), made here — its wisps the brighter
 * parts, lifted by `contrast`
 */
const WIND_NOISE = { size: 128, cells: 4, octaves: 4, contrast: 1.6, seed: 23 };

export function createWindNoise() {
  const { size, cells, octaves, contrast, seed } = WIND_NOISE;
  const random = seededRandom(seed);
  const field = new Float32Array(size * size);
  let amplitude = 1;
  let total = 0;
  for (let octave = 0; octave < octaves; octave++) {
    const n = cells << octave;
    const lattice = Float32Array.from({ length: n * n }, () => random());
    const at = (i, j) => lattice[((j + n) % n) * n + ((i + n) % n)];
    for (let y = 0; y < size; y++) {
      const fy = (y / size) * n;
      const j = Math.floor(fy);
      const ty = (fy - j) * (fy - j) * (3 - 2 * (fy - j));
      for (let x = 0; x < size; x++) {
        const fx = (x / size) * n;
        const i = Math.floor(fx);
        const tx = (fx - i) * (fx - i) * (3 - 2 * (fx - i));
        const top = at(i, j) + (at(i + 1, j) - at(i, j)) * tx;
        const bottom = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * tx;
        field[y * size + x] += amplitude * (top + (bottom - top) * ty);
      }
    }
    total += amplitude;
    amplitude *= 0.5;
  }
  const data = new Uint8Array(size * size * 4);
  for (let k = 0; k < field.length; k++) {
    const v = Math.min(1, Math.max(0, 0.5 + (field[k] / total - 0.5) * contrast));
    data.set([Math.round(v * 255), 0, 0, 255], k * 4);
  }
  const texture = new DataTexture(data, size, size, RGBAFormat);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/**
 * The planet's lights, added to `scene`: the moon from MOON — casting shadows when `shadow` is given
 * ({ size }: the map's, over the gate's box) — the two fills and the night's ambient, all `strength`
 * as bright (a backdrop under words, dimmer). Each keeps its strength in userData.strength, for a
 * world to fade it by. Returns { moon, skyFill, slopeFill, night }.
 */
export function createNightLights(scene, { shadow = null, strength = 1 } = {}) {
  const light = (kind, { color, intensity }) => {
    const it = kind === "ambient" ? new AmbientLight() : new DirectionalLight();
    it.color.setRGB(...color);
    it.intensity = intensity * strength;
    it.userData.strength = intensity * strength;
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
