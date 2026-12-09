import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  DynamicDrawUsage,
  Euler,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  MathUtils,
  Matrix4,
  MeshDepthMaterial,
  Quaternion,
  RGBAFormat,
  ShaderMaterial,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  Vector4,
} from "three";
import { createPlexus } from "@/lib/webgl/brick-world/plexus";
import { glslFalloff } from "@/lib/webgl/glsl";
import { seededRandom } from "@/lib/webgl/noise";

/*
 * Every brick of the Home hero — the gate's and the sphere's — is one of the IGLOO clone's own ice
 * bricks: its nine course-1 wall bricks (igloo.drc), in the igloo's colour (igloo_color, its baked light) and its "exploded" light
 * (igloo_exploded, what a brick pushed out of the wall shows), drawn with the igloo's shader
 * (Igloo.js): seams that glow its blue, a wave of light running across them, its fake sun through
 * the ice and the ground's bounce. At rest the gate moves as the igloo does — its bricks breathe
 * out and back, and the pointer pushes the ones near it out, turning them, its numbers and its
 * easing — and a pushed brick glows blue at its seams, never white. One instanced mesh per brick
 * shape, each brick bent (aBend) as the arch's are.
 *
 * The gate and the sphere are built of the same bricks, as many of them, each the same size all the
 * way (the user, 2026-12-09): the gate is the sphere taken apart. Its piers are two bricks deep, a
 * course of two long bricks and a course of two ends with a long brick between them by turns; its
 * arch rings of bricks bent round it, as the igloo's entrance is (GATE, gateLayout). The sphere is
 * chapter 02's (assets/home/02-why/sphere_story.py): igloo masonry on a ball, tilted, plain white
 * bricks (design) on its left, faded blue ones (development) on its right, interlocking down the
 * middle. The gate breathes out and comes apart from the keystone down, every brick of its left
 * half gliding to its own place in the design half of the sphere and its right in the development
 * half (the arch's bricks straightening on the way); the two halves hang apart — the gap between
 * design and development — then glide together, their teeth interlocking, and lock into one sphere
 * (STORY). Once whole it turns on its own, and can be dragged round. On landing they come in as
 * the igloo does in the clone's intro (MATERIALIZE, run by intro.js), its outline drawn first along
 * their edges (gateEdges).
 */

/** The bricks (bake: the session's bake-hero-bricks.cjs, from the clone's igloo.drc) and the igloo's two atlases */
const BRICKS_URL = "/models/home/hero/igloo-bricks.bin";
const ATLAS_URL = "/images/home/hero/igloo-bricks.webp";
const EXPLODED_URL = "/images/home/hero/igloo-bricks-exploded.webp";

/**
 * The sphere: its radius here, and the script's (radius 10) bricks, seam and tilt (degrees). A
 * brick's depth is half its length less a seam — two side by side are as long as one, so the gate's
 * piers bond with bricks laid through them.
 */
const SPHERE = { radius: 1.25, scriptRadius: 10, brick: [3, 1.55, 1.28], seam: 0.22, tilt: [18, -24] };

/** One brick of both, here: its length, height and depth with the seam each way (the gate's courses), and the seam */
const BRICK = (() => {
  const k = SPHERE.radius / SPHERE.scriptRadius;
  const [length, height, depth] = SPHERE.brick;
  return { length: length * k, height: height * k, depth: depth * k, seam: SPHERE.seam * k };
})();

/**
 * The gate, in the sphere's bricks and exactly as many as it has (214): the piers' courses, the
 * opening's half-width (to the piers' inner faces and the arch's inner ring), the arch's rings —
 * four bricks high, as wide as a pier — and how many bricks deep it is (the piers two, a brick's
 * length), and how much a pier's brick is knocked out of true
 */
const GATE = { courses: 11, opening: 0.87, rings: 4, archLayers: 3, jitter: 0.04 };

/**
 * The scroll story (0–1 across the pinned hero; the Why Zerror statements, src/data/heroStory.js,
 * read over it). The gate breathes out over `exhale` — its bricks pushed out and lit, as the
 * pointer pushes them, in a wave down from the keystone — and comes apart: its bricks leave over
 * `lift`, the keystone first and the piers' feet last, each gliding to its place in its half over
 * `liftFor`. From `apart` the two halves hang apart — the gap between design and development — then
 * glide together over `close`, their teeth interlocking, lock, and are one sphere from `one`.
 */
export const STORY = {
  exhale: [0.025, 0.075],
  lift: [0.06, 0.27],
  liftFor: 0.13,
  apart: 0.4,
  close: [0.56, 0.8],
  one: 0.82,
};

/** Where the story plays: the sphere's centre — in front of the gate, halfway up it, clear of the land */
export const STAGE = { center: new Vector3(0, 1.9, 2.2) };

/**
 * The way there. A gate brick breathes out `exhale` (a displacement, as the pointer's push) and
 * leaves along a curve — `out` units on the way it was breathing, then in to its place along the
 * place's own outward line from `dock` units out — turning up to `flip` half turns more on the way
 * (none by the time it lands). A brick in the gate's back `layer`s leaves after the ones in front
 * of it.
 */
const FLIGHT = { exhale: 0.25, out: 0.9, dock: 0.9, flip: 0.5, layer: 0.03 };

/**
 * The two halves, apart: each `gap` from the middle (narrow screens bring them in — brick-world's
 * spread; the user, 2026-12-09: wider apart than the 0.62 they were) and turned `turn` radians to
 * show its hollow, drifting `bob` up and down. As they lock, a flash of blue runs down the seam — the
 * bricks within `seam` of it, top to bottom over `run` s, each lit for `flash` s — and the sphere
 * gives a little (`thud` of its size, settling over `settle` s).
 */
export const HALVES = {
  gap: 1.05,
  turn: 0.32,
  bob: 0.05,
  seam: 0.2,
  run: 0.5,
  flash: 0.55,
  thud: 0.035,
  settle: 1.2,
};

/**
 * At rest, the igloo's motion (Igloo.js, its numbers). Each brick breathes out from the gate's
 * `heart` (behind it, so they come towards the viewer as well as apart) — `idle` on two slow waves
 * running at `breath` of the igloo's pace, more for some bricks than others; a quarter of the
 * igloo's 0.4 at half its pace, as the igloo's own breath kept the gate too restless (the user,
 * 2026-12-07) — and the pointer, eased after (`mouse`, a frame), pushes the
 * bricks within `reach` of it out by up to `push` (+ `wobble`), turning them as they go: a
 * displacement of 1 moves a brick `out` units. Only above `mask` (the bottom course stands on the
 * ground). Every displacement eases in two stages, `follow` a frame; the ground's bounce `bounce`.
 * The igloo's distances are scaled to these bricks (`scale`: 0.75 long to its 1.13).
 */
const REST = {
  heart: new Vector3(0, 1.5, -2.2),
  idle: 0.1,
  breath: 0.5,
  push: 0.5,
  wobble: 0.3,
  scale: 0.66,
  reach: [1, 3],
  out: 1.5,
  mask: [0.25, 0.75],
  mouse: 0.05,
  follow: 0.06,
  bounce: 0.05,
};

