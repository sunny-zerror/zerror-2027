import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshStandardMaterial,
  MirroredRepeatWrapping,
  RepeatWrapping,
  RGBAFormat,
  ShaderChunk,
  UnsignedByteType,
  Vector2,
  Vector4,
} from "three";
import { glslFalloff } from "@/lib/webgl/glsl";
import { createNoise3D, fbm, ridged, seededRandom } from "@/lib/webgl/noise";

/*
 * The planet the gate stands on — the designer's landscape (assets/home/01-hero/options/portal/
 * portal13.py, near_h / far_h) rebuilt as a heightfield: a raised, flat crown under the gate with
 * steep ledged sides, low land around it — mounds and ridges, lunar craters on top — and far ranges
 * on the horizon. The Home hero and the pages' calls stand on it as it is (planet/land.js, its
 * heights made ahead); About's world on the script's low land with its lake carved in
 * (about-world/land.js).
 *
 * Its low land can be a field of sand dunes instead (`dunes`): long crests across the wind, each
 * with a gentle windward slope and a steep slip face, their lines wandering, smaller dunes riding on
 * them, fine ripples in the sand (its bump map). With `wind` dust drifts over the low land in wisps.
 *
 * The script's world is z-up with the camera on −y; here y is up and the camera on +z, so a point
 * (x, y) of the script sits at (x, height, −y).
 */

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * The hero's grids: the near land, 34 × 28.5 units, and the far land out to the ranges (rows
 * bunched near), with their vertex counts on large and small screens. A grid can also crowd its
 * lines into a `focus` stretch of either axis (`share` of them), where the camera comes close.
 */
export const HERO_GRIDS = [
  { x: [-17, 17], y: [-12, 16.5], count: { large: [300, 252], small: [170, 142] } },
  { x: [-170, 170], y: [15.5, 270], yPower: 1.5, count: { large: [180, 110], small: [110, 70] } },
];

/** Craters: cell size, share of cells with one, radius as a share of the cell, depth as a share of the radius */
const CRATERS = [
  { cell: 1.6, chance: 0.55, radius: [0.18, 0.42], depth: 0.16 },
  { cell: 0.55, chance: 0.6, radius: [0.16, 0.4], depth: 0.2 },
];

/**
 * The dunes: the wind on the ground (the script's x, y — across the view to the right and a little
 * away, so the crests run diagonally across it, their long windward slopes towards the camera's
 * left and the moon behind rimming them), a dune's length
 * along it and its height, where its crest falls (share of its length: the windward slope's), how
 * far the crest lines wander; the smaller dunes riding on them; and how far out they fade to the
 * rolling land under the ranges (where the far land's rows are too sparse for them)
 */
export const DUNES = {
  wind: [0.866, 0.5],
  length: 4.6,
  height: 0.95,
  crest: 0.72,
  wander: 2.4,
  small: { length: 1.55, height: 0.15, crest: 0.68 },
  fade: [20, 42],
};

/** The sand's ripples (the bump map, along the wind): how many to a tile, their crest, how much they wander */
const RIPPLES = { count: 12, crest: 0.68, wander: 0.35 };

/** One dune across the wind, `f` (0–1) of the way along it: up the windward slope to the crest, then down the slip face */
function duneProfile(f, crest) {
  return f < crest
    ? 0.5 - 0.5 * Math.cos((Math.PI * f) / crest)
    : 0.5 + 0.5 * Math.cos((Math.PI * (f - crest)) / (1 - crest));
}

/**
 * The land's height at a point of the script's ground plane (x, y): y here is −z in the scene.
 * With `dunes`, the low land is the hero's dune field (DUNES) rather than the script's mounds.
 * Without `fine`, none of the script's finest lumps (its clouds displacement, under 20 cm): a land
 * seen close and low, through a mesh too coarse for them, leaves them to its bump map — in the mesh
 * they'd light up as a crumple of facets
 */
