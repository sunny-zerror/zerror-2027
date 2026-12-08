/*
 * The voxel shapes' distance fields, worked out — pure arithmetic, nothing of three.js — so they can
 * be baked on the page (voxels.js) or off it, this file itself running as a worker (below).
 */

/**
 * Signed distances are stored in the alpha byte as ±DISTANCE_RANGE, in widths of the volume —
 * the encoding of the Igloo footer's volumes (decoded in the shader as (a * 2 - 1) * 2)
 */
export const DISTANCE_RANGE = 2;

/** "No texel of that kind on this line yet": far, but finite, so the sums below never turn NaN */
const FAR = 1e20;

/**
 * Exact distances (in texels) from every texel of an n × n grid to the nearest one whose value is
 * `feature` — Felzenszwalb & Huttenlocher's transform, down the columns then along the rows, a
 * handful of steps a texel however far the nearest one is
 */
function distanceTransform(grid, n, feature) {
  const squared = new Float64Array(n * n);
  for (let index = 0; index < n * n; index++) squared[index] = grid[index] === feature ? 0 : FAR;
  const line = new Float64Array(n);
  const result = new Float64Array(n);
  const sites = new Int32Array(n);
  const bounds = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) line[j] = squared[i + j * n];
    transformLine(line, n, result, sites, bounds);
    for (let j = 0; j < n; j++) squared[i + j * n] = result[j];
  }
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) line[i] = squared[i + j * n];
    transformLine(line, n, result, sites, bounds);
    for (let i = 0; i < n; i++) squared[i + j * n] = result[i];
  }
  const distances = new Float32Array(n * n);
  for (let index = 0; index < n * n; index++) distances[index] = Math.sqrt(squared[index]);
  return distances;
}

/** One line of it: result[q] = the least (q − p)² + f[p] over every p — the lower envelope of parabolas */
function transformLine(f, n, result, sites, bounds) {
  let k = 0;
  sites[0] = 0;
  bounds[0] = -Infinity;
  bounds[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s;
    for (;;) {
      const p = sites[k];
      s = (f[q] + q * q - (f[p] + p * p)) / (2 * q - 2 * p);
      if (s > bounds[k]) break;
      k--;
    }
    k++;
    sites[k] = q;
    bounds[k] = s;
    bounds[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (bounds[k + 1] < q) k++;
    const p = sites[k];
    result[q] = (q - p) * (q - p) + f[p];
  }
}

/**
 * Bakes a pixel-art voxel shape (see shapes.js) into the bytes of the 3D texture the particles
 * settle onto (resolution³ texels, RGBA), in the format of the Igloo footer's volume textures: rgb
 * is the outward surface normal (the gradient of the signed distance), a the signed distance
 * itself, negative inside. The shape fills `fill` of the cube (the footer's logos filled 0.875);
 * the rest is margin.
 */
export function bakeVoxelField({ rows, depth }, { resolution = 64, fill = 0.875 } = {}) {
  const n = resolution;
  const height = rows.length;
  const width = Math.max(...rows.map((row) => row.length));
  const extent = Math.max(width, height) / fill; // the cube's side, in voxels
  const at = (i) => ((i + 0.5) / n - 0.5) * extent; // texel → voxels from the centre

  // Each character is a layer: a 2D signed distance field, extruded to its depth below. Columns run
  // right to left in x: the camera looks from the shape's −z side, where world −x is screen right,
  // so a drawing reads on screen as it's drawn
  const charAt = (row, col) => rows[row]?.[col] ?? ".";
  const texel = extent / n; // a texel's width, in voxels
  const layers = Object.entries(depth).map(([char, voxels]) => {
    const inside = new Uint8Array(n * n);
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        inside[i + j * n] = charAt(Math.floor(height / 2 - at(j)), Math.floor(width / 2 - at(i))) === char ? 1 : 0;
      }
    }
    // From each texel to the nearest of the other kind, the edge half a texel short of it —
    // corners stay square, to within half a texel
    const toInside = distanceTransform(inside, n, 1);
    const toOutside = distanceTransform(inside, n, 0);
    const field = new Float32Array(n * n);
    for (let index = 0; index < n * n; index++) {
      field[index] = (inside[index] ? 0.5 - toOutside[index] : toInside[index] - 0.5) * texel;
    }
    return { field, half: voxels / 2 };
  });

  // 3D: the union of the extruded layers, in widths of the volume. A layer's distance at depth z is
  // its 2D one while z is within it (or the nearer face, inside), the straight line to its face
  // beyond. The same either side of z = 0, so each slice is worked out once for both
  const plane = n * n;
  const distances = new Float32Array(plane * n);
  const slice = new Float32Array(plane);
  for (let k = 0; k < n / 2; k++) {
    const z = Math.abs(at(k));
    slice.fill(Infinity);
    for (const { field, half } of layers) {
      const b = z - half;
      const bb = b * b;
      for (let index = 0; index < plane; index++) {
        const a = field[index];
        const distance = b <= 0 ? (a >= 0 ? a : Math.max(a, b)) : a > 0 ? Math.sqrt(a * a + bb) : b;
        if (distance < slice[index]) slice[index] = distance;
      }
    }
    for (let index = 0; index < plane; index++) {
      const value = slice[index] / extent;
      distances[index + k * plane] = value;
      distances[index + (n - 1 - k) * plane] = value;
    }
  }

  // Normals from central differences (clamped at the edges), then both packed into bytes
  const toByte = (value) => Math.round(Math.min(1, Math.max(0, value)) * 255);
  const data = new Uint8Array(plane * n * 4);
  const last = n - 1;
  for (let k = 0; k < n; k++) {
    const back = (k > 0 ? k - 1 : 0) * plane;
    const front = (k < last ? k + 1 : last) * plane;
    for (let j = 0; j < n; j++) {
      const down = (j > 0 ? j - 1 : 0) * n;
      const up = (j < last ? j + 1 : last) * n;
      const row = j * n;
      const layer = k * plane;
      for (let i = 0; i < n; i++) {
        const gx = distances[(i < last ? i + 1 : last) + row + layer] - distances[(i > 0 ? i - 1 : 0) + row + layer];
        const gy = distances[i + up + layer] - distances[i + down + layer];
        const gz = distances[i + row + front] - distances[i + row + back];
        const length = Math.sqrt(gx * gx + gy * gy + gz * gz);
        const index = i + row + layer;
        const o = index * 4;
        // A flat spot (no gradient) faces the camera
        data[o] = toByte(length ? (gx / length) * 0.5 + 0.5 : 0.5);
        data[o + 1] = toByte(length ? (gy / length) * 0.5 + 0.5 : 0.5);
        data[o + 2] = toByte(length ? (gz / length) * 0.5 + 0.5 : 1);
        data[o + 3] = toByte((distances[index] / DISTANCE_RANGE) * 0.5 + 0.5);
      }
    }
  }

  return data;
}

// Loaded as a worker (voxels.js bakeVoxelVolume): it says it's ready, then bakes what it's sent, off
// the page's thread, and sends the bytes back transferred, not copied. It imports nothing, so a
// bundler can hand the file over as it is; and it asks the global scope what it is, as Next compiles
// `typeof window` to a constant in client code — workers too
const { WorkerGlobalScope } = globalThis;
if (typeof WorkerGlobalScope === "function" && globalThis instanceof WorkerGlobalScope) {
  globalThis.onmessage = ({ data: { id, shape, options } }) => {
    const data = bakeVoxelField(shape, options);
    globalThis.postMessage({ id, data }, [data.buffer]);
  };
  globalThis.postMessage({ ready: true });
}