/**
 * The IGLOO clone's intro on the bricks (Igloo.js, its numbers — the gate stands as tall as its
 * igloo, so they fit as they are): the bricks come in from the top down behind a front sweeping
 * from `from` to `to` (world height), lit its blue for `margin` behind it and brighter still in its
 * triangles (`triangles`: their tiling on the atlas, and how hard they light up); the shader's
 * `uIntroMaterialize` runs it (intro.js). The outline it draws first follows the bricks' edges
 * (brickEdges).
 */
const MATERIALIZE = { from: 3.95, to: -0.4, margin: 1.5, triangles: [5, 13] };

/**
 * The ideas' bricks (as the halves hang apart, each of a half's three ideas sits beside one of its
 * bricks — brick-world, HeroIdeas): one of a half's for each of its ideas, on the half's front
 * towards its own side as it hangs turned (its outward line facing the camera at least `facing`,
 * and out to the half's side at least `outward`), one at each of the `bands` — the height its
 * outward line points to — top down, in the order they come up, so the ideas read down their column.
 * Lit, a brick comes `out` of its half (a share of the radius) and glows — its seams lit as a pushed
 * brick's (`glow`) and its face brighter by `bright` — easing `follow` of the way a frame.
 */
export const MARK = {
  facing: 0.2,
  outward: 0.2,
  bands: [0.55, 0, -0.55],
  out: 0.16,
  glow: 0.9,
  bright: 0.45,
  follow: 0.12,
};

/** The sphere's hover (docs: 4% of the radius forward over 300 ms; the other half dims to 45%) */
const HOVER = { forward: 0.04, dim: 0.45, follow: 0.1 };

/**
 * The finished sphere's turn: one turn every `period` s on its own, easing to it (and to a stop
 * while a half is hovered) `ease` of the way a frame. Dragged, it turns with the pointer and tips
 * with it, catching up `catch` of the way a frame; let go, it coasts on at the speed it was turned
 * (up to `fling` radians a second) back into its own turn, and rights itself `right` of the way a
 * frame.
 */
const SPIN = { period: 25, ease: 0.03, catch: 0.35, fling: 9, right: 0.05 };

/**
 * The look (Igloo.js's numbers): the igloo's colour graded down for the night (`shade` — the atlas
 * is a light grey, about 0.31 in linear light; the igloo's LUT darkens it to the grey of its
 * bricks, against which its seams glow) and its blue; the deeper blue a pushed brick glows, so it
 * never reads as white; the story's two halves, each a colour of its own under the light (linear):
 * design's a plain white (the user, 2026-12-07: the glowing white was too bright) and
 * development's a faded blue (the user, 2026-12-09: white and faded blue only, no dark grey) — no
 * brick of either brighter than `ceiling`, under the bloom's
 * threshold (planet/post.js), so the white reads as white and never glows; and the sphere's studio,
 * a key light from the upper left and a rim from behind on the right (zerror_brick.py)
 */
const LOOK = {
  shade: 0.3,
  blue: [0.5, 0.7, 1.0],
  pushBlue: [0.03, 0.15, 0.6],
  white: [0.6, 0.61, 0.63],
  faded: [0.26, 0.36, 0.66],
  ceiling: 0.92,
  key: new Vector3(-0.55, 0.55, 0.62).normalize(),
  rim: new Vector3(0.6, 0.35, -0.72).normalize(),
};

const smooth = (a, b, x) => MathUtils.smoothstep(x, a, b);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerpFPS = (from, to, amount, frames) => from + (to - from) * (1 - Math.pow(1 - amount, frames));

const _v = new Vector3();
const _v2 = new Vector3();
const _q = new Quaternion();
const _m = new Matrix4();
const _e = new Euler();
const _xAxis = new Vector3(1, 0, 0);
const _yAxis = new Vector3(0, 1, 0);
const _zAxis = new Vector3(0, 0, 1);

/**
 * The gate's bricks, from the ground up: pose, half-size, how far it's bent (1 / the radius it bends
 * round: the arch's), which layer it's in (0 the front), which way it's towards in the gate's depth
 * (1 its face, 0 the middle, −1 its back) and whether it shows on the gate's face.
 * A brick's own x runs along it, y up it and z out of its outer face.
 */
function gateLayout(random) {
  const { length: L, height: H, depth: D, seam: g } = BRICK;
  const { opening: RI, courses, rings, archLayers, jitter } = GATE;
  const width = 2 * L - g;
  const layerZ = (layer) => (D + g) * (0.5 - layer);
  const stretcher = new Vector3(L - g, H - g, D).multiplyScalar(0.5);
  const bricks = [];
  const add = (x, y, layer, turn, face) => {
    _e.set((random() - 0.5) * jitter, (random() - 0.5) * jitter, (random() - 0.5) * jitter);
    bricks.push({
      position: new Vector3(x, y, layerZ(layer) + (random() - 0.5) * 0.015),
      quaternion: new Quaternion().setFromAxisAngle(_yAxis, turn).multiply(_q.setFromEuler(_e)),
      half: stretcher.clone(),
      bend: 0,
      layer,
      toward: 1 - 2 * layer,
      face,
    });
  };

  // The piers, two bricks deep: two long bricks side by side, front and back, then a brick laid
  // through the pier at each end (its end on the face, its outer face to the side) with a long
  // brick between them, front and back — by turns
  for (const side of [-1, 1]) {
    const inner = side < 0 ? -RI - width : RI;
    for (let k = 0; k < courses; k++) {
      const y = k * H + H / 2;
      if (k % 2 === 0) {
        for (const x of [inner + (L - g) / 2, inner + L + (L - g) / 2]) {
          add(x, y, 0, 0, true);
          add(x, y, 1, Math.PI, false);
        }
      } else {
        add(inner + D / 2, y, 0.5, -Math.PI / 2, true);
        add(inner + width - D / 2, y, 0.5, Math.PI / 2, true);
        add(inner + width / 2, y, 0, 0, true);
        add(inner + width / 2, y, 1, Math.PI, false);
      }
    }
  }

  // The arch: rings of bricks bent round it, as the igloo's entrance is — each its length along
  // the ring, its height out from the ring's centre, its ends square to it — the layer behind the
  // others facing back
  const spring = courses * H;
  for (let ring = 0; ring < rings; ring++) {
    const r = RI + ring * H + (H - g) / 2;
    const n = Math.round((Math.PI * r) / L);
    for (let layer = 0; layer < archLayers; layer++) {
      const back = layer === archLayers - 1 ? -1 : 1;
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * (i + 0.5)) / n;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        _m.makeBasis(_v.set(back * sa, -back * ca, 0), _v2.set(ca, sa, 0), new Vector3(0, 0, back));
        bricks.push({
          position: new Vector3(r * ca, spring + r * sa, layerZ(layer)),
          quaternion: new Quaternion().setFromRotationMatrix(_m),
          half: new Vector3(((Math.PI * r) / n - g) / 2, (H - g) / 2, D / 2),
          bend: 1 / r,
          layer,
          toward: 1 - (2 * layer) / (archLayers - 1),
          face: layer === 0,
        });
      }
    }
  }
  return bricks;
}

