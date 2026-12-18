import { BufferAttribute, BufferGeometry, DataTexture, RGFormat, RepeatWrapping, UnsignedByteType } from "three";

/*
 * Stone laid in rings, built in code — no model file: the What we do stage's pavers
 * (stage-floor.js, the Figma's platform) and the eCommerce landing's bricks (brick-platform.js).
 *
 * A block is a box with its top edges rounded (each edge a quarter round of `bevel`, `smooth` steps
 * to its every eighth of a turn), bent round its ring: its length along the ring, its width across
 * it, its height up. One is made per ring and turned round for the rest, so a few hundred cost about
 * what a dozen would. Round things that have no blocks — a middle stone, a strip of light, the bed
 * the blocks lie on — are a cross-section swept round the middle (sweep). Each vertex carries its
 * block's `info` (4 numbers the shader reads: its seed, whether it moves…) and how much light reaches
 * it (`shade`: 1 on a top, falling down the sides into the joints).
 *
 * The grain the stone's cut from (stoneGrain) is a tiling noise made on the spot: cloudy patches in
 * its red, a fine speck in its green.
 */

const QUARTER = Math.PI / 2;

/** Steps along a block's side `half` long either way of its middle, its two ends rounded by `bevel` */
function across(half, bevel, smooth, mid) {
  const inner = half - bevel;
  const list = [];
  for (let i = smooth; i >= 1; i--) list.push(-inner - bevel * Math.tan((QUARTER / 2) * (i / smooth)));
  for (let i = 0; i <= mid; i++) list.push(-inner + (2 * inner * i) / mid);
  for (let i = 1; i <= smooth; i++) list.push(inner + bevel * Math.tan((QUARTER / 2) * (i / smooth)));
  return list;
}

/** Steps up a block's side, from its foot (0) to its top (`height`), only the top edge rounded */
function upward(height, bevel, smooth) {
  const list = [0, height - bevel];
  for (let i = 1; i <= smooth; i++) list.push(height - bevel + bevel * Math.tan((QUARTER / 2) * (i / smooth)));
  return list;
}

/**
 * One block's top and sides (never its underside), straight, centred on its middle along and across,
 * from its foot (y 0) up: { position, normal, shade, index }. Its shade is 1 on its top, `foot` at
 * the foot of its sides. `mid`: the steps along its length between its rounded ends, for the bend
 */
function roundedBlock({ length, width, height, bevel, smooth, mid, foot }) {
  const hx = length / 2;
  const hz = width / 2;
  const b = Math.min(bevel, hx * 0.9, hz * 0.9, height * 0.9);
  const X = across(hx, b, smooth, mid);
  const Z = across(hz, b, smooth, 1);
  const Y = upward(height, b, smooth);
  const ix = hx - b;
  const iz = hz - b;
  const iy = height - b;
  const position = [];
  const normal = [];
  const shade = [];
  const index = [];

  // A point on the plain box's surface, pushed out onto the rounded one from the box `b` inside it
  const vertex = (x, y, z) => {
    const cx = Math.max(-ix, Math.min(ix, x));
    const cy = Math.min(iy, y);
    const cz = Math.max(-iz, Math.min(iz, z));
    const d = Math.hypot(x - cx, y - cy, z - cz) || 1;
    const nx = (x - cx) / d;
    const ny = (y - cy) / d;
    const nz = (z - cz) / d;
    const py = cy + ny * b;
    position.push(cx + nx * b, py, cz + nz * b);
    normal.push(nx, ny, nz);
    const up = Math.min(1, Math.max(0, py / height));
    shade.push(foot + (1 - foot) * up * up * (3 - 2 * up));
  };
  // A face's grid, `U` × `V` (u × v outward), each point placed by `at`
  const face = (U, V, at) => {
    const first = position.length / 3;
    for (const v of V) for (const u of U) vertex(...at(u, v));
    const n = U.length;
    for (let j = 0; j < V.length - 1; j++) {
      for (let i = 0; i < n - 1; i++) {
        const a = first + j * n + i;
        index.push(a, a + 1, a + n + 1, a, a + n + 1, a + n);
      }
    }
  };
  face(Z, X, (z, x) => [x, height, z]);
  face(X, Y, (x, y) => [x, y, hz]);
  face(Y, X, (y, x) => [x, y, -hz]);
  face(Y, Z, (y, z) => [hx, y, z]);
  face(Z, Y, (z, y) => [-hx, y, z]);
  return { position, normal, shade, index };
}

/**
 * Everything laid so far, to be joined into one geometry (build): each part's positions, normals,
 * shades, indices and its blocks' info
 */