export function createHeight(seed = 5, { dunes = false, fine = true, soft = false } = {}) {
  // Soft: the low land's ridges, the crown's ledges and the finest lumps eased (the Figma's clean
  // land, its craters kept — planet/land.js); About's land keeps the script's own
  const rough = soft ? { ledges: 0.22, lumps: 0.02, ridges: 0.07 } : { ledges: 0.34, lumps: 0.035, ridges: 0.16 };
  const noise = createNoise3D(seed);
  const hash = (i, j, salt) => {
    let h = (i * 374761393 + j * 668265263 + salt * 2147483647) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };

  function craters(x, y) {
    let total = 0;
    for (let k = 0; k < CRATERS.length; k++) {
      const { cell, chance, radius, depth } = CRATERS[k];
      const ci = Math.floor(x / cell);
      const cj = Math.floor(y / cell);
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          const i = ci + di;
          const j = cj + dj;
          if (hash(i, j, k * 7 + 1) > chance) continue;
          const cx = (i + hash(i, j, k * 7 + 2)) * cell;
          const cy = (j + hash(i, j, k * 7 + 3)) * cell;
          const r = cell * (radius[0] + (radius[1] - radius[0]) * hash(i, j, k * 7 + 4));
          const d = Math.hypot(x - cx, y - cy) / r;
          if (d > 1.8) continue;
          const deep = r * depth;
          // A bowl with a raised rim, the rim softening outwards
          total += d < 1 ? -deep * (1 - d * d) + deep * 0.25 : deep * 0.25 * Math.exp(-(((d - 1) / 0.3) ** 2));
        }
      }
    }
    return total;
  }

  /** The dune field (DUNES): its dunes, their crests wandering and some taller, and the smaller ones on them */
  function dunesAt(x, y) {
    const [wx, wy] = DUNES.wind;
    const along = x * wx + y * wy;
    const across = -x * wy + y * wx;
    const wander = DUNES.wander * fbm(noise, across * 0.08, along * 0.03, 31, 1, 2, 3);
    const phase = (along + wander) / DUNES.length;
    const which = Math.floor(phase);
    // Each dune its own height (changing in its trough, where its profile is nothing)
    const tall = 0.55 + 0.45 * (0.5 + 0.5 * noise(across * 0.05, which * 1.7, 33));
    const { small } = DUNES;
    const smallPhase = (along + wander * 0.6 + 0.37 * across) / small.length;
    const fade = 1 - smooth(DUNES.fade[0], DUNES.fade[1], Math.hypot(x, y));
    return (
      fade *
      (DUNES.height * tall * duneProfile(phase - which, DUNES.crest) +
        small.height * duneProfile(smallPhase - Math.floor(smallPhase), small.crest))
    );
  }

  function near(x, y) {
    const r =
      Math.hypot(x * 0.82, y - 0.3) * (1 + 0.22 * noise(x * 0.28, y * 0.28, 2) + 0.06 * noise(x * 1.4, y * 1.4, 3));
    const edge = smooth(2.1, 3.7, r); // 0 on the crown, 1 on the low land
    const drop = -1.35 * edge;
    const band = 4 * edge * (1 - edge); // strongest on the slope
    const ledges = rough.ledges * band * (ridged(noise, x * 0.9, y * 0.9, 6, 1, 2, 4, 0.9, 2) - 0.9);
    const low = smooth(3.2, 6.5, r);
    const bumps = 0.05 * fbm(noise, x * 1.5, y * 1.5, 8, 0.8, 2, 4);
    // The script's two displace modifiers: clouds (fine lumps) and a cellular pitting
    const lumps = fine ? rough.lumps * fbm(noise, x * 5.5, y * 5.5, 12, 0.6, 2, 3) : 0;
    const pits = craters(x, y) * (0.35 + 0.65 * smooth(1.2, 2.6, r));
    if (dunes) {
      // Sand: the dunes over a slow swell, smooth where it lies deep; the crown keeps its rock
      const swell = 0.3 * fbm(noise, x * 0.1, y * 0.1, 1.3, 1, 2, 3);
      const sand = 1 - 0.8 * low;
      return drop + ledges + low * (dunesAt(x, y) + swell) + (0.3 + 0.7 * edge) * bumps * sand + (lumps + pits) * sand;
    }
    const mounds = 0.5 * fbm(noise, x * 0.15, y * 0.15, 1.3, 1, 2, 4);
    const ridges = rough.ridges * (ridged(noise, x * 0.32, y * 0.32, 4.2, 1, 2, 4, 0.9, 2) - 0.9);
    return drop + ledges + low * (mounds + ridges) + (0.3 + 0.7 * edge) * bumps + lumps + pits;
  }

  function far(x, y) {
    const d = Math.hypot(x * 0.6, Math.max(0, y - 2));
    const t = smooth(22, 77, d);
    if (t <= 0) return 0;
    const ridge = ridged(noise, x * 0.012, y * 0.012, 7, 0.9, 2.1, 7, 0.95, 2.2);
    const mass = 0.5 + 0.5 * noise(x * 0.004, y * 0.004, 11);
    return t * (ridge * 4.6 * (0.4 + 1.1 * mass) + 3 * mass);
  }

  return (x, y) => near(x, y) + far(x, y);
}