/**
 * A point of a brick (in its half-size units) bent round a circle `bend` (1 / its radius) below
 * it, as the arch's are — its length along the circle, its height out from it; with its normal
 * (`normal`, in the brick's own frame, unscaled) turned with it. The shader's bendBrick, for the
 * outline.
 */
function bendPoint(point, half, bend) {
  if (Math.abs(bend) < 1e-4) return point;
  const theta = point.x * half.x * bend;
  const rho = 1 / bend + point.y * half.y;
  return point.set((rho * Math.sin(theta)) / half.x, (rho * Math.cos(theta) - 1 / bend) / half.y, point.z);
}

/** The shader's side of bendPoint: a brick's point and its normal, bent (scale: its half-size) */
const glslBend = /* glsl */ `
  attribute float aBend;
  vec3 bendBrick(vec3 p, vec3 scale, inout vec3 n) {
    if (abs(aBend) < 1e-4) return p;
    float theta = p.x * scale.x * aBend;
    float rho = 1.0 / aBend + p.y * scale.y;
    float c = cos(theta);
    float s = sin(theta);
    // The normal, unscaled, turns as the brick does there; scaled back after
    vec3 m = n / scale;
    m = vec3(m.x * c + m.y * s, -m.x * s + m.y * c, m.z);
    n = m * scale;
    return vec3(rho * s / scale.x, (rho * c - 1.0 / aBend) / scale.y, p.z);
  }
`;

/**
 * Which place on the sphere each of the gate's bricks goes to: its left half's to the design half,
 * its right's to the development half (by how far left they are, so each half gets as many as it
 * has places), each to the place most like its place in the gate — its height to the half's
 * height, its distance from the middle to the half's, the gate's face to the half's front and its
 * back to the half's back — so the gate comes apart into the halves without bricks crossing.
 */
function assignSlots(gate, slots, random) {
  const design = slots.filter((slot) => slot.design);
  const development = slots.filter((slot) => !slot.design);
  const byX = gate.map((brick, i) => ({ brick, i, x: brick.position.x + (random() - 0.5) * 1e-3 }));
  byX.sort((a, b) => a.x - b.x);
  const top = Math.max(...gate.map((brick) => brick.position.y));
  const wide = Math.max(...gate.map((brick) => Math.abs(brick.position.x)));
  const result = new Array(gate.length);
  for (const [pool, picks, side] of [
    [design, byX.slice(0, design.length), -1],
    [development, byX.slice(design.length), 1],
  ]) {
    // Where each brick would be on its half: the gate's half (a rectangle) onto a half ball
    const wants = picks.map(({ brick }) => {
      const v = MathUtils.clamp((brick.position.y / top) * 2 - 1, -1, 1);
      const u = MathUtils.clamp((side * brick.position.x) / wide, 0, 1) * Math.sqrt(1 - v * v) * 0.98;
      const w = Math.sqrt(Math.max(0, 1 - u * u - v * v)) * brick.toward;
      return new Vector3(side * u, v, w).normalize();
    });
    // Greedy, then pairs swapped while that brings them nearer
    const order = pool.map((_, k) => k);
    const free = new Set(pool);
    const cost = (k, slot) => 1 - wants[k].dot(slot.normal);
    picks.forEach((_, k) => {
      let best = null;
      let bestCost = Infinity;
      for (const slot of free) {
        const c = cost(k, slot);
        if (c < bestCost) {
          bestCost = c;
          best = slot;
        }
      }
      free.delete(best);
      order[k] = best;
    });
    for (let pass = 0, swapped = true; pass < 8 && swapped; pass++) {
      swapped = false;
      for (let a = 0; a < order.length; a++) {
        for (let b = a + 1; b < order.length; b++) {
          const before = cost(a, order[a]) + cost(b, order[b]);
          const after = cost(a, order[b]) + cost(b, order[a]);
          if (after < before - 1e-6) {
            [order[a], order[b]] = [order[b], order[a]];
            swapped = true;
          }
        }
      }
    }
    picks.forEach(({ i }, k) => (result[i] = order[k]));
  }
  return result;
}

/** The sphere's slots, in its own frame: igloo masonry on a ball, tilted, design on the left */
function sphereLayout() {
  const R = SPHERE.scriptRadius;
  const [bw, bh, bd] = SPHERE.brick;
  const gap = SPHERE.seam;
  const k = SPHERE.radius / R;
  const tilt = new Matrix4().makeRotationFromEuler(
    new Euler(MathUtils.degToRad(SPHERE.tilt[0]), MathUtils.degToRad(SPHERE.tilt[1]), 0, "ZYX"),
  );
  const tiltQ = new Quaternion().setFromRotationMatrix(tilt);
  const rows = Math.floor((Math.PI * R) / (bh + gap));
  const slots = [];
  for (let i = 0; i <= rows; i++) {
    const phi = -Math.PI / 2 + ((i + 0.5) * Math.PI) / (rows + 1);
    const circ = 2 * Math.PI * R * Math.cos(phi);
    const n = Math.max(1, Math.floor(circ / (bw + gap)));
    const offset = i % 2 ? 0.5 : 0;
    for (let j = 0; j < n; j++) {
      const th = (2 * Math.PI * (j + offset)) / n;
      const out = new Vector3(Math.cos(phi) * Math.sin(th), Math.sin(phi), Math.cos(phi) * Math.cos(th));
      const east = new Vector3(Math.cos(th), 0, -Math.sin(th));
      const north = new Vector3().crossVectors(out, east);
      _m.makeBasis(east, north, out);
      const quaternion = new Quaternion().setFromRotationMatrix(_m).premultiply(tiltQ);
      const position = out
        .clone()
        .multiplyScalar(R - bd / 2)
        .applyQuaternion(tiltQ);
      const design = position.x < -1.2 ? true : position.x > 1.2 ? false : i % 2 === 1;
      const half = new Vector3(
        (bw / 2) * Math.min(1, circ / (n * (bw + gap))) - gap / 2,
        bh / 2 - gap / 2,
        bd / 2,
      ).multiplyScalar(k);
      slots.push({
        position: position.multiplyScalar(k),
        normal: out.clone().applyQuaternion(tiltQ),
        quaternion,
        half,
        design,
        latitude: phi / (Math.PI / 2),
      });
    }
  }
  return slots;
}

/**
 * The slots whose bricks the ideas sit beside (MARK): a Map of slot → the idea's index in `points`
 * ([{ half: "design" | "development" }])
 */
function markSlots(slots, points) {
  const marked = new Map();
  for (const [name, side] of [
    ["design", -1],
    ["development", 1],
  ]) {
    const turn = new Quaternion().setFromAxisAngle(_yAxis, side * HALVES.turn);
    const candidates = slots
      .filter((slot) => slot.design === (name === "design"))
      .map((slot) => ({ slot, normal: slot.normal.clone().applyQuaternion(turn) }))
      .filter(({ normal }) => normal.z > MARK.facing && side * normal.x > MARK.outward);
    const own = points.map((point, index) => ({ point, index })).filter(({ point }) => point.half === name);
    own.forEach(({ index }, k) => {
      const band = MARK.bands[k % MARK.bands.length];
      let best = null;
      let bestScore = Infinity;
      for (const candidate of candidates) {
        if (marked.has(candidate.slot)) continue;
        // As near its band as it can be, facing the camera as much as it can
        const score = Math.abs(candidate.normal.y - band) - 0.25 * candidate.normal.z;
        if (score < bestScore) {
          bestScore = score;
          best = candidate;
        }
      }
      if (best) marked.set(best.slot, index);
    });
  }
  return marked;
}