export function createLayout() {
  const parts = [];
  return {
    parts,

    /**
     * A ring of `count` blocks between radii `inner` and `outer` (the ring's own joints left between
     * them: `gap` at its middle), from `base` up `height`, edges rounded by `bevel` — the first one's
     * middle `turn` of a block's share of the circle round from +z. `info(i)` gives block i's four
     * numbers; `foot` the shade at the foot of its sides
     */
    ring({ inner, outer, base, height, count, gap, bevel, turn = 0, smooth = 2, foot = 0.35, info }) {
      const middle = (inner + outer) / 2;
      const share = (2 * Math.PI) / count;
      const one = roundedBlock({
        length: share * middle - gap,
        width: outer - inner,
        height,
        bevel,
        smooth,
        // Straight pieces no more than ~8° of the circle each
        mid: Math.max(1, Math.ceil(share / 0.14)),
        foot,
      });
      // Bent round the ring: along it, an angle; across it, out from the middle
      const vertices = one.position.length / 3;
      const bent = new Float32Array(vertices * 3);
      const bentNormal = new Float32Array(vertices * 3);
      for (let i = 0; i < vertices; i++) {
        const [x, y, z] = one.position.slice(i * 3, i * 3 + 3);
        const [nx, ny, nz] = one.normal.slice(i * 3, i * 3 + 3);
        const angle = x / middle;
        const radius = middle + z;
        const sin = Math.sin(angle);
        const cos = Math.cos(angle);
        bent.set([radius * sin, base + y, radius * cos], i * 3);
        bentNormal.set([nx * cos + nz * sin, ny, -nx * sin + nz * cos], i * 3);
      }
      for (let block = 0; block < count; block++) {
        const angle = share * (block + turn);
        const sin = Math.sin(angle);
        const cos = Math.cos(angle);
        const position = new Float32Array(vertices * 3);
        const normal = new Float32Array(vertices * 3);
        for (let i = 0; i < vertices; i++) {
          const x = bent[i * 3];
          const z = bent[i * 3 + 2];
          position[i * 3] = x * cos + z * sin;
          position[i * 3 + 1] = bent[i * 3 + 1];
          position[i * 3 + 2] = -x * sin + z * cos;
          const nx = bentNormal[i * 3];
          const nz = bentNormal[i * 3 + 2];
          normal[i * 3] = nx * cos + nz * sin;
          normal[i * 3 + 1] = bentNormal[i * 3 + 1];
          normal[i * 3 + 2] = -nx * sin + nz * cos;
        }
        parts.push({ position, normal, shade: one.shade, index: one.index, info: info(block) });
      }
    },

    /**
     * A cross-section swept round the middle in `segments` steps: `profile` its points from the
     * inside out (or up), each [radius, height, normal out, normal up, shade] — a round stone, a strip
     * of light, the bed under the blocks. `info` its four numbers
     */
    sweep({ profile, segments, info }) {
      const columns = segments + 1;
      const vertices = profile.length * columns;
      const position = new Float32Array(vertices * 3);
      const normal = new Float32Array(vertices * 3);
      const shade = new Float32Array(vertices);
      profile.forEach(([radius, height, out, up, light], row) => {
        for (let column = 0; column < columns; column++) {
          const angle = (column / segments) * 2 * Math.PI;
          const sin = Math.sin(angle);
          const cos = Math.cos(angle);
          const i = row * columns + column;
          position.set([radius * sin, height, radius * cos], i * 3);
          normal.set([out * sin, up, out * cos], i * 3);
          shade[i] = light;
        }
      });
      // Each band between two of the profile's points, facing the way its normals do (out of the
      // section, its points going inside out or up)
      const index = [];
      for (let row = 0; row < profile.length - 1; row++) {
        for (let column = 0; column < segments; column++) {
          const a = row * columns + column;
          const b = a + 1;
          const c = a + columns + 1;
          const d = a + columns;
          index.push(a, d, c, a, c, b);
        }
      }
      parts.push({ position, normal, shade, index, info });
    },

    /** Everything laid, as one geometry: position, normal, `shade` and `info` (vec4) */
    build() {
      const vertices = parts.reduce((sum, part) => sum + part.position.length / 3, 0);
      const indices = parts.reduce((sum, part) => sum + part.index.length, 0);
      const position = new Float32Array(vertices * 3);
      const normal = new Float32Array(vertices * 3);
      const shade = new Float32Array(vertices);
      const info = new Float32Array(vertices * 4);
      const index = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
      let vertex = 0;
      let first = 0;
      for (const part of parts) {
        const count = part.position.length / 3;
        position.set(part.position, vertex * 3);
        normal.set(part.normal, vertex * 3);
        shade.set(part.shade, vertex);
        for (let i = 0; i < count; i++) info.set(part.info, (vertex + i) * 4);
        for (let i = 0; i < part.index.length; i++) index[first + i] = part.index[i] + vertex;
        vertex += count;
        first += part.index.length;
      }
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new BufferAttribute(position, 3));
      geometry.setAttribute("normal", new BufferAttribute(normal, 3));
      geometry.setAttribute("shade", new BufferAttribute(shade, 1));
      geometry.setAttribute("info", new BufferAttribute(info, 4));
      geometry.setIndex(new BufferAttribute(index, 1));
      geometry.computeBoundingBox();
      return geometry;
    },
  };
}

/**
 * A rounded-edged cross-section for sweep(): from `inner` to `outer`, standing from `base` to `top`,
 * its two top edges rounded by `bevel` (a middle stone: inner 0, nothing inside), `shade` on its top
 * and `foot` at the foot of its sides
 */
