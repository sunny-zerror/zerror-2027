import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshStandardMaterial,
  MirroredRepeatWrapping,
  RGBAFormat,
  UnsignedByteType,
} from "three";
import { createNoise3D, fbm, ridged, seededRandom } from "@/lib/webgl/noise";

/*
 * The planet the gate stands on — the designer's landscape (assets/home/01-hero/options/portal/
 * portal13.py, near_h / far_h) rebuilt as a heightfield: a raised, flat crown under the gate with
 * steep ledged sides, rolling low land with mounds and ridges around it, and far ranges on the
 * horizon. Lunar craters are added on top (the hero render's ground is pitted like the Moon's).
 * About's world stands on the same land, with its lake carved in (about-world/land.js).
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
const HERO_GRIDS = [
  { x: [-17, 17], y: [-12, 16.5], count: { large: [300, 252], small: [170, 142] } },
  { x: [-170, 170], y: [15.5, 270], yPower: 1.5, count: { large: [180, 110], small: [110, 70] } },
];

/** Craters: cell size, share of cells with one, radius as a share of the cell, depth as a share of the radius */
const CRATERS = [
  { cell: 1.6, chance: 0.55, radius: [0.18, 0.42], depth: 0.16 },
  { cell: 0.55, chance: 0.6, radius: [0.16, 0.4], depth: 0.2 },
];

/** The land's height at a point of the script's ground plane (x, y): y here is −z in the scene */
export function createHeight(seed = 5) {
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

  function near(x, y) {
    const r =
      Math.hypot(x * 0.82, y - 0.3) * (1 + 0.22 * noise(x * 0.28, y * 0.28, 2) + 0.06 * noise(x * 1.4, y * 1.4, 3));
    const edge = smooth(2.1, 3.7, r); // 0 on the crown, 1 on the low land
    const drop = -1.35 * edge;
    const band = 4 * edge * (1 - edge); // strongest on the slope
    const ledges = 0.34 * band * (ridged(noise, x * 0.9, y * 0.9, 6, 1, 2, 4, 0.9, 2) - 0.9);
    const low = smooth(3.2, 6.5, r);
    const mounds = 0.5 * fbm(noise, x * 0.15, y * 0.15, 1.3, 1, 2, 4);
    const ridges = 0.16 * (ridged(noise, x * 0.32, y * 0.32, 4.2, 1, 2, 4, 0.9, 2) - 0.9);
    const bumps = 0.05 * fbm(noise, x * 1.5, y * 1.5, 8, 0.8, 2, 4);
    // The script's two displace modifiers: clouds (fine lumps) and a cellular pitting
    const lumps = 0.035 * fbm(noise, x * 5.5, y * 5.5, 12, 0.6, 2, 3);
    const pits = craters(x, y) * (0.35 + 0.65 * smooth(1.2, 2.6, r));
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

async function buildGrid(height, grid, [nx, ny], signal) {
  const share = grid.share;
  const xs = axis(grid.x, nx, { focus: grid.xFocus, share });
  const ys = axis(grid.y, ny, { power: grid.yPower, focus: grid.yFocus, share });
  const positions = new Float32Array(nx * ny * 3);
  const uvs = new Float32Array(nx * ny * 2);
  let sliceStart = performance.now();
  for (let j = 0; j < ny; j++) {
    const yy = ys[j];
    for (let i = 0; i < nx; i++) {
      const xx = xs[i];
      const k = j * nx + i;
      positions[k * 3] = xx;
      positions[k * 3 + 1] = height(xx, yy);
      positions[k * 3 + 2] = -yy;
      uvs[k * 2] = xx / 3;
      uvs[k * 2 + 1] = yy / 3;
    }
    if (performance.now() - sliceStart > 8) {
      await breathe();
      if (signal.aborted) return null;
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

/** A tiling relief for the dust's fine grain — fBm and small pits — read as a bump map */
async function buildRelief(signal, size = 256) {
  const noise = createNoise3D(11);
  const random = seededRandom(3);
  const data = new Uint8Array(size * size * 4);
  const pits = Array.from({ length: 60 }, () => [random() * size, random() * size, 2 + random() * 7]);
  let sliceStart = performance.now();
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let h = 0.5 + 0.32 * fbm(noise, x / 22, y / 22, 0.5, 0.7, 2, 4) + 0.12 * noise(x / 3.5, y / 3.5, 9);
      for (const [px, py, pr] of pits) {
        const d = Math.hypot(x - px, y - py) / pr;
        if (d < 1.4) h += d < 1 ? -0.25 * (1 - d * d) : 0.08 * Math.exp(-(((d - 1) / 0.25) ** 2));
      }
      const v = Math.round(Math.min(1, Math.max(0, h)) * 255);
      data.set([v, v, v, 255], (y * size + x) * 4);
    }
    if (performance.now() - sliceStart > 8) {
      await breathe();
      if (signal.aborted) return null;
      sliceStart = performance.now();
    }
  }
  const texture = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  texture.wrapS = texture.wrapT = MirroredRepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/**
 * The land as a mesh per grid, sharing one material: dark regolith, lit by the moon. Its far
 * reaches fade out by distance (alpha, between the `fog` distances) into the sky composited under
 * the scene — the script's haze — and the whole of it fades with `uniforms.uWorld` as the scene
 * falls away into the dark. `color` is the dust's (the hero's, tuned to its moonlight, by default).
 * Returns null if cancelled.
 */
export async function createTerrain({
  height = createHeight(),
  grids = HERO_GRIDS,
  fog = [18, 120],
  color = [0.05, 0.053, 0.064],
  small = false,
  signal,
}) {
  const relief = await buildRelief(signal);
  if (!relief) return null;
  const geometries = [];
  for (const grid of grids) {
    const geometry = await buildGrid(height, grid, small ? grid.count.small : grid.count.large, signal);
    if (!geometry) {
      geometries.forEach((built) => built.dispose());
      relief.dispose();
      return null;
    }
    geometries.push(geometry);
  }

  const uniforms = { uWorld: { value: 1 }, uFog: { value: fog } };
  const material = new MeshStandardMaterial({
    color: new Color(...color),
    roughness: 0.94,
    metalness: 0,
    bumpMap: relief,
    bumpScale: 0.7,
    transparent: true,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWorld = uniforms.uWorld;
    shader.uniforms.uFogRange = { value: uniforms.uFog.value };
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uWorld;\nuniform vec2 uFogRange;")
      .replace(
        "#include <dithering_fragment>",
        /* glsl */ `#include <dithering_fragment>
        // The haze: far land fades into the sky behind it; then everything with the world
        float haze = smoothstep(uFogRange.x, uFogRange.y, length(vViewPosition));
        gl_FragColor.a *= (1.0 - 0.92 * haze) * uWorld;`,
      );
  };

  const meshes = geometries.map((geometry) => {
    const mesh = new Mesh(geometry, material);
    mesh.receiveShadow = true;
    mesh.renderOrder = -1;
    return mesh;
  });
  return {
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