/**
 * The igloo's bricks: igloo-bricks.bin → a geometry per brick, in unit half-extents (x along it,
 * y up, z out of its outer face) with uvs into the atlases, normals and the igloo's emission
 */
function decodeBricks(buffer) {
  const headerLength = new DataView(buffer).getUint32(0, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, headerLength)));
  const vertices = header.bricks.reduce((sum, brick) => sum + brick.vertices, 0);
  const indices = header.bricks.reduce((sum, brick) => sum + brick.indices, 0);
  let offset = 4 + headerLength;
  const positions = new Int16Array(buffer, offset, vertices * 3);
  offset += positions.byteLength;
  const uvs = new Uint16Array(buffer, offset, vertices * 2);
  offset += uvs.byteLength;
  const index = new Uint16Array(buffer, offset, indices);
  offset += index.byteLength;
  offset += (4 - (offset % 4)) % 4;
  const emission = new Uint8Array(buffer, offset, vertices);
  offset += emission.byteLength;
  const normals = new Int8Array(buffer, offset, vertices * 3);

  let vertex = 0;
  let first = 0;
  return header.bricks.map(({ vertices: count, indices: indexCount }) => {
    const geometry = new BufferGeometry();
    const slice = (array, size, scale) =>
      new BufferAttribute(
        Float32Array.from(array.subarray(vertex * size, (vertex + count) * size), (v) => v * scale),
        size,
      );
    geometry.setAttribute("position", slice(positions, 3, header.scale / 32767));
    geometry.setAttribute("uv", slice(uvs, 2, 1 / 65535));
    geometry.setAttribute("normal", slice(normals, 3, 1 / 127));
    geometry.setAttribute("emission", slice(emission, 1, header.emission / 255));
    geometry.setIndex(new BufferAttribute(index.slice(first, first + indexCount), 1));
    vertex += count;
    first += indexCount;
    return geometry;
  });
}

/**
 * A brick's edges, as a box's: wherever its surface turns from facing one side (±x, ±y, ±z) to
 * another — one line along each of its twelve edges, following its sculpted ice, through the middle
 * of its rounded corners (an angle threshold finds those corners too smooth, or the ice too rough).
 * The pairs of a LineSegments, in its unit half-extents.
 */
function brickEdges(geometry) {
  const position = geometry.attributes.position;
  const index = geometry.index;
  const key = (i) => `${position.getX(i)},${position.getY(i)},${position.getZ(i)}`;
  const a = new Vector3();
  const b = new Vector3();
  const c = new Vector3();
  const edges = new Map();
  for (let t = 0; t < index.count; t += 3) {
    const corners = [index.getX(t), index.getX(t + 1), index.getX(t + 2)];
    a.fromBufferAttribute(position, corners[0]);
    b.fromBufferAttribute(position, corners[1]);
    c.fromBufferAttribute(position, corners[2]);
    const n = c.sub(b).cross(a.sub(b));
    if (n.lengthSq() < 1e-12) continue;
    const [x, y, z] = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
    const side = x >= y && x >= z ? (n.x > 0 ? 0 : 1) : y >= z ? (n.y > 0 ? 2 : 3) : n.z > 0 ? 4 : 5;
    for (let k = 0; k < 3; k++) {
      const from = corners[k];
      const to = corners[(k + 1) % 3];
      const [first, second] = [key(from), key(to)].sort();
      const id = `${first}|${second}`;
      const edge = edges.get(id);
      if (edge) edge.turns ||= edge.side !== side;
      else edges.set(id, { from, to, side, turns: false });
    }
  }
  const lines = [];
  for (const { from, to, turns } of edges.values()) {
    if (!turns) continue;
    lines.push(position.getX(from), position.getY(from), position.getZ(from));
    lines.push(position.getX(to), position.getY(to), position.getZ(to));
  }
  return new BufferAttribute(new Float32Array(lines), 3);
}

/** Should the igloo's bricks not load: plain boxes in a plain grey, seams a little lit */
function fallbackBricks() {
  const geometry = new BoxGeometry(2, 2, 2);
  geometry.setAttribute(
    "emission",
    new BufferAttribute(new Float32Array(geometry.attributes.position.count).fill(0.8), 1),
  );
  const grey = () => {
    const texture = new DataTexture(new Uint8Array([120, 124, 132, 255]), 1, 1, RGBAFormat);
    texture.colorSpace = SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  };
  return { geometries: [geometry], textures: [grey(), grey()] };
}

async function loadBricks(anisotropy) {
  try {
    const loader = new TextureLoader();
    const [buffer, ...textures] = await Promise.all([
      fetch(BRICKS_URL).then((response) => {
        if (!response.ok) throw new Error(`${BRICKS_URL}: ${response.status}`);
        return response.arrayBuffer();
      }),
      loader.loadAsync(ATLAS_URL),
      loader.loadAsync(EXPLODED_URL),
    ]);
    for (const texture of textures) {
      texture.colorSpace = SRGBColorSpace;
      // The atlases read top row first, as the igloo's KTX2 did
      texture.flipY = false;
      texture.anisotropy = anisotropy;
    }
    return { geometries: decodeBricks(buffer), textures };
  } catch (error) {
    console.warn("The hero's bricks could not load:", error);
    return fallbackBricks();
  }
}

const toGlsl = (x) => x.toFixed(2);

/** The intro's front (MATERIALIZE): 1 where it hasn't reached yet — nothing drawn there — easing to 0 behind it */
const glslMaterialize = /* glsl */ `
  ${glslFalloff}
  float introCover(float height) {
    return 1.0 - falloffsmooth(height, ${toGlsl(MATERIALIZE.from)}, ${toGlsl(MATERIALIZE.to)}, ${toGlsl(MATERIALIZE.margin)}, uIntroMaterialize);
  }
`;

/**
 * The igloo's shader (Igloo.js), for instanced bricks: its colour, turning to its exploded light
 * as a brick is pushed out (aLook.y), the blue its seams glow then and the wave of light running
 * across them at rest, its fake sun through the ice and the ground's bounce (aLook.w) — the
 * planet's, faded with it (uWorld) — and the crystals' blue light on the bricks near them. Then the
 * story's own: in the sphere's studio (uStudio) its key and rim light shape each brick; the two
 * halves take their colours (aLook.x: design's white one way, development's faded blue the other);
 * the sphere's hover dims the other half (aLook.z). And the igloo's intro (MATERIALIZE): nothing
 * ahead of its front, its blue behind it — added last, over everything, and left bright enough to
 * glow in the hero's bloom (the igloo's clamps at white; its bloom picks up far dimmer light).
 */
