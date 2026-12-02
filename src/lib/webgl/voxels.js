import { ClampToEdgeWrapping, Data3DTexture, LinearFilter, RGBAFormat, UnsignedByteType } from "three";

/**
 * Signed distances are stored in the alpha byte as ±DISTANCE_RANGE, in widths of the volume —
 * the encoding of the Igloo footer's volumes (decoded in the shader as (a * 2 - 1) * 2)
 */
export const DISTANCE_RANGE = 2;

/**
 * Bakes a pixel-art voxel shape (see shapes.js) into the 3D texture the particles settle onto, in
 * the format of the Igloo footer's volume textures: rgb is the outward surface normal (the
 * gradient of the signed distance), a the signed distance itself, negative inside. The shape
 * fills `fill` of the cube (the footer's logos filled 0.875); the rest is margin.
 */
export function createVoxelVolume({ rows, depth }, { resolution = 64, fill = 0.875 } = {}) {
  const n = resolution;
  const height = rows.length;
  const width = Math.max(...rows.map((row) => row.length));
  const extent = Math.max(width, height) / fill; // the cube's side, in voxels
  const at = (i) => ((i + 0.5) / n - 0.5) * extent; // texel → voxels from the centre

  // Every cell a texel can be nearest to: the drawing plus a margin of empty cells. Columns run
  // right to left in x: the camera looks from the shape's −z side, where world −x is screen right,
  // so a drawing reads on screen as it's drawn
  const margin = Math.ceil((extent - Math.min(width, height)) / 2) + 1;
  const charAt = (row, col) => rows[row]?.[col] ?? ".";
  const cells = [];
  for (let row = -margin; row < height + margin; row++) {
    for (let col = -margin; col < width + margin; col++) {
      // Only cells on an edge of the drawing can be the nearest one
      let edge = false;
      for (let dr = -1; dr <= 1 && !edge; dr++) {
        for (let dc = -1; dc <= 1 && !edge; dc++) edge = charAt(row + dr, col + dc) !== charAt(row, col);
      }
      if (edge) cells.push({ x: width / 2 - col - 0.5, y: height / 2 - row - 0.5, char: charAt(row, col) });
    }
  }

  // Distance from a point to a unit cell — exact outside it
  const toCell = (x, y, cell) => {
    const dx = Math.abs(x - cell.x) - 0.5;
    const dy = Math.abs(y - cell.y) - 0.5;
    const ox = Math.max(dx, 0);
    const oy = Math.max(dy, 0);
    return Math.sqrt(ox * ox + oy * oy) + Math.min(Math.max(dx, dy), 0);
  };

  // Each character is a layer: a 2D signed distance field, extruded to its depth below
  const layers = Object.entries(depth).map(([char, voxels]) => {
    const solid = cells.filter((cell) => cell.char === char);
    const empty = cells.filter((cell) => cell.char !== char);
    const field = new Float32Array(n * n);
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const x = at(i);
        const y = at(j);
        const inside = charAt(Math.floor(height / 2 - y), Math.floor(width / 2 - x)) === char;
        let distance = Infinity;
        for (const cell of inside ? empty : solid) distance = Math.min(distance, toCell(x, y, cell));
        field[i + j * n] = inside ? -distance : distance;
      }
    }
    return { field, half: voxels / 2 };
  });

  // 3D: the union of the extruded layers, in widths of the volume
  const distances = new Float32Array(n * n * n);
  for (let k = 0; k < n; k++) {
    const z = Math.abs(at(k));
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        let distance = Infinity;
        for (const { field, half } of layers) {
          const a = field[i + j * n];
          const b = z - half;
          const outside = Math.sqrt(Math.max(a, 0) ** 2 + Math.max(b, 0) ** 2);
          distance = Math.min(distance, Math.min(Math.max(a, b), 0) + outside);
        }
        distances[i + j * n + k * n * n] = distance / extent;
      }
    }
  }

  // Normals from central differences, then both packed into bytes
  const clamp = (i) => Math.min(n - 1, Math.max(0, i));
  const sample = (i, j, k) => distances[clamp(i) + clamp(j) * n + clamp(k) * n * n];
  const toByte = (value) => Math.round(Math.min(1, Math.max(0, value)) * 255);
  const data = new Uint8Array(n * n * n * 4);
  for (let k = 0; k < n; k++) {
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const gx = sample(i + 1, j, k) - sample(i - 1, j, k);
        const gy = sample(i, j + 1, k) - sample(i, j - 1, k);
        const gz = sample(i, j, k + 1) - sample(i, j, k - 1);
        const length = Math.sqrt(gx * gx + gy * gy + gz * gz);
        const index = i + j * n + k * n * n;
        const o = index * 4;
        // A flat spot (no gradient) faces the camera
        data[o] = toByte(length ? (gx / length) * 0.5 + 0.5 : 0.5);
        data[o + 1] = toByte(length ? (gy / length) * 0.5 + 0.5 : 0.5);
        data[o + 2] = toByte(length ? (gz / length) * 0.5 + 0.5 : 1);
        data[o + 3] = toByte((distances[index] / DISTANCE_RANGE) * 0.5 + 0.5);
      }
    }
  }

  const texture = new Data3DTexture(data, n, n, n);
  texture.format = RGBAFormat;
  texture.type = UnsignedByteType;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.wrapS = ClampToEdgeWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.wrapR = ClampToEdgeWrapping;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}