/** Yields to the browser between slices of work, so building the land never blocks the page */
const breathe = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Where a grid's lines fall along one axis: evenly, bunched toward the start (`power`), or `share` of them in `focus` */
function axis([from, to], count, { power = 1, focus, share = 0.5 } = {}) {
  if (!focus) return Array.from({ length: count }, (_, i) => from + (to - from) * (i / (count - 1)) ** power);
  const [a, b] = focus;
  const inner = Math.round(count * share);
  const outer = count - inner;
  const before = Math.max(1, Math.round((outer * (a - from)) / (to - from - (b - a))));
  const after = Math.max(1, outer - before);
  return [
    ...Array.from({ length: before }, (_, i) => from + ((a - from) * i) / before),
    ...Array.from({ length: inner }, (_, i) => a + ((b - a) * i) / (inner - 1)),
    ...Array.from({ length: after }, (_, i) => b + ((to - b) * (i + 1)) / after),
  ];
}

/** Where a grid's lines fall: its columns' x and its rows' y (the script's ground plane), `[nx, ny]` of them */
export function gridAxes(grid, [nx, ny]) {
  const share = grid.share;
  return {
    xs: axis(grid.x, nx, { focus: grid.xFocus, share }),
    ys: axis(grid.y, ny, { power: grid.yPower, focus: grid.yFocus, share }),
  };
}

/**
 * A grid of the land; its uvs a unit to 3 of ground — turned to run along `along` (a direction), if
 * given. Its heights worked out from `height`, or read from `heights` (row by row), made ahead
 */
async function buildGrid(height, grid, [nx, ny], signal, along = null, heights = null) {
  const { xs, ys } = gridAxes(grid, [nx, ny]);
  const [ax, ay] = along ?? [1, 0];
  const positions = new Float32Array(nx * ny * 3);
  const uvs = new Float32Array(nx * ny * 2);
  let sliceStart = performance.now();
  for (let j = 0; j < ny; j++) {
    const yy = ys[j];
    for (let i = 0; i < nx; i++) {
      const xx = xs[i];
      const k = j * nx + i;
      positions[k * 3] = xx;
      positions[k * 3 + 1] = heights ? heights[k] : height(xx, yy);
      positions[k * 3 + 2] = -yy;
      uvs[k * 2] = (xx * ax + yy * ay) / 3;
      uvs[k * 2 + 1] = (-xx * ay + yy * ax) / 3;
    }
    if (!heights && performance.now() - sliceStart > 8) {
      await breathe();
      if (signal?.aborted) return null;
      sliceStart = performance.now();
    }
  }
  const index = new Uint32Array((nx - 1) * (ny - 1) * 6);
  let n = 0;
  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i;
      const b = a + 1;
      const c = a + nx;
      const d = c + 1;
      // Rows run away from the camera (−z): wound so the land faces up
      index.set([a, b, c, b, d, c], n);
      n += 6;
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new BufferAttribute(uvs, 2));
  geometry.setIndex(new BufferAttribute(index, 1));
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * A relief texture from `heightAt(x, y)` (0–1) over a `size`² tile, built a slice at a time, its
 * tiles mirrored unless it repeats seamlessly (`repeat`) — null if cancelled
 */