function createMaterial(uniforms) {
  return new ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute float emission;
      attribute vec4 aLook; // x: the story's half (1 design's white, −1 development's faded blue), y: pushed out, z: brightness, w: the ground's bounce

      varying vec2 vUv;
      varying vec3 vPos;
      varying vec3 vNormal;
      varying float vEmission;
      varying vec4 vLook;

      ${glslBend}

      void main() {
        vUv = uv;
        vEmission = emission;
        vLook = aLook;
        // The instance's scale is its half-size; an arch's brick bends round the arch
        vec3 scale = max(vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)), vec3(1e-4));
        vec3 bentNormal = normal;
        vec3 bent = bendBrick(position, scale, bentNormal);
        vec4 world = modelMatrix * instanceMatrix * vec4(bent, 1.0);
        vPos = world.xyz;
        // The normal through the brick's turn, its stretch undone
        vec3 n = mat3(modelMatrix) * mat3(instanceMatrix) * (bentNormal / (scale * scale));
        vNormal = dot(n, n) > 0.0 ? normalize(n) : vec3(0.0, 0.0, 1.0);
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tMap;
      uniform sampler2D tMapExploded;
      uniform float uTime;
      uniform float uWorld;
      uniform float uStudio;
      uniform float uShade;
      uniform vec3 uBlue;
      uniform vec3 uPushBlue;
      uniform vec3 uWhite;
      uniform vec3 uFaded;
      uniform float uCeiling;
      uniform vec3 uKey;
      uniform vec3 uRim;
      uniform vec4 uCrystals[3];
      uniform vec3 uCrystalColor;
      uniform float uIntroMaterialize;
      uniform sampler2D tTriangles;

      varying vec2 vUv;
      varying vec3 vPos;
      varying vec3 vNormal;
      varying float vEmission;
      varying vec4 vLook;

      ${glslMaterialize}

      void main() {
        // The intro: nothing ahead of its front; behind it the igloo's blue, brighter in its triangles
        float introEmissive = 0.0;
        if (uIntroMaterialize < 1.0) {
          introEmissive = introCover(vPos.y);
          if (introEmissive > 0.9999) discard;
          float triangles = texture2D(tTriangles, vUv * ${toGlsl(MATERIALIZE.triangles[0])}).r;
          introEmissive += clamp(introEmissive * triangles * ${toGlsl(MATERIALIZE.triangles[1])}, 0.0, 1.0);
        }

        float pushed = clamp(vLook.y, 0.0, 1.0);

        // The igloo's colour, turning to its exploded light as the brick leaves the wall, and its
        // fake sun through the ice (a sideways gradient, kept dark near the ground) — graded down
        // for the night as the igloo's LUT grades it for its day
        vec3 map = texture2D(tMap, vUv).rgb;
        vec3 color = map;
        vec3 exploded = texture2D(tMapExploded, vUv).rgb + 0.05;
        color = mix(color, exploded, clamp(5.0 * pushed, 0.0, 1.0));
        color += (vPos.x * 0.1 + 0.4) * 0.3 * clamp(vPos.y + 0.5, 0.0, 1.0) * 0.5 * uWorld;
        color *= uShade;

        // Pushed out, it glows blue at its edges and seams — a deeper blue than the igloo's, held
        // off its face, so it never reads as white — and its face cools a little
        color += pow(vEmission, 6.0) * pushed * uPushBlue;
        color *= mix(vec3(1.0), vec3(0.72, 0.84, 1.2), pushed);

        // At rest, a wave of light runs across the seams
        vec3 seams = pow(vEmission, 8.0) * uBlue * 0.5;
        color += seams * (sin(vPos.x - uTime + 3.2) * 0.5 + 0.5);

        color = clamp(color, vec3(0.0), vec3(1.0));

        // The ground's bounce under a pushed brick
        color += (1.0 - smoothstep(-1.5, 1.0, vPos.y)) * vLook.w * uPushBlue * 0.12 * uWorld;

        // The crystals' blue on the bricks near them
        for (int i = 0; i < 3; i++) {
          vec3 d = uCrystals[i].xyz - vPos;
          color += uCrystalColor * uCrystals[i].w / (1.0 + dot(d, d) * 6.0) * uWorld;
        }

        // The sphere's studio: its key from the upper left, its rim from behind
        float key = max(dot(vNormal, uKey), 0.0);
        float rim = pow(max(dot(vNormal, uRim), 0.0), 2.0);
        float light = mix(1.0, 0.4 + 0.9 * key + 0.55 * rim, uStudio);
        color *= light;

        // The story's halves in their own colours under that light — design's a plain white,
        // development's a faded blue — each brick keeping its surface (the atlas, 0.31 on average),
        // its seams lit blue while it's pushed (leaving the gate, the white's hover, the seal), none
        // of it bright enough to glow; the sphere's hover dims the other half
        float design = max(vLook.x, 0.0);
        float development = max(-vLook.x, 0.0);
        vec3 story = (design > 0.0 ? uWhite : uFaded) * (dot(map, vec3(1.0 / 3.0)) / 0.31) * light;
        story += pow(vEmission, 6.0) * pushed * uPushBlue;
        story = min(story, vec3(uCeiling));
        color = mix(color, story, design + development);
        color *= vLook.z;

        color += introEmissive * uBlue;

        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
}

