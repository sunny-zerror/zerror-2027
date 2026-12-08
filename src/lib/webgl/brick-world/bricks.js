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
 * bricks: its nine course-1 wall bricks (igloo.drc), at the igloo's size — a gate of about thirty
 * big blocks — in the igloo's colour (igloo_color, its baked light) and its "exploded" light
 * (igloo_exploded, what a brick pushed out of the wall shows), drawn with the igloo's shader
 * (Igloo.js): seams that glow its blue, a wave of light running across them, its fake sun through
 * the ice and the ground's bounce. At rest the gate moves as the igloo does — its bricks breathe
 * out and back, and the pointer pushes the ones near it out, turning them, its numbers and its
 * easing — and a pushed brick glows blue at its seams, never white. One instanced mesh per brick
 * shape, so a brick can change size on its way from the gate to the sphere.
 *
 * The gate keeps the designer's portal (assets/home/01-hero/options/portal/portal13.py): two piers
 * of masonry, a full brick and two halves by turns, and an arch of voussoirs — in bigger blocks.
 * The sphere is chapter 02's (assets/home/02-why/sphere_story.py): igloo masonry on a ball, tilted,
 * plain white bricks (design) on its left, dark grey ones (development) on its right, interlocking
 * down the middle. The gate breathes out and comes apart from the keystone down, its left half
 * gliding into the design half of the sphere and its right into the development half, while more
 * bricks sweep in round each half to complete it; the two halves hang apart — the gap between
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
 * The gate, in igloo-sized blocks: the unit (a course's height — the igloo's bricks are 0.73 tall
 * to 1.13 long, so these show on screen about as big as the igloo's), the seam (shares of the
 * unit), the opening's half-width, the piers' courses, the arch's rings, the bricks' depth (in
 * units) and a voussoir's length along its ring
 */
const GATE = { u: 0.375, seam: 0.13, opening: 0.78, courses: 6, rings: 2, depth: 1.6, voussoir: 1.55 };

/** The sphere: its radius here, and the script's (radius 10) bricks, seam and tilt (degrees) */
const SPHERE = { radius: 1.25, scriptRadius: 10, brick: [3, 1.55, 1.2], seam: 0.22, tilt: [18, -24] };

/**
 * The scroll story (0–1 across the pinned hero; the Why Zerror statements, src/data/heroStory.js,
 * read over it). The gate breathes out over `exhale` — its bricks pushed out and lit, as the
 * pointer pushes them, in a wave down from the keystone — and comes apart: its bricks leave over
 * `lift`, the keystone first and the piers' feet last, each gliding into its half over `liftFor`,
 * while the bricks that complete the halves sweep in round them over `sweep`, each over `sweepFor`.
 * From `apart` the two halves hang apart — the gap between design and development — then glide
 * together over `close`, their teeth interlocking, lock, and are one sphere from `one`.
 */