async function buildTexture(signal, size, heightAt, repeat = false) {
  const data = new Uint8Array(size * size * 4);
  let sliceStart = performance.now();
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = Math.round(Math.min(1, Math.max(0, heightAt(x, y))) * 255);
      data.set([v, v, v, 255], (y * size + x) * 4);
    }
    if (performance.now() - sliceStart > 8) {
      await breathe();
      if (signal.aborted) return null;
      sliceStart = performance.now();
    }
  }
  return reliefTexture(data, size, repeat);
}

/** A relief texture of `size`² RGBA bytes, its tiles mirrored unless it repeats seamlessly (`repeat`) */
export function reliefTexture(data, size, repeat = false) {
  const texture = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  texture.wrapS = texture.wrapT = repeat ? RepeatWrapping : MirroredRepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/** The regolith's relief's size, its texels */
export const RELIEF_SIZE = 256;

/** The dust's fine grain — fBm and small pits — at a texel of the relief (0–1) */
export function createRelief(size = RELIEF_SIZE) {
  const noise = createNoise3D(11);
  const random = seededRandom(3);
  const pits = Array.from({ length: 60 }, () => [random() * size, random() * size, 2 + random() * 7]);
  return (x, y) => {
    let h = 0.5 + 0.32 * fbm(noise, x / 22, y / 22, 0.5, 0.7, 2, 4) + 0.12 * noise(x / 3.5, y / 3.5, 9);
    for (const [px, py, pr] of pits) {
      const d = Math.hypot(x - px, y - py) / pr;
      if (d < 1.4) h += d < 1 ? -0.25 * (1 - d * d) : 0.08 * Math.exp(-(((d - 1) / 0.25) ** 2));
    }
    return h;
  };
}

/** The dust's fine grain, read as a bump map */
function buildRelief(signal, size = RELIEF_SIZE) {
  return buildTexture(signal, size, createRelief(size));
}

/**
 * The sand's ripples, read as a bump map: crests across the tile's x (the uvs run along the wind),
 * each a gentle rise and a short drop, their lines wandering, over a faint grain
 */
function buildRipples(signal, size = 256) {
  const noise = createNoise3D(13);
  return buildTexture(
    signal,
    size,
    (x, y) => {
      const wander =
        RIPPLES.wander * (Math.sin((2 * Math.PI * 3 * y) / size) + 0.5 * Math.sin((2 * Math.PI * 7 * y) / size + 1.3));
      const phase = (RIPPLES.count * x) / size + wander + 0.08 * noise(x / 18, y / 18, 3);
      const ripple = duneProfile(phase - Math.floor(phase), RIPPLES.crest);
      return 0.3 + 0.45 * ripple + 0.08 * noise(x / 2.5, y / 2.5, 9);
    },
    true,
  );
}

/**
 * The wind on the ground: two lookups of a wind noise (planet/night.js windNoise), each at its own
 * scale and drifting at its own pace (texture units a second), their product lying in the low land
 * (`low`: none a course above the gate's ground, all from a couple below) and lifting the dust by
 * `strength` × the light on it, in wisps that gust and fade as the two layers pass over each other —
 * read in `unit`s of the land, turned 45° to the view so they blow across it. None on steep faces
 * (`steep`, the up of the surface: the noise would smear down them), and none far out (`reach`).
 * createTerrain's `wind.strength` scales it.
 */
const WIND = {
  unit: 0.66,
  layers: [
    { scale: 0.1, drift: [-0.25, -0.3] },
    { scale: 0.15, drift: [-0.18, -0.225] },
  ],
  low: [0.5, 0.75],
  strength: 20,
  steep: [0.5, 0.8],
  reach: [45, 70],
};

/** How many crystal clusters can pool their light on the land (createTerrain `crystals`) */
export const LAND_CRYSTALS = 4;

/**
 * The land's lighting, its point lights (the crystals') only worked out where they reach: three.js
 * lights every pixel with every point light, though past its distance its light is nothing — on the
 * land, from high over the gate, a fifth of each frame. The same light, for less. (Should three's
 * chunk ever read differently, it's used as it is.)
 */
const lightsInReach = (() => {
  const chunk = ShaderChunk.lights_fragment_begin;
  const start = chunk.indexOf("#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )");
  const end = chunk.indexOf("#pragma unroll_loop_end", start);
  const call =
    "RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );";
  const loop = start < 0 || end < 0 ? "" : chunk.slice(start, end);
  if (!loop.includes(call)) return chunk;
  return chunk.slice(0, start) + loop.replace(call, `if ( directLight.visible ) ${call}`) + chunk.slice(end);
})();

/**
 * The hero's intro on its land (brick-world/intro.js): from the middle out, a ring of blue triangles
 * races over the empty ground (`uIntro`, the triangle layer) and behind it the land itself comes in,
 * its front glowing blue in the triangles (`uIntro2`, the terrain layer) — both 32 units out by the
 * end, their fronts made ragged by the mosaic noise. Past them the land is its far ranges: there all
 * along, fading in (`uIntroFar`); nearer, nothing shows until the ground is switched on
 * (`uIntroNear`).
 *
 * Worked out in two parts: where it shows first, before any of the land's lighting — so the ground
 * not yet revealed costs nothing but this (from high over the gate it fills the screen) — and its
 * colour once the light is in.
 */
const glslGroundIntroReveal = /* glsl */ `
  vec3 introTerrainColor = vec3(0.0);
  float introTerrainAlpha = 1.0;
  float introNear = 0.0;
  float introAlpha = 1.0;
  if (uIntro2 < 1.0) {
    // create input textures and values
    float noise = texture2D(tIntroMosaic, vDustPosition.xz * 0.07).r;
    float triangles = texture2D(tIntroTriangles, vDustPosition.xz * 0.25).r;
    vec3 blue = vec3(0.3, 0.45, 1.0);
    float inputGradient = length(vDustPosition.xz);
    inputGradient += noise * 3.5;

    // the background mountains, out of the effect's reach: always there
    float backgroundMountainsMask = smoothstep(32.0, 36.0, inputGradient);
    introNear = 1.0 - backgroundMountainsMask;

    // terrain layer
    float terrainFalloff = 1.0 - falloffsmooth(inputGradient, 0.0, 32.0, 8.0, uIntro2);
    float terrainFalloff2 = 1.0 - falloffsmooth(inputGradient, 0.0, 32.0, 3.0, uIntro2);
    introTerrainColor = terrainFalloff * triangles * blue * 3.0 + terrainFalloff2 * blue;
    introTerrainAlpha = falloff(inputGradient, -0.1, 31.9, 0.1, uIntro2);

    // triangle layer
    float triangleFalloff = 1.0 - falloffsmooth(inputGradient, 0.0, 32.0, 10.0, uIntro);
    float triangleShockwaveAlpha = falloff(inputGradient, 1.0, 33.0, 0.1, uIntro) * triangleFalloff * triangles;

    // composite layers — the nearer ground only once it's switched on
    introAlpha = backgroundMountainsMask * uIntroFar;
    introAlpha += (introTerrainAlpha + triangleShockwaveAlpha * (1.0 - introTerrainAlpha)) * introNear * uIntroNear;
    introAlpha = clamp(introAlpha, 0.0, 1.0);

    // not there yet: none of its lighting either
    if (introAlpha < 0.001) discard;
  }
`;

const glslGroundIntroColor = /* glsl */ `
  if (uIntro2 < 1.0) {
    vec3 original = gl_FragColor.rgb;
    vec3 color = original;
    color += introTerrainColor * introNear;
    color += vec3(0.3, 0.45, 1.0) * (1.0 - introTerrainAlpha) * introNear;

    // prevent snapping color at end of animation
    color = mix(color, original, smoothstep(0.8, 1.0, uIntro2));

    gl_FragColor.rgb = clamp(color, vec3(0.0), vec3(1.0));
    gl_FragColor.a *= introAlpha;
  }
`;

/**
 * The land as a mesh per grid, sharing one material: dark regolith — or, with `dunes`, sand — lit
 * by the moon. Its far reaches fade out by distance (alpha, between the `fog` distances) into the
 * sky composited under the scene — the script's haze — and the whole of it fades with
 * `uniforms.uWorld` as the scene falls away into the dark. `color` is the ground's (the hero's,
 * tuned to its moonlight, by default). With `dunes` its bump map is the sand's ripples, turned along
 * the wind; with `wind` ({ texture, strength }: the wind's noise, planet/night.js) dust drifts over
 * it (WIND; `uniforms.uTime` moves it). `bump` is its bump map's strength; `veil` ({ color, range:
 * [near, far], amount }) lays the night's haze over it with distance — the light it scatters towards
 * the eye, the land's own fading. With `intro` (the intro's triangles and mosaic textures:
 * brick-world/intro.js) it can play the hero's intro (glslGroundIntroReveal; `uniforms.uIntro`,
 * `uIntro2`, `uIntroNear`, `uIntroFar`, all 1 when it's over). With `crystals` the crystals' light
 * pools on it round each cluster (`uniforms.uCrystals`: up to LAND_CRYSTALS of (x, y, z, size),
 * `uCrystalColor`); with `footprint` ({ inner, outer, depth }: the gate's piers, bricks.js) the
 * ground round the piers' feet lies in their shade (`uniforms.uFoot`, its strength, 0 once they've
 * gone). Its heights are worked out here from `height` — or given, made ahead (`heights`: a
 * Float32Array per grid, row by row; `relief`, its bump map's texture). Returns null if cancelled.
 */
export async function createTerrain({
  height = createHeight(),
  grids = HERO_GRIDS,
  heights = null,
  relief: madeRelief = null,
  fog = [18, 120],
  color = [0.05, 0.053, 0.064],
  roughness = 0.94,
  dunes = false,
  wind = null,
  intro = null,
  crystals = false,
  footprint = null,
  bump = dunes ? 0.5 : 0.7,
  veil = null,
  small = false,
  signal,
}) {
  const relief = madeRelief ?? (await (dunes ? buildRipples(signal) : buildRelief(signal)));
  if (!relief) return null;
  const geometries = [];
  for (const [g, grid] of grids.entries()) {
    const counts = small ? grid.count.small : grid.count.large;
    const geometry = await buildGrid(height, grid, counts, signal, dunes ? DUNES.wind : null, heights?.[g]);
    if (!geometry) {
      geometries.forEach((built) => built.dispose());
      relief.dispose();
      return null;
    }
    geometries.push(geometry);
  }

  const uniforms = {
    uWorld: { value: 1 },
    uFog: { value: fog },
    uTime: { value: 0 },
    uIntro: { value: 1 },
    uIntro2: { value: 1 },
    uIntroNear: { value: 1 },
    uIntroFar: { value: 1 },
    uCrystals: { value: Array.from({ length: LAND_CRYSTALS }, () => new Vector4(0, 0, 0, 0)) },
    uCrystalColor: { value: new Color(0, 0, 0) },
    uFoot: {
      value: footprint ? new Vector4(footprint.inner, footprint.outer, footprint.depth, 1) : new Vector4(),
    },
  };
  const material = new MeshStandardMaterial({
    color: new Color(...color),
    roughness,
    metalness: 0,
    bumpMap: relief,
    bumpScale: bump,
    transparent: true,
  });
  material.defines = {
    ...(wind && { DUST_WIND: "" }),
    ...(intro && { GROUND_INTRO: "" }),
    ...(veil && { LAND_VEIL: "" }),
    ...(crystals && { LAND_CRYSTALS: LAND_CRYSTALS }),
    ...(footprint && { LAND_FOOT: "" }),
  };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWorld = uniforms.uWorld;
    shader.uniforms.uFogRange = { value: uniforms.uFog.value };
    if (crystals) {
      shader.uniforms.uCrystals = uniforms.uCrystals;
      shader.uniforms.uCrystalColor = uniforms.uCrystalColor;
    }
    if (footprint) shader.uniforms.uFoot = uniforms.uFoot;
    if (veil) {
      Object.assign(shader.uniforms, {
        uVeilColor: { value: new Color(...veil.color) },
        uVeilRange: { value: new Vector2(...veil.range) },
        uVeilAmount: { value: veil.amount },
      });
    }
    if (intro) {
      Object.assign(shader.uniforms, {
        uIntro: uniforms.uIntro,
        uIntro2: uniforms.uIntro2,
        uIntroNear: uniforms.uIntroNear,
        uIntroFar: uniforms.uIntroFar,
        tIntroTriangles: { value: intro.triangles },
        tIntroMosaic: { value: intro.mosaic },
      });
    }
    if (wind || intro || crystals || footprint) {
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vDustPosition;")
        .replace(
          "#include <project_vertex>",
          "#include <project_vertex>\nvDustPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;",
        );
    }
    if (wind) {
      Object.assign(shader.uniforms, {
        uTime: uniforms.uTime,
        tWind: { value: wind.texture },
        uWindUnit: { value: WIND.unit },
        uWindScale: { value: new Vector2(...WIND.layers.map((layer) => layer.scale)) },
        uWindDrift: { value: WIND.layers.map((layer) => new Vector2(...layer.drift)) },
        uWindLow: { value: new Vector2(...WIND.low) },
        uWindStrength: { value: WIND.strength * (wind.strength ?? 1) },
        uWindSteep: { value: new Vector2(...WIND.steep) },
        uWindReach: { value: new Vector2(...WIND.reach) },
      });
    }
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        uniform float uWorld;
        uniform vec2 uFogRange;
        #ifdef LAND_VEIL
          uniform vec3 uVeilColor;
          uniform vec2 uVeilRange;
          uniform float uVeilAmount;
        #endif
        #if defined(DUST_WIND) || defined(GROUND_INTRO) || defined(LAND_CRYSTALS) || defined(LAND_FOOT)
          varying vec3 vDustPosition;
        #endif
        #ifdef LAND_CRYSTALS
          uniform vec4 uCrystals[LAND_CRYSTALS];
          uniform vec3 uCrystalColor;
        #endif
        #ifdef LAND_FOOT
          uniform vec4 uFoot;
        #endif
        #ifdef DUST_WIND
          uniform float uTime;
          uniform sampler2D tWind;
          uniform float uWindUnit;
          uniform vec2 uWindScale;
          uniform vec2 uWindDrift[2];
          uniform vec2 uWindLow;
          uniform float uWindStrength;
          uniform vec2 uWindSteep;
          uniform vec2 uWindReach;
        #endif
        #ifdef GROUND_INTRO
          uniform float uIntro;
          uniform float uIntro2;
          uniform float uIntroNear;
          uniform float uIntroFar;
          uniform sampler2D tIntroTriangles;
          uniform sampler2D tIntroMosaic;
          ${glslFalloff}
        #endif`,
      )
      .replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>\n#ifdef GROUND_INTRO\n${glslGroundIntroReveal}\n#endif`,
      )
      .replace("#include <lights_fragment_begin>", lightsInReach)
      .replace(
        "#include <lights_fragment_end>",
        /* glsl */ `#include <lights_fragment_end>
        #ifdef LAND_CRYSTALS
          // The crystals' blue pooling on the ground round each cluster, as their light would
          vec3 crystalLight = vec3(0.0);
          for (int i = 0; i < LAND_CRYSTALS; i++) {
            vec4 crystal = uCrystals[i];
            if (crystal.w <= 0.0) continue;
            vec3 toward = vDustPosition - crystal.xyz;
            float near = dot(toward, toward) / (crystal.w * crystal.w);
            crystalLight += crystal.w * exp(-2.5 * near);
          }
          reflectedLight.directDiffuse += diffuseColor.rgb * uCrystalColor * crystalLight;
        #endif`,
      )
      .replace(
        "#include <dithering_fragment>",
        /* glsl */ `#include <dithering_fragment>
        #ifdef LAND_FOOT
          // The piers' shade round their feet: the ground darker the nearer it lies to either one
          vec2 foot = vec2(abs(vDustPosition.x) - 0.5 * (uFoot.x + uFoot.y), vDustPosition.z);
          vec2 outside = max(abs(foot) - vec2(0.5 * (uFoot.y - uFoot.x), uFoot.z), 0.0);
          float shade = exp(-length(outside) * 3.5);
          gl_FragColor.rgb *= 1.0 - 0.6 * uFoot.w * shade;
        #endif
        #ifdef DUST_WIND
          // The wind on the ground, turned 45° to the view; its two layers of noise drifting over
          // each other, in the low land
          vec3 windAt = vDustPosition / uWindUnit;
          windAt.xz = vec2(windAt.x - windAt.z, windAt.x + windAt.z) * 0.70710678;
          vec2 windUv = windAt.xz + windAt.xy;
          float wind = texture2D(tWind, windUv * uWindScale.x + fract(uTime * uWindDrift[0])).r;
          wind *= texture2D(tWind, windUv * uWindScale.y + fract(uTime * uWindDrift[1])).r;
          wind *= 1.0 - clamp(windAt.y * uWindLow.x + uWindLow.y, 0.0, 1.0);
          // None on a steep face (the noise would smear down it), none far out; as bright as the sand's light
          vec3 surface = normalize((vec4(vNormal, 0.0) * viewMatrix).xyz);
          wind *= smoothstep(uWindSteep.x, uWindSteep.y, surface.y);
          wind *= 1.0 - smoothstep(uWindReach.x, uWindReach.y, length(vDustPosition.xz));
          gl_FragColor.rgb += wind * gl_FragColor.r * uWindStrength * uWorld;
        #endif
        #ifdef GROUND_INTRO
          ${glslGroundIntroColor}
        #endif
        #ifdef LAND_VEIL
          // The night's haze between the eye and the land: its scattered light in, the land's own out
          float veil = uVeilAmount * smoothstep(uVeilRange.x, uVeilRange.y, length(vViewPosition));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, uVeilColor * gl_FragColor.a, veil);
        #endif
        // The haze: far land fades into the sky behind it; then everything with the world
        float haze = smoothstep(uFogRange.x, uFogRange.y, length(vViewPosition));
        gl_FragColor.a *= (1.0 - 0.92 * haze) * uWorld;`,
      );
  };

  const group = new Group();
  const meshes = geometries.map((geometry) => {
    const mesh = new Mesh(geometry, material);
    mesh.receiveShadow = true;
    mesh.renderOrder = -1;
    group.add(mesh);
    return mesh;
  });
  return {
    group,
    meshes,
    material,
    uniforms,
    height,
    dispose() {
      geometries.forEach((geometry) => geometry.dispose());
      material.dispose();
      relief.dispose();
    },
  };
}