/** The bricks' shadows hold back with the intro too: nothing casts one ahead of its front */
function createDepthMaterial(uniforms) {
  const material = new MeshDepthMaterial();
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uIntroMaterialize = uniforms.uIntroMaterialize;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nvarying float vIntroHeight;\n${glslBend}`)
      .replace(
        "#include <begin_vertex>",
        /* glsl */ `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 brickScale = max(vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)), vec3(1e-4));
          vec3 brickNormal = vec3(0.0, 0.0, 1.0);
          transformed = bendBrick(transformed, brickScale, brickNormal);
        #endif`,
      )
      .replace(
        "#include <project_vertex>",
        /* glsl */ `#include <project_vertex>
        #ifdef USE_INSTANCING
          vIntroHeight = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).y;
        #else
          vIntroHeight = (modelMatrix * vec4(transformed, 1.0)).y;
        #endif`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nuniform float uIntroMaterialize;\nvarying float vIntroHeight;\n${glslMaterialize}`,
      )
      .replace(
        "#include <clipping_planes_fragment>",
        "#include <clipping_planes_fragment>\nif (uIntroMaterialize < 1.0 && introCover(vIntroHeight) > 0.9999) discard;",
      );
  };
  return material;
}

/**
 * The bricks, and their story. Their meshes go into `group` once the igloo's bricks have loaded
 * (`ready`), with the plexus over the gate's pushed bricks (plexus.js; `onPoint` hears each brick
 * that joins it). A brick of a half stands for each of its ideas, `points` ([{ half }], MARK).
 * `update(state)` places every brick for the story's `progress`, the time and the pointer, then
 * writes the instances — and says whether the plexus is showing, and where each point's brick is
 * (`anchors`: its outer face, in the world). `pickHalf(ray)` tells which half of the sphere a ray
 * hits, for its hover cards; `halfCentre(name, out)` where a half's centre is now.
 */
export function createBricks({ anisotropy = 1, onPoint, points = [] } = {}) {
  const random = seededRandom(5);
  const gate = gateLayout(random);
  const slots = sphereLayout();
  if (gate.length !== slots.length) {
    console.warn(`The hero's gate has ${gate.length} bricks, its sphere ${slots.length}: GATE wants retuning`);
  }

  // The gate's left half becomes the design half, its right the development half, brick for brick
  const places = assignSlots(gate, slots, random);
  const height = Math.max(...gate.map((brick) => brick.position.y));

  /**
   * What every brick carries: its randoms, its smoothed motion, the turn it makes on the way, and
   * its place on the seam — whether it's one of the teeth the halves lock by, and when the flash
   * running down the seam reaches it
   */
  const common = (slot) => ({
    rand: [random(), random(), random()],
    displacement: [0, 0],
    bounce: [0, 0],
    forward: 0,
    dim: 1,
    flipAxis: new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(),
    flipBy: (random() < 0.5 ? -1 : 1) * Math.PI * FLIGHT.flip * (0.5 + random() * 0.5),
    seam: Math.abs(slot.position.x) < HALVES.seam,
    sealDelay: ((1 - slot.latitude) / 2) * HALVES.run,
  });

  // The gate's bricks: a wave down from the keystone, the face first, each in its turn gliding to
  // its place in its half
  const lastLayer = Math.max(...gate.map((brick) => brick.layer));
  const bricks = gate.map((brick, i) => {
    const slot = places[i];
    const wave = 1 - brick.position.y / height + (random() - 0.5) * 0.05;
    const order = MathUtils.clamp(wave * (1 - FLIGHT.layer) + (brick.layer / lastLayer) * FLIGHT.layer, 0, 1);
    const start = STORY.lift[0] + (STORY.lift[1] - STORY.lift[0]) * order;
    return {
      gate: brick,
      slot,
      design: slot.design,
      order,
      flight: [start, start + STORY.liftFor],
      ...common(slot),
    };
  });

  // The ideas' bricks: whichever brick lands in each idea's slot, lit while its idea shows
  const markedSlots = markSlots(slots, points);
  for (const brick of bricks) {
    const point = markedSlots.get(brick.slot);
    if (point === undefined) continue;
    brick.point = point;
    brick.lit = 0;
  }
  const anchors = points.map(() => new Vector3());

  const count = bricks.length;
  const uniforms = {
    tMap: { value: null },
    tMapExploded: { value: null },
    uTime: { value: 0 },
    uWorld: { value: 1 },
    uStudio: { value: 0 },
    uShade: { value: LOOK.shade },
    uBlue: { value: new Vector3(...LOOK.blue) },
    uPushBlue: { value: new Vector3(...LOOK.pushBlue) },
    uWhite: { value: new Vector3(...LOOK.white) },
    uFaded: { value: new Vector3(...LOOK.faded) },
    uCeiling: { value: LOOK.ceiling },
    uKey: { value: LOOK.key.clone() },
    uRim: { value: LOOK.rim.clone() },
    uCrystals: { value: [new Vector4(), new Vector4(), new Vector4()] },
    uCrystalColor: { value: new Vector3() },
    uIntroMaterialize: { value: 1 },
    tTriangles: { value: null },
  };
  const material = createMaterial(uniforms);
  const depthMaterial = createDepthMaterial(uniforms);
  const group = new Group();

  // The plexus over the gate's pushed bricks: each gate brick's mark — where it is, where it
  // belongs, the way it leaves the wall, how far out it's been pushed — the ones on its face joining it
  const plexus = createPlexus({ onPoint });
  group.add(...plexus.objects);
  for (const brick of bricks) {
    brick.mark = {
      now: brick.gate.position.clone(),
      rest: brick.gate.position,
      out: brick.gate.position.clone().sub(REST.heart).normalize(),
      displacement: 0,
    };
  }
  const marks = bricks.filter((brick) => brick.gate.face).map((brick) => brick.mark);

  // Each brick a shape of the igloo's, and its place among that shape's instances
  const meshes = [];
  let textures = [];
  let disposed = false;
  const ready = loadBricks(anisotropy).then((loaded) => {
    if (disposed) {
      loaded.geometries.forEach((geometry) => geometry.dispose());
      loaded.textures.forEach((texture) => texture.dispose());
      return false;
    }
    textures = loaded.textures;
    [uniforms.tMap.value, uniforms.tMapExploded.value] = textures;
    const shapes = loaded.geometries.length;
    const counts = new Array(shapes).fill(0);
    bricks.forEach((brick, i) => {
      brick.shape = (i * 7 + Math.floor(brick.rand[0] * 3)) % shapes;
      brick.index = counts[brick.shape]++;
    });
    loaded.geometries.forEach((geometry, shape) => {
      const instances = Math.max(1, counts[shape]);
      geometry.setAttribute(
        "aLook",
        new InstancedBufferAttribute(new Float32Array(instances * 4), 4).setUsage(DynamicDrawUsage),
      );
      geometry.setAttribute(
        "aBend",
        new InstancedBufferAttribute(new Float32Array(instances), 1).setUsage(DynamicDrawUsage),
      );
      const mesh = new InstancedMesh(geometry, material, instances);
      mesh.count = counts[shape];
      mesh.castShadow = true;
      mesh.customDepthMaterial = depthMaterial;
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      meshes.push(mesh);
      group.add(mesh);
    });
    return true;
  });

  // The pointer on the gate's plane, eased after the real one (Igloo.js's mousePosition), and how
  // strongly it pushes — easing in and out as it comes and goes; and how much of the idle breath the
  // intro has let in yet (Igloo.js's introDisplacementModulator)
  const mouse = new Vector3();
  let mouseStrength = 0;
  let idleIn = 1;

  // The sphere's turn: on its own (SPIN) once it's one — or the pointer's, dragging it — and how
  // far it's tipped; before it's one, back home, so the halves part where they met
  let spin = 0;
  let spinSpeed = 0;
  let tilt = 0;
  const ballQuat = new Quaternion();

  // The two halves: where each is (from the sphere's centre) and how it's turned, and how much the
  // sphere gives as they lock; when they last locked, and whether they're locked now
  const halves = {
    design: { offset: new Vector3(), quaternion: new Quaternion() },
    development: { offset: new Vector3(), quaternion: new Quaternion() },
  };
  let give = 1;
  let sealAt = -Infinity;
  let locked = null;

  const position = new Vector3();
  const quaternion = new Quaternion();
  const half = new Vector3();
  const slotPos = new Vector3();
  const from = new Vector3();
  const fromQuat = new Quaternion();
  const to = new Vector3();
  const toQuat = new Quaternion();
  const toNormal = new Vector3();
  const lift = new Vector3();
  const dock = new Vector3();

  /**
   * Where a brick's place is now: its place in its half — the halves apart, turned and drifting
   * until they lock — the half forward while it's hovered; all of it turned with the ball. Its
   * outward line too, for a brick coming in to dock.
   */
  function slotPose(brick, out, outQuat, outNormal) {
    const { slot } = brick;
    const pose = brick.design ? halves.design : halves.development;
    slotPos
      .copy(slot.position)
      .multiplyScalar(give)
      .addScaledVector(slot.normal, (brick.forward * HOVER.forward + (brick.lit ?? 0) * MARK.out) * SPHERE.radius)
      .applyQuaternion(pose.quaternion)
      .add(pose.offset);
    out.copy(slotPos).applyQuaternion(ballQuat).add(STAGE.center);
    outQuat.copy(ballQuat).multiply(pose.quaternion).multiply(slot.quaternion);
    outNormal?.copy(slot.normal).applyQuaternion(pose.quaternion).applyQuaternion(ballQuat);
  }

  /**
   * The gate — the igloo's motion: the breath and the pointer's push (both fading as the story
   * starts, `rest`), and the gate's own breath out (`exhale`), become a displacement (eased twice),
   * which moves the brick out from the gate's heart and turns it. Returns it.
   */
  function restPose(brick, time, frames, rest, exhale = 0) {
    const { gate, rand } = brick;
    // The idle breath: two slow waves, more for some bricks than others
    let displacement = REST.idle;
    displacement *= Math.sin(-time * 2 * REST.breath + gate.position.x * 1.5) * 0.5 + 0.5;
    displacement *= Math.cos(-time * REST.breath) * 0.5 + 0.5;
    displacement *= MathUtils.lerp(0.5, 2, rand[2]);
    displacement *= 0.5 * rest * idleIn;
    // The pointer's push: full within reach[0] of it, none beyond reach[1]
    const wobble = Math.sin(time + rand[0] * 12.342) * rand[1];
    const distance = _v.copy(gate.position).sub(mouse).length() / REST.scale;
    const pushed = (1 - smooth(REST.reach[0], REST.reach[1], distance)) * (REST.push + REST.wobble * wobble);
    displacement = Math.max(displacement, pushed * mouseStrength * rest);
    // The ground's bounce follows it; the bottom course is held still
    brick.bounce[0] = lerpFPS(brick.bounce[0], displacement, REST.bounce, frames);
    brick.bounce[1] = lerpFPS(brick.bounce[1], brick.bounce[0], REST.bounce, frames);
    displacement = Math.max(0, displacement * smooth(REST.mask[0], REST.mask[1], gate.position.y));
    // Breathing out, every brick goes — the bottom course too
    displacement = Math.max(displacement, exhale * FLIGHT.exhale);
    brick.displacement[0] = lerpFPS(brick.displacement[0], displacement, REST.follow, frames);
    brick.displacement[1] = lerpFPS(brick.displacement[1], brick.displacement[0], REST.follow, frames);
    const d = brick.displacement[1];

    position.copy(gate.position).addScaledVector(brick.mark.out, d * REST.out);
    brick.mark.now.copy(position);
    brick.mark.displacement = d;
    quaternion
      .copy(gate.quaternion)
      .multiply(_q.setFromAxisAngle(_yAxis, Math.cos(d * 2 + rand[2] * 30) * d * 0.5))
      .multiply(_q.setFromAxisAngle(_zAxis, Math.cos(d * 2 + rand[0] * 30) * d * 0.5))
      .multiply(_q.setFromAxisAngle(_xAxis, Math.cos(d * 2 + rand[1] * 30) * d * 0.5));
    half.copy(gate.half);
    return d;
  }

  /**
   * Writes a brick's pose, size, bend and look (`tone`: its half's colour, design's 1,
   * development's −1) into its shape's instances
   */
  function write(brick, bend, tone, pushed, bright = 1) {
    const mesh = meshes[brick.shape];
    if (!mesh) return;
    _m.compose(position, quaternion, half);
    mesh.setMatrixAt(brick.index, _m);
    mesh.geometry.attributes.aBend.setX(brick.index, bend);
    mesh.geometry.attributes.aLook.setXYZW(brick.index, tone, pushed, brick.dim * bright, brick.bounce[1]);
  }

  /**
   * Places every brick for the story's `progress`, the time and the pointer, and writes them. While
   * the sphere is dragged, `drag` is how far the pointer has turned it since the last frame (`yaw`,
   * radians) and how far it tips it (`pitch`). `intro` is how far the intro has let the idle breath
   * in (0–1; the plexus waits for all of it, as the igloo's does). `lit` says which ideas
   * show (by index) — their bricks light up.
   */
  function update({
    progress: p,
    time,
    frames,
    pointer,
    hoverHalf,
    drag = null,
    still,
    spread = 1,
    intro = 1,
    lit = [],
    camera,
    viewport,
    pixelRatio,
  }) {
    uniforms.uTime.value = time;
    idleIn = intro;

    // The pointer, eased after (and its strength easing in and out as it comes and goes)
    if (pointer) mouse.lerp(_v.set(pointer.x, pointer.y, 0), 1 - Math.pow(1 - REST.mouse, frames));
    mouseStrength = lerpFPS(mouseStrength, pointer ? pointer.strength : 0, REST.mouse, frames);

    // The ball's turn: its own slow spin once it's one, paused while a half is hovered. Dragged, it
    // turns with the pointer (keeping its speed) and tips with it; let go, it coasts on back into
    // its own spin and rights itself. Before it's one it turns back home, so the halves part where
    // they met — all at once with reduced motion
    const seconds = Math.max(frames / 60, 1e-3);
    if (drag) {
      spin += drag.yaw;
      spinSpeed = still
        ? 0
        : MathUtils.clamp(lerpFPS(spinSpeed, drag.yaw / seconds, 0.5, frames), -SPIN.fling, SPIN.fling);
      tilt = lerpFPS(tilt, drag.pitch, still ? 1 : SPIN.catch, frames);
    } else if (p < STORY.one) {
      const home = Math.round(spin / (Math.PI * 2)) * Math.PI * 2;
      spin = still ? home : lerpFPS(spin, home, SPIN.ease, frames);
      spinSpeed = 0;
      tilt = still ? 0 : lerpFPS(tilt, 0, SPIN.right, frames);
    } else {
      const spinTo = !hoverHalf && !still ? (Math.PI * 2) / SPIN.period : 0;
      spinSpeed = still ? 0 : lerpFPS(spinSpeed, spinTo, SPIN.ease, frames);
      spin += spinSpeed * seconds;
      tilt = still ? 0 : lerpFPS(tilt, 0, SPIN.right, frames);
    }
    ballQuat.setFromAxisAngle(_xAxis, tilt).multiply(_q.setFromAxisAngle(_yAxis, spin));

    // The halves: apart — turned to show their hollows, drifting — until they glide together (the
    // turn undone a little before they meet, so the teeth slide straight in)
    const apart = 1 - ease(smooth(STORY.close[0], STORY.close[1], p));
    const turned = 1 - ease(smooth(STORY.close[0], STORY.close[1] - 0.05, p));
    for (const [name, side] of [
      ["design", -1],
      ["development", 1],
    ]) {
      const pose = halves[name];
      const drift = still ? 0 : HALVES.bob * Math.sin(time * 0.9 + side * 1.3);
      pose.offset.set(side * HALVES.gap * spread * apart, drift * apart, 0);
      pose.quaternion.setFromAxisAngle(_yAxis, side * HALVES.turn * turned);
    }

    // Locked: the flash runs down the seam and the sphere gives a little — each time they close
    // (not on arriving at a page already scrolled there, nor with reduced motion)
    const nowLocked = p >= STORY.close[1] - 0.004;
    if (locked === false && nowLocked && !still) sealAt = time;
    locked = nowLocked;
    const since = time - sealAt;
    give = since < HALVES.settle ? 1 - HALVES.thud * Math.sin(since * 14) * Math.exp(-since * 5) : 1;

    const rest = still ? 0 : 1 - smooth(0.005, 0.04, p);

    for (let i = 0; i < count; i++) {
      const brick = bricks[i];
      const { slot } = brick;
      const tint = brick.design ? 1 : -1;
      let tone = tint;
      let bend = 0;

      // The sphere's hover, eased (the hovered half comes forward, the white's seams lit; the other dims)
      const hovered = hoverHalf && (hoverHalf === "design") === brick.design;
      brick.forward = lerpFPS(brick.forward, hovered && !still ? 1 : 0, HOVER.follow, frames);
      brick.dim = lerpFPS(brick.dim, hoverHalf && !hovered ? HOVER.dim : 1, HOVER.follow, frames);
      let pushed = brick.design ? brick.forward * 0.6 : 0;

      // An idea's brick, lit while its idea shows (at once with reduced motion)
      if (brick.point !== undefined) {
        const on = lit[brick.point] ? 1 : 0;
        brick.lit = still ? on : lerpFPS(brick.lit, on, MARK.follow, frames);
      }

      const [start, end] = brick.flight;
      if (p < start) {
        // In the gate: the igloo's motion, then its breath out — a wave down from the keystone
        const wave = brick.order * 0.025;
        const exhale = smooth(STORY.exhale[0] + wave, STORY.exhale[1] + wave, p);
        pushed = restPose(brick, time, frames, rest, exhale);
        tone = 0;
        bend = brick.gate.bend;
      } else if (p < end) {
        // Leaving the gate: on out the way it breathed, round and in to its place along the place's
        // outward line — a flip on the way that's undone by the time it lands — an arch's brick
        // straightening, its seams' light giving way to its half's colour
        const t = ease((p - start) / (end - start));
        const d = restPose(brick, time, frames, 0, 1);
        from.copy(position);
        fromQuat.copy(quaternion);
        slotPose(brick, to, toQuat, toNormal);
        lift.copy(from).addScaledVector(brick.mark.out, FLIGHT.out);
        dock.copy(to).addScaledVector(toNormal, FLIGHT.dock);
        bezier(position, from, lift, dock, to, t);
        quaternion
          .slerpQuaternions(fromQuat, toQuat, smooth(0.08, 0.85, t))
          .multiply(_q.setFromAxisAngle(brick.flipAxis, brick.flipBy * Math.sin(Math.PI * t)));
        half.lerpVectors(brick.gate.half, slot.half, smooth(0.15, 0.8, t));
        bend = brick.gate.bend * (1 - smooth(0.1, 0.7, t));
        tone = tint * smooth(0.15, 0.6, t);
        pushed = d * (1 - smooth(0, 0.45, t));
      } else {
        // In its half — or, the halves locked, in the sphere; an idea's brick says where it is
        const marked = brick.point !== undefined;
        slotPose(brick, position, quaternion, marked ? toNormal : null);
        half.copy(slot.half);
        if (marked) anchors[brick.point].copy(position).addScaledVector(toNormal, slot.half.z);
      }

      // The seal: the teeth light up as the flash running down the seam passes them
      if (brick.seam && since < HALVES.settle) {
        const lit = MathUtils.clamp((since - brick.sealDelay) / HALVES.flash, 0, 1);
        pushed = Math.max(pushed, Math.sin(Math.PI * lit) * 0.9);
      }

      // Lit, it glows: its seams as a pushed brick's, its face brighter
      let bright = 1;
      if (brick.lit) {
        pushed = Math.max(pushed, brick.lit * MARK.glow);
        bright += brick.lit * MARK.bright;
      }

      write(brick, bend, tone, pushed, bright);
    }
    for (const mesh of meshes) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.geometry.attributes.aLook.needsUpdate = true;
      mesh.geometry.attributes.aBend.needsUpdate = true;
    }

    // The plexus, while the gate stands and the pointer is on it
    const fallen = p > STORY.lift[0];
    for (const mark of marks) if (fallen) mark.displacement = 0;
    const { active } = plexus.update({
      bricks: marks,
      mouse,
      camera,
      viewport,
      pixelRatio,
      scale: REST.scale,
      active: !fallen && rest > 0.5 && mouseStrength > 0.05 && idleIn >= 1,
    });
    return { active, anchors };
  }

  /** Where a half's centre is now, in the world */
  function halfCentre(name, out) {
    return out.copy(halves[name].offset).applyQuaternion(ballQuat).add(STAGE.center);
  }

  /**
   * The gate's outline, for the intro to draw before the bricks come in: the edges (brickEdges) of
   * every brick on its face where it stands — the arch's bent round it — as the pairs of one
   * LineSegments (the lines draw through the bricks, so the ones behind would double them) — null
   * until the bricks have loaded
   */
  function gateEdges() {
    if (!meshes.length) return null;
    const edges = meshes.map((mesh) => brickEdges(mesh.geometry));
    const standing = bricks.filter((brick) => brick.gate.face);
    const positions = new Float32Array(standing.reduce((sum, brick) => sum + edges[brick.shape].count * 3, 0));
    let offset = 0;
    for (const brick of standing) {
      const { gate } = brick;
      _m.compose(gate.position, gate.quaternion, gate.half);
      const source = edges[brick.shape];
      for (let i = 0; i < source.count; i++, offset += 3) {
        bendPoint(_v.fromBufferAttribute(source, i), gate.half, gate.bend).applyMatrix4(_m).toArray(positions, offset);
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    return geometry;
  }

  /** Which half of the finished sphere a world ray hits — "design", "development" — or null */
  function pickHalf(ray) {
    const hit = ray.intersectSphere({ center: STAGE.center, radius: SPHERE.radius * 1.02 }, _v);
    if (!hit) return null;
    // Into the sphere's own frame: its slots know their half (the tilted x), so ask the nearest
    _v.sub(STAGE.center).applyQuaternion(_q.copy(ballQuat).invert());
    let nearest = null;
    let best = Infinity;
    for (const slot of slots) {
      const distance = slot.position.distanceToSquared(_v);
      if (distance < best) {
        best = distance;
        nearest = slot;
      }
    }
    return nearest?.design ? "design" : "development";
  }

  return {
    group,
    ready,
    uniforms,
    count,
    sphereRadius: SPHERE.radius,
    update,
    pickHalf,
    gateEdges,
    halfCentre,
    dispose() {
      disposed = true;
      plexus.dispose();
      meshes.forEach((mesh) => {
        mesh.geometry.dispose();
        mesh.dispose();
      });
      material.dispose();
      depthMaterial.dispose();
      textures.forEach((texture) => texture.dispose());
    },
  };
}

/** A cubic Bézier from a through b, c to d at t */
function bezier(out, a, b, c, d, t) {
  const s = 1 - t;
  out.set(0, 0, 0);
  out.addScaledVector(a, s * s * s);
  out.addScaledVector(b, 3 * s * s * t);
  out.addScaledVector(c, 3 * s * t * t);
  out.addScaledVector(d, t * t * t);
  return out;
}
