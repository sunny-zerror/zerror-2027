import { LAND_FILES } from "@/lib/land-files";
import { GROUND } from "@/lib/webgl/planet/night";
import { createHeight, createTerrain, HERO_GRIDS, reliefTexture } from "@/lib/webgl/planet/terrain";

/*
 * The planet the gate stands on, and the pages' calls look out over (night-world.js, About's call):
 * the designer's regolith (planet/terrain.js — the Portal script's raised crown, its ledged sides,
 * the cratered low land round it and the ranges on the horizon, as the Figma renders have it), its
 * heights made ahead (src/lib/land-files.js: one small file, no work on the page) so it comes in with
 * everything else, lit by the planet's night (planet/night.js) — the moon's shadows falling on it —
 * the crystals' blue pooling round their clusters and the ground in the piers' shade round their feet
 * (`footprint`). One continuous land from the gate's feet to the horizon. With `wind` (the night's
 * wind noise and its strength) dust drifts over it; with `intro` (the hero intro's textures) it plays
 * the hero's intro. `scale` grows it with the gate (bricks.js GROW).
 */

/**
 * How large the land is drawn about the view it's seen from: its crown — the designer's raised ground
 * under the gate — wide enough to be the gate's plaza (the Figma render: the gate on a broad, clean
 * stretch of ground, the cratered land falling away behind it). The hero grows it with the gate too
 * (bricks.js GROW); the calls' night world, seen from the hero's rest view without the gate, as it is
 */
export const LAND_SCALE = 1.6;

/** The heights' seed: the designer's land (createHeight's own) */
const SEED = 5;

/** The intro played out: every part of the land there */
const INTRO_DONE = { wave: 1, wave2: 1, near: 1, far: 1 };

/** land-files.js's file → the grids' heights (Float32Array each, row by row) and the relief's bytes (RGBA) */
function decodeLand(buffer) {
  const headerLength = new DataView(buffer).getUint32(0, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, headerLength)));
  let offset = 4 + headerLength;
  const heights = header.grids.map(({ nx, ny, min, max }) => {
    const packed = new Uint16Array(buffer, offset, nx * ny);
    offset += packed.byteLength;
    const span = (max - min) / 65535;
    return Float32Array.from(packed, (v) => min + v * span);
  });
  const size = header.relief;
  const grain = new Uint8Array(buffer, offset, size * size);
  const relief = new Uint8Array(size * size * 4);
  for (let k = 0; k < grain.length; k++) relief.set([grain[k], grain[k], grain[k], 255], k * 4);
  return { heights, relief: reliefTexture(relief, size), counts: header.grids.map(({ nx, ny }) => [nx, ny]) };
}

/** The land's file, decoded — or, should it not load, nothing: the land is then worked out on the page */
async function loadLand(url, signal) {
  try {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`${url}: ${response.status}`);
    return decodeLand(await response.arrayBuffer());
  } catch (error) {
    if (signal?.aborted) return null;
    console.warn("The land could not load, so it's worked out here:", error);
    return null;
  }
}

/**
 * The land: { group, uniforms, heightAt(x, z), setCrystals(lights, colour), update(frame), dispose() }
 * — or null if cancelled (`signal`)
 */
export async function createLand({
  small = false,
  intro = null,
  footprint = null,
  wind = null,
  scale = 1,
  color = GROUND,
  signal,
} = {}) {
  const made = await loadLand(small ? LAND_FILES.small : LAND_FILES.url, signal);
  if (signal?.aborted) return made?.relief.dispose() ?? null;
  // The grids as made: their vertex counts from the file, whichever screen it was made for
  const grids = made
    ? HERO_GRIDS.map((grid, g) => ({ ...grid, count: { large: made.counts[g], small: made.counts[g] } }))
    : HERO_GRIDS;
  const { heights = null, relief = null } = made ?? {};
  const height = createHeight(SEED, { soft: true });
  const terrain = await createTerrain({
    height,
    grids,
    heights,
    relief,
    small,
    color,
    intro,
    wind,
    crystals: true,
    // Its fine grain a little softer than the script's (the clean land)
    bump: 0.5,
    footprint: footprint && {
      inner: footprint.inner,
      outer: footprint.outer,
      depth: footprint.depth,
    },
    signal,
  });
  if (!terrain) return null;
  const { group, uniforms, material } = terrain;
  group.scale.setScalar(scale);
  // The crystals' light, dark till they're set
  uniforms.uCrystalColor.value.setRGB(0, 0, 0);

  return {
    group,
    uniforms,
    /** The ground's height at (x, z) in the world the land stands in, the land at rest */
    heightAt: (x, z) => scale * height(x / scale, -z / scale),
    /** The crystals: [{ position, size }] — their light pooling on the land round them — and its colour */
    setCrystals(lights, colour) {
      uniforms.uCrystals.value.forEach((slot, index) => {
        const light = lights[index];
        if (light) slot.set(light.position.x, light.position.y, light.position.z, light.size);
        else slot.set(0, 0, 0, 0);
      });
      uniforms.uCrystalColor.value.setRGB(...colour);
    },
    /**
     * A frame: the time (s), how much of the world is there and how far it's sunk, the intro's state
     * (played out, if not given), how much of the gate still stands on it (its piers' shade)
     */
    update({ time, world = 1, sink = 0, intro: state = INTRO_DONE, standing = 1 }) {
      uniforms.uTime.value = time;
      uniforms.uWorld.value = world;
      uniforms.uIntro.value = state.wave;
      uniforms.uIntro2.value = state.wave2;
      uniforms.uIntroNear.value = state.near;
      uniforms.uIntroFar.value = state.far;
      uniforms.uFoot.value.w = footprint ? standing : 0;
      group.position.y = sink;
      group.visible = world > 0.001;
      // Fading, it lets what's behind it show through it
      material.depthWrite = world > 0.99;
    },
    dispose() {
      terrain.dispose();
    },
  };
}