export function roundedSection({ inner, outer, base, top, bevel, smooth = 3, shade = 1, foot = 0.35 }) {
  const points = [];
  const round = (centre, from, sign) => {
    for (let i = 0; i <= smooth * 2; i++) {
      const angle = from + (sign * (QUARTER * i)) / (smooth * 2);
      points.push([
        centre + bevel * Math.sin(angle),
        top - bevel + bevel * Math.cos(angle),
        Math.sin(angle),
        Math.cos(angle),
        shade,
      ]);
    }
  };
  if (inner > 0) {
    // Up its inner side (the round starts where that ends)
    points.push([inner, base, -1, 0, foot]);
    round(inner + bevel, -QUARTER, 1);
  } else points.push([0, top, 0, 1, shade]);
  round(outer - bevel, 0, 1);
  points.push([outer, base, 1, 0, foot]);
  return points;
}

/** A steady pseudo-random 0–1 for a whole number, so the same stones come out every time */
export function random(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** The grain's size, texels across (a power of two: it's mipmapped) */
const GRAIN_SIZE = 128;

let grain = null;

/**
 * The stone's grain (made once a visit, then shared): a tiling noise, `GRAIN_SIZE` square — red,
 * cloudy patches (a few octaves of value noise, the coarsest 4 cells across); green, a fine speck.
 * Repeating, mipmapped, linear data (not a colour)
 */
export function stoneGrain() {
  if (grain) return grain;
  const size = GRAIN_SIZE;
  const lattice = (cells, salt) => {
    const values = new Float32Array(cells * cells);
    for (let i = 0; i < values.length; i++) values[i] = random(i * 7.31 + salt * 101.7 + cells);
    return (x, y) => {
      const fx = (x / size) * cells;
      const fy = (y / size) * cells;
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      const tx = fx - x0;
      const ty = fy - y0;
      const sx = tx * tx * (3 - 2 * tx);
      const sy = ty * ty * (3 - 2 * ty);
      const at = (cx, cy) => values[(((cy % cells) + cells) % cells) * cells + (((cx % cells) + cells) % cells)];
      const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx;
      const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx;
      return top + (bottom - top) * sy;
    };
  };
  const cloud = [lattice(4, 1), lattice(8, 2), lattice(16, 3), lattice(32, 4)];
  const speck = [lattice(32, 5), lattice(64, 6)];
  const data = new Uint8Array(size * size * 2);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const c = cloud[0](x, y) * 0.5 + cloud[1](x, y) * 0.27 + cloud[2](x, y) * 0.15 + cloud[3](x, y) * 0.08;
      const s = speck[0](x, y) * 0.55 + speck[1](x, y) * 0.45;
      const i = (y * size + x) * 2;
      // Spread out round the middle: the sum of octaves bunches there
      data[i] = Math.round(255 * Math.min(1, Math.max(0, (c - 0.5) * 1.9 + 0.5)));
      data[i + 1] = Math.round(255 * Math.min(1, Math.max(0, (s - 0.5) * 2.2 + 0.5)));
    }
  }
  grain = new DataTexture(data, size, size, RGFormat, UnsignedByteType);
  grain.wrapS = grain.wrapT = RepeatWrapping;
  grain.generateMipmaps = true;
  grain.needsUpdate = true;
  return grain;
}

/**
 * The stone's look, for a fragment shader: its colour where a fragment is (stoneAlbedo — `seed` its
 * block's, `place` where it is in the stone's own units, `facing` its normal there, `grain` the
 * stoneGrain), and lit (stoneLight — `normal`, toward the `light` and the `eye`, world): wrapped
 * diffuse light, a sky above, and a soft sheen the rounded edges catch
 */
export const glslStone = /* glsl */ `
  vec3 stoneAlbedo(sampler2D grain, vec3 stone, vec3 place, vec3 facing, float seed) {
    // Read across a top from above, a side from the side — each block from its own part of the grain
    vec2 across = abs(facing.y) > 0.6 ? place.xz : vec2(dot(place.xz, normalize(vec2(-facing.z, facing.x) + 1e-5)), place.y);
    vec2 uv = across * 2.6 + seed * vec2(7.31, 3.17);
    float cloud = texture2D(grain, uv).r;
    float speck = texture2D(grain, uv * 3.3 + 0.37).g;
    float mottle = mix(0.55, 1.25, cloud) * mix(0.86, 1.1, speck);
    return stone * mottle * mix(0.8, 1.15, seed);
  }

  vec3 stoneLight(vec3 albedo, vec3 normal, vec3 light, vec3 eye, float shade, vec4 look) {
    // look: wrap, sky, sheen, gloss
    float wrapped = max(0.0, (dot(normal, light) + look.x) / (1.0 + look.x));
    float sky = look.y * (0.55 + 0.45 * normal.y);
    float sheen = look.z * pow(max(dot(normal, normalize(light + eye)), 0.0), look.w);
    return (albedo * (sky + wrapped) + sheen) * shade;
  }
`;