export const STORY = {
  exhale: [0.025, 0.075],
  lift: [0.06, 0.24],
  liftFor: 0.15,
  sweep: [0.12, 0.27],
  sweepFor: 0.13,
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
 * (none by the time it lands). A brick that completes a half sweeps in round the half's axis from
 * `sweep` radians back and (1 + `sweepOut`) × its distance from the centre, growing as it comes.
 */
const FLIGHT = { exhale: 0.25, out: 0.9, dock: 0.9, flip: 0.5, sweep: 1.25, sweepOut: 0.8 };

/**
 * The two halves, apart: each `gap` from the middle (narrow screens bring them in) and turned
 * `turn` radians to show its hollow, drifting `bob` up and down. As they lock, a flash of blue runs
 * down the seam — the bricks within `seam` of it, top to bottom over `run` s, each lit for `flash`
 * s — and the sphere gives a little (`thud` of its size, settling over `settle` s).
 */
const HALVES = { gap: 0.62, turn: 0.32, bob: 0.05, seam: 0.2, run: 0.5, flash: 0.55, thud: 0.035, settle: 1.2 };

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
 * The key points' bricks (as the halves hang apart, each states a point — brick-world, HeroStage):
 * one of a half's for each of its points, on the half's front towards its own side as it hangs
 * turned (its outward line facing the camera at least `facing`, and out to the half's side at
 * least `outward`), one up each of the `bands` — the height its outward line points to — taken in
 * `order`, so the points that come up together sit apart. Lit, a brick comes `out` of its half (a
 * share of the radius) and glows — its seams lit as a pushed brick's (`glow`) and its face brighter
 * by `bright` — easing `follow` of the way a frame.
 */
const MARK = {
  facing: 0.2,
  outward: 0.2,
  bands: [0.62, 0.25, -0.12, -0.5],
  order: [0, 2, 1, 3],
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
 * design's a plain white and development's a dark grey, near black (the user, 2026-12-07: the
 * glowing white was too bright) — no brick of either brighter than `ceiling`, under the bloom's
 * threshold (planet/post.js), so the white reads as white and never glows; and the sphere's studio,
 * a key light from the upper left and a rim from behind on the right (zerror_brick.py)
 */
const LOOK = {
  shade: 0.3,
  blue: [0.5, 0.7, 1.0],
  pushBlue: [0.03, 0.15, 0.6],
  white: [0.6, 0.61, 0.63],
  dark: [0.02, 0.021, 0.025],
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

/** The gate's bricks, from the ground up: pose and half-size, each brick's own z facing the camera */
function gateLayout(random) {
  const { u, opening: RI, courses, rings } = GATE;
  const G = GATE.seam * u;
  const T = rings * u;
  const D = GATE.depth * u;
  const HS = courses * u;
  const bricks = [];

  // Piers as thick as the arch: a full brick, then two halves, by turns
  for (const side of [-1, 1]) {
    const inner = side < 0 ? -RI - T : RI;
    for (let k = 0; k < courses; k++) {
      const y = k * u + u / 2;
      const parts =
        k % 2 === 0
          ? [[0, T]]
          : [
              [0, T / 2],
              [T / 2, T],
            ];
      for (const [a0, a1] of parts) {
        _e.set((random() - 0.5) * 0.05, (random() - 0.5) * 0.05, (random() - 0.5) * 0.05);
        bricks.push({
          position: new Vector3(inner + (a0 + a1) / 2, y, (random() - 0.5) * 0.03),
          quaternion: new Quaternion().setFromEuler(_e),
          half: new Vector3((a1 - a0) / 2 - G / 2, u / 2 - G / 2, D / 2 - G / 2),
        });
      }
    }
  }

  // The arch: rings of voussoirs, each turned to its place on the ring — its length along the
  // ring, its thickness out from the ring's centre, its depth back into the gate
  for (let ring = 0; ring < rings; ring++) {
    const r = RI + ring * u + u / 2;
    const n = Math.max(3, Math.round((Math.PI * r) / (u * GATE.voussoir)));
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * (i + 0.5)) / n;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      _m.makeBasis(_v.set(sa, -ca, 0), _v2.set(ca, sa, 0), new Vector3(0, 0, 1));
      bricks.push({
        position: new Vector3(r * ca, HS + r * sa, (random() - 0.5) * 0.03),
        quaternion: new Quaternion().setFromRotationMatrix(_m),
        half: new Vector3((Math.PI * r) / n / 2 - G / 2, u / 2 - G / 2, D / 2 - G / 2),
      });
    }
  }
  return bricks;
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
 * The slots whose bricks state the key points (MARK): a Map of slot → the point's index in `points`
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
      const band = MARK.bands[MARK.order[k % MARK.order.length]];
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
 * halves take their colours (aLook.x: design's white one way, development's dark grey the other);
 * the sphere's hover dims the other half (aLook.z). And the igloo's intro (MATERIALIZE): nothing
 * ahead of its front, its blue behind it — added last, over everything, and left bright enough to
 * glow in the hero's bloom (the igloo's clamps at white; its bloom picks up far dimmer light).
 */
function createMaterial(uniforms) {
  return new ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute float emission;
      attribute vec4 aLook; // x: the story's half (1 design's white, −1 development's dark grey), y: pushed out, z: brightness, w: the ground's bounce

      varying vec2 vUv;
      varying vec3 vPos;
      varying vec3 vNormal;
      varying float vEmission;
      varying vec4 vLook;

      void main() {
        vUv = uv;
        vEmission = emission;
        vLook = aLook;
        vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vPos = world.xyz;
        // The normal through the brick's turn, its stretch undone (the instance's scale is its half-size)
        vec3 scale = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vec3 n = mat3(modelMatrix) * mat3(instanceMatrix) * (normal / max(scale * scale, vec3(1e-8)));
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
      uniform vec3 uDark;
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
        // development's a dark grey — each brick keeping its surface (the atlas, 0.31 on average),
        // its seams lit blue while it's pushed (leaving the gate, the white's hover, the seal), none
        // of it bright enough to glow; the sphere's hover dims the other half
        float design = max(vLook.x, 0.0);
        float development = max(-vLook.x, 0.0);
        vec3 story = (design > 0.0 ? uWhite : uDark) * (dot(map, vec3(1.0 / 3.0)) / 0.31) * light;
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
      .replace("#include <common>", "#include <common>\nvarying float vIntroHeight;")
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
 * that joins it). A brick of a half stands for each of the key `points` ([{ half }], MARK).
 * `update(state)` places every brick for the story's `progress`, the time and the pointer, then
 * writes the instances — and says whether the plexus is showing, and where each point's brick is
 * (`anchors`: its outer face, in the world). `pickHalf(ray)` tells which half of the sphere a ray
 * hits, for its hover cards; `halfCentre(name, out)` where a half's centre is now.
 */
export function createBricks({ anisotropy = 1, onPoint, points = [] } = {}) {
  const random = seededRandom(5);
  const gate = gateLayout(random);
  const slots = sphereLayout();

  // The gate's left half becomes the design half, its right the development half: its bricks take
  // the places that face the camera (so the halves you see are mostly the gate's), the bricks that
  // complete the halves the rest
  const byFront = (a, b) => b.normal.z - a.normal.z + (random() - 0.5) * 0.6;
  const design = slots.filter((slot) => slot.design).sort(byFront);
  const development = slots.filter((slot) => !slot.design).sort(byFront);
  const taken = new Set();
  const take = (pool) => {
    const slot = pool.find((candidate) => !taken.has(candidate));
    taken.add(slot);
    return slot;
  };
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

  // The gate's bricks: a wave down from the keystone, each in its turn gliding into its half
  const bricks = gate.map((brick) => {
    const left = brick.position.x < 0;
    const slot = take(left ? design : development);
    const order = MathUtils.clamp(1 - brick.position.y / height + (random() - 0.5) * 0.05, 0, 1);
    const start = STORY.lift[0] + (STORY.lift[1] - STORY.lift[0]) * order;
    return {
      kind: "gate",
      gate: brick,
      slot,
      design: left,
      order,
      flight: [start, start + STORY.liftFor],
      ...common(slot),
    };
  });

  // The bricks that complete the halves: they sweep in round each half's axis, from the bottom
  // round the back, over the top and down the front — the same way round for both
  for (const pool of [design, development]) {
    for (const slot of pool) {
      if (taken.has(slot)) continue;
      taken.add(slot);
      const around = (Math.atan2(slot.position.z, slot.position.y) + Math.PI) / (2 * Math.PI);
      const order = MathUtils.clamp(around + (random() - 0.5) * 0.04, 0, 1);
      const start = STORY.sweep[0] + (STORY.sweep[1] - STORY.sweep[0]) * order;
      bricks.push({
        kind: "join",
        slot,
        design: slot.design,
        order,
        flight: [start, start + STORY.sweepFor],
        ...common(slot),
      });
    }
  }

  // The key points' bricks: whichever brick lands in each point's slot, lit while its point shows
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
    uDark: { value: new Vector3(...LOOK.dark) },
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
  // belongs, the way it leaves the wall, how far out it's been pushed
  const plexus = createPlexus({ onPoint });
  group.add(...plexus.objects);
  const marks = bricks
    .filter((brick) => brick.kind === "gate")
    .map((brick) => {
      brick.mark = {
        now: brick.gate.position.clone(),
        rest: brick.gate.position,
        out: brick.gate.position.clone().sub(REST.heart).normalize(),
        displacement: 0,
      };
      return brick.mark;
    });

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
  const swept = new Quaternion();

  /**
   * Where a brick's place is now: its place in its half — the halves apart, turned and drifting
   * until they lock — turned `around` the half's axis first (a brick sweeping in), pushed `out`
   * from the centre; the half forward while it's hovered; all of it turned with the ball. Its
   * outward line too, for a brick coming in to dock.
   */
  function slotPose(brick, out, outQuat, outNormal, around = 0, away = 1) {
    const { slot } = brick;
    const pose = brick.design ? halves.design : halves.development;
    swept.setFromAxisAngle(_xAxis, around);
    slotPos
      .copy(slot.position)
      .multiplyScalar(away * give)
      .addScaledVector(slot.normal, (brick.forward * HOVER.forward + (brick.lit ?? 0) * MARK.out) * SPHERE.radius)
      .applyQuaternion(swept)
      .applyQuaternion(pose.quaternion)
      .add(pose.offset);
    out.copy(slotPos).applyQuaternion(ballQuat).add(STAGE.center);
    outQuat.copy(ballQuat).multiply(pose.quaternion).multiply(swept).multiply(slot.quaternion);
    outNormal?.copy(slot.normal).applyQuaternion(swept).applyQuaternion(pose.quaternion).applyQuaternion(ballQuat);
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

  /** Writes a brick's pose, size and look (`tone`: its half's colour, design's 1, development's −1) into its shape's instances */
  function write(brick, size, tone, pushed, bright = 1) {
    const mesh = meshes[brick.shape];
    if (!mesh) return;
    _m.compose(position, quaternion, half.multiplyScalar(size));
    mesh.setMatrixAt(brick.index, _m);
    mesh.geometry.attributes.aLook.setXYZW(brick.index, tone, pushed, brick.dim * bright, brick.bounce[1]);
  }

  /**
   * Places every brick for the story's `progress`, the time and the pointer, and writes them. While
   * the sphere is dragged, `drag` is how far the pointer has turned it since the last frame (`yaw`,
   * radians) and how far it tips it (`pitch`). `intro` is how far the intro has let the idle breath
   * in (0–1; the plexus waits for all of it, as the igloo's does). `lit` says which key points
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
      let size = 1;

      // The sphere's hover, eased (the hovered half comes forward, the white's seams lit; the other dims)
      const hovered = hoverHalf && (hoverHalf === "design") === brick.design;
      brick.forward = lerpFPS(brick.forward, hovered && !still ? 1 : 0, HOVER.follow, frames);
      brick.dim = lerpFPS(brick.dim, hoverHalf && !hovered ? HOVER.dim : 1, HOVER.follow, frames);
      let pushed = brick.design ? brick.forward * 0.6 : 0;

      // A key point's brick, lit while its point shows (at once with reduced motion)
      if (brick.point !== undefined) {
        const on = lit[brick.point] ? 1 : 0;
        brick.lit = still ? on : lerpFPS(brick.lit, on, MARK.follow, frames);
      }

      const [start, end] = brick.flight;
      if (brick.kind === "gate" && p < start) {
        // In the gate: the igloo's motion, then its breath out — a wave down from the keystone
        const wave = brick.order * 0.025;
        const exhale = smooth(STORY.exhale[0] + wave, STORY.exhale[1] + wave, p);
        pushed = restPose(brick, time, frames, rest, exhale);
        tone = 0;
      } else if (brick.kind === "gate" && p < end) {
        // Leaving the gate: on out the way it breathed, round and in to its place along the place's
        // outward line — a flip on the way that's undone by the time it lands — shrinking to the
        // sphere's size, its seams' light giving way to its half's colour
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
        tone = tint * smooth(0.15, 0.6, t);
        pushed = d * (1 - smooth(0, 0.45, t));
      } else if (brick.kind === "join" && p < end) {
        // Completing its half: sweeping in round the half's axis and down to its place, growing
        const t = p <= start ? 0 : ease((p - start) / (end - start));
        slotPose(brick, position, quaternion, null, FLIGHT.sweep * (1 - t), 1 + FLIGHT.sweepOut * (1 - t) ** 2);
        quaternion.multiply(_q.setFromAxisAngle(brick.flipAxis, brick.flipBy * 0.6 * Math.sin(Math.PI * t)));
        half.copy(slot.half);
        size = smooth(0, 0.35, t);
      } else {
        // In its half — or, the halves locked, in the sphere; a key point's brick says where it is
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

      write(brick, size, tone, pushed, bright);
    }
    for (const mesh of meshes) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.geometry.attributes.aLook.needsUpdate = true;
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
   * The gate's outline, for the intro to draw before the bricks come in: every gate brick's edges
   * (brickEdges) where it stands, as the pairs of one LineSegments — null until the bricks have loaded
   */
  function gateEdges() {
    if (!meshes.length) return null;
    const edges = meshes.map((mesh) => brickEdges(mesh.geometry));
    const standing = bricks.filter((brick) => brick.kind === "gate");
    const positions = new Float32Array(standing.reduce((sum, brick) => sum + edges[brick.shape].count * 3, 0));
    let offset = 0;
    for (const brick of standing) {
      _m.compose(brick.gate.position, brick.gate.quaternion, brick.gate.half);
      const source = edges[brick.shape];
      for (let i = 0; i < source.count; i++, offset += 3) {
        _v.fromBufferAttribute(source, i).applyMatrix4(_m).toArray(positions, offset);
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
