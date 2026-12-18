import {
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
  RepeatWrapping,
  RGBAFormat,
  ShaderMaterial,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  Vector4,
} from "three";
import { BEATS } from "@/lib/hero-story";
import { createPlexus } from "@/lib/webgl/brick-world/plexus";
import { glslFalloff } from "@/lib/webgl/glsl";
import { createNoise3D, seededRandom } from "@/lib/webgl/noise";
import { MOON } from "@/lib/webgl/planet/night";

/*
 * Every brick of the Home hero — the gate's and the sphere's — is a stone brick of our own: a
 * rounded box, worn and chipped a little at its edges (makeShape), in a stone of our own (STONE_URL:
 * its colour, and the relief that catches the light), lit by the planet's night — the moon's light
 * on its faces and rims, its joints in shade so each brick stands out of its neighbours, its shadow
 * on the land (the design team, 2026-12-18: "a bit more depth… so they don't look like clay"). At
 * rest the gate stands still; only the pointer moves it, pushing the bricks near it out and turning
 * them — a pushed brick catches more of the light, never a glow. One instanced mesh per brick shape,
 * an arch's brick bent round it (aBend).
 *
 * The gate (GATE, gateLayout): its piers in an English bond, its arch rings of bricks bent round it.
 * The sphere is chapter 02's (assets/home/02-why/sphere_story.py): masonry of the same bricks on a
 * ball, tilted, design's half on its left, development's on its right, interlocking down the middle.
 * The gate breathes out and comes apart from the keystone down, every brick of its left half gliding
 * to a place on the front of the design half of the sphere and its right to the development half's
 * (the arch's bricks straightening on the way), the bricks that complete the halves sweeping in
 * round them; the two halves hang apart — the gap between design and development — then their bricks
 * fly together into one sphere (STORY). Once whole it turns on its own, and can be dragged round.
 * On landing they come in behind the intro's front of light (MATERIALIZE, run by intro.js), its
 * outline drawn first along their edges (gateEdges).
 */

/** The bricks' stone (our own, made with the site: its colour, its height in alpha — tiling) */
const STONE_URL = "/images/home/hero/stone.webp";

/**
 * One brick (the user, 2026-12-11): as high and as deep as half a length less a joint — so two side
 * by side are as long as one (the piers' bond: GATE). The bricks all but touch: the gaps you see
 * between them are the grooves their rounded edges leave (SHAPES), deep in shade
 */
const BRICK = { length: 1.2, height: 0.58, width: 0.58, joint: 0.04 };

/**
 * The gate (the user, 2026-12-11, with sketches — a pier's face: one long brick, two ends split
 * 50-50, one long brick; its two kinds of course from above: two bricks one behind the other, and two
 * side by side across it — "there will be two bricks in each row… placed in front face and side
 * face… perfectly 50-50"; earlier that day, "when the curvature is there, use the same bricks… all
 * the bricks size should be similar"): each pier a brick
 * long each way, `courses` high, every brick lying, two to a course — from its top down, two along it
 * (one at its face, one at its back: the face shows one long brick), then two across it side by side
 * (the face shows their two ends, half and half), by turns. The arch over them two rings of bricks
 * bent round it — the inner ring `inner` bricks long, the outer as many as fit the same size —
 * the two rings as wide as a pier, and two bricks
 * deep as the piers are. Worked out (ARCH): the soffit's radius (the opening's half-width, to the
 * piers' inner faces), where the arch springs, its extrados and its top.
 */
const GATE = { courses: 5, inner: 3 };
const ARCH = (() => {
  const { length: L, height: H, joint: j } = BRICK;
  const inner = (GATE.inner * (L + j)) / Math.PI - H / 2;
  const spring = GATE.courses * (H + j);
  const outer = inner + 2 * H + j;
  return { inner, spring, outer, top: spring + outer };
})();

/**
 * How much larger the story is than when its gate was built of the first, small bricks (it stood
 * 3.91 tall; this one stands ARCH.top): its stage, the sphere, the halves' gap, the flights — and
 * the camera round them (brick-world.js) — all grown with the gate, so they frame as they did
 */
export const GROW = ARCH.top / 3.91;

/**
 * The sphere: its radius, its tilt (degrees) and the band down its middle (a share of the radius)
 * where its courses are design's and development's by turns — the teeth its halves lock by. Its
 * bricks are BRICK (the user, 2026-12-11: the sphere of the gate's blocks too), in courses round it, each
 * course half a brick on from the one below — as large as it was (GROW), so it holds far more
 * bricks than the gate: the rest sweep in to complete it (STORY.sweep).
 */
const SPHERE = { radius: 1.567 * GROW, tilt: [18, -24], teeth: 0.12 };

/** Where the gate's piers stand, for the land under them: their inner and outer faces' distance from the middle, and their half-depth */
export const FOOTPRINT = {
  inner: ARCH.inner,
  outer: ARCH.inner + BRICK.length,
  depth: BRICK.length / 2,
};

/**
 * The scroll story (0–1 across the pinned hero; the Why Zerror statements, src/data/heroStory.js,
 * read over it). The gate breathes out over `exhale` — its bricks pushed out and lit, as the
 * pointer pushes them, in a wave down from the keystone — and comes apart: its bricks leave over
 * `lift`, the keystone first and the piers' feet last, each gliding to its place in its half over
 * `liftFor`, while the bricks that complete the halves sweep in round them over `sweep`, each over
 * `sweepFor`. From `apart` the two halves hang apart — the gap between design and development —
 * then over `close` their bricks leave them one by one, both halves at once in a random order, for
 * one sphere between them (WIND), whole — locked — from `one`, held still till `spin`, then turning. All of it once
 * the view has pulled back and the land has gone (hero-story.js BEATS, the user, 2026-12-14): till
 * then the gate stands whole.
 */
export const STORY = {
  exhale: [BEATS.detach, BEATS.detach + 0.05],
  lift: [BEATS.detach + 0.035, 0.36],
  liftFor: BEATS.apart - 0.36,
  sweep: [0.27, 0.36],
  sweepFor: BEATS.apart - 0.36,
  apart: BEATS.apart,
  close: BEATS.close,
  one: BEATS.one,
  spin: BEATS.spin,
};

/**
 * The halves into one sphere, a brick at a time (the user, 2026-12-14: "one by one bricks combine…
 * not like 2 hemispheres combined in a single shot"; then: "both the hemisphere bricks… randomly
 * come… in center simultaneously", not the left half's first and then the right's): the sphere
 * forms between the halves, standing as it always has, and both halves' bricks leave for it at once
 * in a random order (`seed`) — each out through its half's open face, tumbling (FLIGHT.flip), and
 * in to its place from `dock` × the sphere's radius out. A flight takes `flight` of the close (the
 * starts spread over the rest of it), so many are in the air together, from both sides
 */
const WIND = { flight: 0.35, dock: 0.6, seed: 11 };

/** A point of the close (0–1, STORY.close) as the story's progress */
const closeAt = (t) => STORY.close[0] + (STORY.close[1] - STORY.close[0]) * t;

/** Where the story plays: the sphere's centre — in front of the gate, halfway up it, clear of the land */
export const STAGE = { center: new Vector3(0, 1.9, 2.2).multiplyScalar(GROW) };

/**
 * The way there. A gate brick breathes out `exhale` (a displacement, as the pointer's push) and
 * leaves along a curve — `out` units on the way it was breathing, then in to its place along the
 * place's own outward line from `dock` units out — turning up to `flip` half turns more on the way
 * (none by the time it lands). A brick in the gate's back `layer`s leaves after the ones in front
 * of it. A brick that completes a half sweeps in round the half's axis from `sweep` radians back
 * and (1 + `sweepOut`) × its distance from the centre, growing as it comes.
 */
const FLIGHT = {
  exhale: 0.25,
  out: 0.9 * GROW,
  dock: 0.9 * GROW,
  flip: 0.5,
  layer: 0.03,
  sweep: 1.25,
  sweepOut: 0.8,
};

/**
 * The two halves, apart: each `gap` from the middle (narrow screens bring them in — brick-world's
 * spread; the user, 2026-12-09: wider apart than the 0.62 they were), `wide` more from md up — the
 * room they form in from the first (the user, 2026-12-11: never a narrower gap that then widens;
 * not on phones, where they'd leave the screen — update's `split`), and turned `turn` radians to
 * show its hollow, drifting `bob` up and down. As the sphere starts forming between them (WIND),
 * halves nearer than `clear` × its radius from the middle (phones) move out to it, clear of it. Once
 * it's whole, a flash of blue runs down its seam — the bricks within `seam` of it, top to bottom
 * over `run` s, each lit for `flash` s — and it gives a little (`thud` of its size, settling over
 * `settle` s).
 */
export const HALVES = {
  gap: 1.05 * GROW,
  wide: 1.2 * GROW,
  turn: 0.32,
  bob: 0.05 * GROW,
  clear: 1.15,
  seam: 0.2 * GROW,
  run: 0.5,
  flash: 0.55,
  thud: 0.035,
  settle: 1.2,
};

/**
 * At rest the gate stands still — no breath (the user, 2026-12-10: static, moving only as the mouse
 * moves) — and the pointer, eased after (`mouse`, a frame), pushes the bricks within `reach` of it
 * out from the gate's `heart` (behind it, so they come towards the viewer as well as apart) by
 * `push`, more for some bricks than others (± `wobble`, held still), turning them as they go (its
 * distances in the bricks' own size: `scale` 1): a displacement of 1 moves a brick `out` units.
 * Only above `mask` (world height: the bottom course stands on the ground, the next moves).
 * Every displacement eases in two stages, `follow` a frame; the ground's bounce `bounce`.
 */
const REST = {
  heart: new Vector3(0, 1.5, -2.2).multiplyScalar(GROW),
  push: 0.5,
  wobble: 0.3,
  scale: 1,
  reach: [1, 3],
  out: 2.25,
  mask: [0.45, 0.75],
  mouse: 0.05,
  follow: 0.06,
  bounce: 0.05,
};

/**
 * The intro on the bricks (grown with the gate — GROW): the bricks come in from the top down
 * behind a front sweeping from `from` (a little over the gate's top) to `to` (world height), lit
 * blue for `margin` behind it
 * and brighter still in its triangles (`triangles`: their tiling on the atlas, and how hard they light
 * up); the shader's `uIntroMaterialize` runs it (intro.js). The outline it draws first follows the
 * bricks' edges (brickEdges).
 */
const MATERIALIZE = { from: ARCH.top + 0.25, to: -0.4, margin: 1.5 * GROW, triangles: [5, 13] };

/**
 * The ideas' bricks (as the halves hang apart, each of a half's three ideas sits beside one of its
 * bricks — brick-world, HeroIdeas): one of a half's for each of its ideas, on the half's front
 * towards its own side as it hangs turned (its outward line facing the camera at least `facing`,
 * and out to the half's side at least `outward`), one at each of the `bands` — the height its
 * outward line points to — top down, in the order they come up, so the ideas read down their column.
 * Lit, a brick pops `out` of its half (a share of the radius) — no glow (`glow` 0: the user wants
 * the bricks plain), its face a touch brighter (`bright`) — easing `follow` of the way a frame.
 */
export const MARK = {
  facing: 0.2,
  outward: 0.2,
  bands: [0.5, 0.02, -0.42],
  out: 0.22,
  glow: 0,
  bright: 0.15,
  follow: 0.16,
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
 * The look: stone bricks in the night (the design team, 2026-12-18: "more depth — the brick
 * material, seams and soft shadows — so they don't look like clay"), light enough to stand out of
 * the dark land (the user, 2026-12-11: "don't make them fully dark… make them light so that they are
 * visible"), never blue ("my bricks are also looking like blue color. Don't want that"). `night`:
 * the key moonlight from the front left on their faces, the moon behind (planet/night.js MOON)
 * rimming their tops and backs, the sky and the ground's bounce; the stone's relief (`bump`, world
 * units), the joints' shade (`joint`: the faces' borders and the sides the next brick hides), the
 * sheen on their rounded edges. Each brick a shade of its own, `tone` either way. The stone
 * averages `mean` in linear light. Nothing on the gate glows — not at rest, not hovered (the user,
 * same day: "don't make them glow or some kind of border… just change their color"): a pushed brick
 * only catches more light. The intro's blue (`blue`), and the deeper blue the sphere's pushed bricks'
 * seams glow (`pushBlue`), no brick brighter than `ceiling` — under the bloom's threshold
 * (planet/post.js); and the sphere's studio, a key light from the upper left and a rim from behind
 * on the right (zerror_brick.py), the stone tinted `studio` in it
 */
const LOOK = {
  night: {
    keyDir: new Vector3(-0.38, 0.86, 0.3).normalize(),
    keyColor: [1.06, 1.07, 1.1],
    moonColor: [0.62, 0.64, 0.7],
    sky: [0.11, 0.115, 0.125],
    ground: [0.025, 0.025, 0.027],
  },
  bump: 0.03,
  joint: 0.24,
  sheen: 0.28,
  tone: 0.12,
  mean: 0.3,
  blue: [0.5, 0.7, 1.0],
  pushBlue: [0.03, 0.15, 0.6],
  studio: [1.05, 1.07, 1.15],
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
const _xAxis = new Vector3(1, 0, 0);
const _yAxis = new Vector3(0, 1, 0);
const _zAxis = new Vector3(0, 0, 1);

/**
 * The gate's bricks, from the ground up: pose, half-size, how far it's bent (1 / the radius it bends
 * round: the arch's), how deep in the wall it lies (`layer`: 0 its face, 1 its back), which way it's
 * towards in the gate's depth (1 its face, 0 through it, −1 its back) and whether it shows on the
 * gate's face. A brick's own x runs along it, y up it and z out of its outer face.
 */
function gateLayout() {
  const { length: L, height: H, width: W, joint: j } = BRICK;
  const half = new Vector3(L, H, W).multiplyScalar(0.5);
  const bricks = [];
  const add = (position, quaternion, toward, size = half, bend = 0) => {
    bricks.push({
      position,
      quaternion,
      half: size.clone(),
      bend,
      layer: toward < 0 ? 1 : 0,
      toward,
      face: toward >= 0,
    });
  };
  // Every brick's outer face to the front — the back ones' too, as a pushed front brick shows them
  // (the user, 2026-12-11). Across it: drawn end-on, its outer face to the front and as long as the
  // pier is deep — so its face shows the stone's outer face, as its neighbours' do
  const endOn = new Vector3(W, H, L).multiplyScalar(0.5);
  const depth = (W + j) / 2;

  // The piers, from the top down: two bricks along it, one at its face and one at its back, then two
  // across it side by side, their ends on its face — half and half — by turns
  for (const side of [-1, 1]) {
    for (let k = 0; k < GATE.courses; k++) {
      const y = (GATE.courses - 1 - k) * (H + j) + H / 2;
      const x = side * (ARCH.inner + L / 2);
      if (k % 2 === 0) {
        add(new Vector3(x, y, depth), new Quaternion(), 1);
        add(new Vector3(x, y, -depth), new Quaternion(), -1);
        continue;
      }
      add(new Vector3(side * (ARCH.inner + L - W / 2), y, 0), new Quaternion(), 0, endOn);
      add(new Vector3(side * (ARCH.inner + W / 2), y, 0), new Quaternion(), 0, endOn);
    }
  }

  // The arch, a bed joint over the piers: two rings of bricks bent round it — each its length along
  // the ring, its height out from the ring's centre, its ends square to
  // it — the inner ring GATE.inner bricks, the outer as many as fit a brick and a joint apart; two
  // deep, as the piers are, both facing the front
  for (let ring = 0; ring < 2; ring++) {
    const r = ARCH.inner + ring * (H + j) + H / 2;
    const n = ring === 0 ? GATE.inner : Math.round((Math.PI * r) / (L + j));
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * (i + 0.5)) / n;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      for (const facing of [1, -1]) {
        _m.makeBasis(_v.set(sa, -ca, 0), _v2.set(ca, sa, 0), _zAxis);
        add(
          new Vector3(r * ca, ARCH.spring + r * sa, facing * depth),
          new Quaternion().setFromRotationMatrix(_m),
          facing,
          new Vector3((Math.PI * r) / n - j, H, W).multiplyScalar(0.5),
          1 / r,
        );
      }
    }
  }
  return bricks;
}

/**
 * A point of a brick (in its half-size units) bent round a circle `bend` (1 / its radius) below
 * it, as the arch's are — its length along the circle, its height out from it. The shader's
 * bendBrick, for the outline.
 */
function bendPoint(point, half, bend) {
  if (Math.abs(bend) < 1e-4) return point;
  const theta = point.x * half.x * bend;
  const rho = 1 / bend + point.y * half.y;
  return point.set((rho * Math.sin(theta)) / half.x, (rho * Math.cos(theta) - 1 / bend) / half.y, point.z);
}

/** The shader's side of bendPoint: a brick's point and its normal (in its own frame, unscaled), bent (scale: its half-size) */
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
 * its right's to the development half (by how far left they are, half the gate to each — the
 * keystones split between them), each to the place most like its place in the gate — its height to
 * the half's height, its distance from the middle to the half's, the gate's face to the half's front
 * — so the gate comes apart into the fronts of the halves without bricks crossing. The places left
 * over are the bricks' that sweep in to complete the halves.
 */
function assignSlots(gate, slots, random) {
  const design = slots.filter((slot) => slot.design);
  const development = slots.filter((slot) => !slot.design);
  const byX = gate.map((brick, i) => ({ brick, i, x: brick.position.x + (random() - 0.5) * 1e-3 }));
  byX.sort((a, b) => a.x - b.x);
  const top = Math.max(...gate.map((brick) => brick.position.y));
  const wide = Math.max(...gate.map((brick) => Math.abs(brick.position.x)));
  const result = new Array(gate.length);
  const leftCount = Math.floor(gate.length / 2);
  for (const [pool, picks, side] of [
    [design, byX.slice(0, leftCount), -1],
    [development, byX.slice(leftCount), 1],
  ]) {
    // Where each brick would be on its half: the gate's half (a rectangle) onto a half ball
    const wants = picks.map(({ brick }) => {
      const v = MathUtils.clamp((brick.position.y / top) * 2 - 1, -1, 1);
      const u = MathUtils.clamp((side * brick.position.x) / wide, 0, 1) * Math.sqrt(1 - v * v) * 0.98;
      const w = Math.sqrt(Math.max(0, 1 - u * u - v * v)) * brick.toward;
      return new Vector3(side * u, v, w).normalize();
    });
    // Greedy, then pairs swapped while that brings them nearer
    const order = new Array(picks.length);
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

/**
 * The sphere's slots, in its own frame: masonry on a ball — courses of BRICK, as many to a course
 * as fit a brick and a joint apart, each course half a brick on from the one below — tilted, design
 * on the left
 */
function sphereLayout() {
  const R = SPHERE.radius;
  const { length: L, width: W, height: H, joint: j } = BRICK;
  const tilt = new Matrix4().makeRotationFromEuler(
    new Euler(MathUtils.degToRad(SPHERE.tilt[0]), MathUtils.degToRad(SPHERE.tilt[1]), 0, "ZYX"),
  );
  const tiltQ = new Quaternion().setFromRotationMatrix(tilt);
  const rows = Math.floor((Math.PI * R) / (H + j));
  const slots = [];
  for (let i = 0; i <= rows; i++) {
    const phi = -Math.PI / 2 + ((i + 0.5) * Math.PI) / (rows + 1);
    const circ = 2 * Math.PI * R * Math.cos(phi);
    const n = Math.max(1, Math.floor(circ / (L + j)));
    const offset = i % 2 ? 0.5 : 0;
    for (let k = 0; k < n; k++) {
      const th = (2 * Math.PI * (k + offset)) / n;
      const out = new Vector3(Math.cos(phi) * Math.sin(th), Math.sin(phi), Math.cos(phi) * Math.cos(th));
      const east = new Vector3(Math.cos(th), 0, -Math.sin(th));
      const north = new Vector3().crossVectors(out, east);
      _m.makeBasis(east, north, out);
      const quaternion = new Quaternion().setFromRotationMatrix(_m).premultiply(tiltQ);
      const position = out
        .clone()
        .multiplyScalar(R - W / 2)
        .applyQuaternion(tiltQ);
      const teeth = SPHERE.teeth * R;
      const design = position.x < -teeth ? true : position.x > teeth ? false : i % 2 === 1;
      // A brick, shorter only where a course is too short for a whole one (at the poles)
      const half = new Vector3(Math.min(L, circ / n - j), H, W).multiplyScalar(0.5);
      slots.push({
        position,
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
 * The bricks' shapes (made here, makeShapes): `count` of them, each a rounded box with its own wear —
 * in unit half-extents (x along it, y up, z out of its outer face), as a brick's instance scales it
 * to its half-size. `bevel`: how round its edges are, a share of each half-extent (so a lying brick's
 * are all about 4 cm round); `cells`: how many faces across a face's flat middle, along x, y, z;
 * `wear` (world units) of soft hollows over its faces and `chip` out of its edges, the bigger bites
 * where `chips` of its edge's noise rises over it; `tile` units of brick to a repeat of the stone
 * texture. Measured on a lying brick (`nominal`, BRICK's half-size), so the wear is as deep on every
 * one
 */
const SHAPES = {
  count: 6,
  bevel: [0.05, 0.1, 0.1],
  cells: [14, 6, 6],
  wear: 0.012,
  chip: 0.03,
  chips: 0.35,
  tile: 1.6,
  nominal: new Vector3(BRICK.length, BRICK.height, BRICK.width).multiplyScalar(0.5),
};

/**
 * One brick's shape: its six faces, each a grid crowded towards its edges (where it rounds over),
 * rounded (the box's surface pushed onto its inner box grown back out by the bevel), worn by `noise`,
 * its normals smoothed across the faces' seams. Each vertex carries `emission`: how near a face's
 * border it is — 1 there and on the sides, the outer face's middle `0.55` — for the joints' shade
 * and the blue its seams glow when it's pushed
 */
function makeShape(noise, offset) {
  const { bevel, cells, wear, chip, chips, tile, nominal } = SHAPES;
  // A face's lines along one axis: the edge, half the bevel in, the bevel's end, then its flat middle
  const lines = (axis) => {
    const r = bevel[axis];
    const flat = Array.from({ length: cells[axis] + 1 }, (_, i) => -1 + r + ((2 - 2 * r) * i) / cells[axis]);
    return [-1, -1 + r / 2, ...flat, 1 - r / 2, 1];
  };
  const faces = [
    // [normal axis, sign, u axis, v axis]
    [2, 1, 0, 1],
    [2, -1, 0, 1],
    [1, 1, 0, 2],
    [1, -1, 0, 2],
    [0, 1, 2, 1],
    [0, -1, 2, 1],
  ];
  const positions = [];
  const uvs = [];
  const emission = [];
  const index = [];
  const p = new Vector3();
  const q = new Vector3();
  const n = new Vector3();
  const world = new Vector3();
  for (const [axis, sign, ua, va] of faces) {
    const us = lines(ua);
    const vs = lines(va);
    const first = positions.length / 3;
    for (const v of vs) {
      for (const u of us) {
        p.setComponent(axis, sign).setComponent(ua, u).setComponent(va, v);
        // Rounded: onto the inner box, then back out along the way it lies from it, as far as the bevel
        q.set(
          MathUtils.clamp(p.x, -1 + bevel[0], 1 - bevel[0]),
          MathUtils.clamp(p.y, -1 + bevel[1], 1 - bevel[1]),
          MathUtils.clamp(p.z, -1 + bevel[2], 1 - bevel[2]),
        );
        n.set((p.x - q.x) / bevel[0], (p.y - q.y) / bevel[1], (p.z - q.z) / bevel[2]).normalize();
        p.set(q.x + n.x * bevel[0], q.y + n.y * bevel[1], q.z + n.z * bevel[2]);
        // Worn: soft hollows all over, bigger bites out of its edges — measured in the world
        world.copy(p).multiply(nominal);
        // How far in from the face's border, in the world: 1 there, 0 well inside
        const border = Math.min((1 - Math.abs(u)) * nominal.getComponent(ua), (1 - Math.abs(v)) * nominal.getComponent(va));
        const edge = 1 - MathUtils.smoothstep(border, 0, 0.09);
        const hollow = wear * (0.5 + 0.5 * noise(world.x * 4.5 + offset, world.y * 4.5, world.z * 4.5));
        const bite = chip * edge * Math.max(0, noise(world.x * 7 + offset, world.y * 7 + 3.1, world.z * 7) - chips) / (1 - chips);
        // In along the surface's normal (in the world, so the stretch is undone)
        n.divide(nominal).normalize();
        world.addScaledVector(n, -(hollow + bite));
        p.copy(world).divide(nominal);
        positions.push(p.x, p.y, p.z);
        // The stone texture laid flat on the face, a unit of it to `tile` of brick; each shape its own part
        uvs.push(
          (sign * (ua === 2 ? -1 : 1) * world.getComponent(ua)) / tile + offset * 0.37,
          (world.getComponent(va) * (va === 2 ? sign : 1)) / tile + offset * 0.61,
        );
        emission.push(axis === 2 && sign > 0 ? 0.55 + 0.45 * edge : 0.8 + 0.2 * edge);
      }
    }
    // Wound so each face faces out: u × v points along +axis when va follows ua round x → y → z
    const outward = sign * ((va - ua + 3) % 3 === 1 ? 1 : -1) > 0;
    const nu = us.length;
    for (let j = 0; j < vs.length - 1; j++) {
      for (let i = 0; i < nu - 1; i++) {
        const a = first + j * nu + i;
        const b = a + 1;
        const c = a + nu;
        const d = c + 1;
        if (outward) index.push(a, b, d, a, d, c);
        else index.push(a, d, b, a, c, d);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  geometry.setAttribute("emission", new BufferAttribute(new Float32Array(emission), 1));
  geometry.setIndex(index);
  smoothNormals(geometry);
  return geometry;
}

/** Normals smoothed over every face meeting at a point — across the faces' seams too, where the same point is in two grids */
function smoothNormals(geometry) {
  geometry.computeVertexNormals();
  const position = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  const key = (i) =>
    `${Math.round(position.getX(i) * 1e4)},${Math.round(position.getY(i) * 1e4)},${Math.round(position.getZ(i) * 1e4)}`;
  const sums = new Map();
  for (let i = 0; i < position.count; i++) {
    const k = key(i);
    const sum = sums.get(k) ?? new Vector3();
    sums.set(k, sum.add(_v.fromBufferAttribute(normal, i)));
  }
  for (let i = 0; i < position.count; i++) {
    const sum = sums.get(key(i));
    _v.copy(sum).normalize();
    normal.setXYZ(i, _v.x, _v.y, _v.z);
  }
  normal.needsUpdate = true;
}

/** Every brick shape (SHAPES), each worn its own way */
function makeShapes() {
  const noise = createNoise3D(17);
  return Array.from({ length: SHAPES.count }, (_, shape) => makeShape(noise, shape * 9.7));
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

/** Should the stone not load: a plain grey, flat */
function plainStone() {
  const texture = new DataTexture(new Uint8Array([150, 151, 156, 128]), 1, 1, RGBAFormat);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/** The bricks' shapes, made here, and their stone (STONE_URL: its colour, and its height in alpha) */
async function loadBricks(anisotropy) {
  const geometries = makeShapes();
  try {
    const stone = await new TextureLoader().loadAsync(STONE_URL);
    stone.colorSpace = SRGBColorSpace;
    stone.wrapS = stone.wrapT = RepeatWrapping;
    stone.anisotropy = anisotropy;
    return { geometries, textures: [stone] };
  } catch (error) {
    console.warn("The hero's stone could not load:", error);
    return { geometries, textures: [plainStone()] };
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
 * The bricks' shader, instanced: the stone (its colour, its relief tipping the normal) lit by the
 * night (LOOK.night) — catching more light as a brick is pushed out (aLook.y) — the joints in shade,
 * and the crystals' blue light on the bricks near them, faded with the planet (uWorld). Then the
 * story's own: in the sphere's studio (uStudio) its key and rim light shape each brick, a half's seams
 * glowing blue while its bricks are pushed (aLook.x: a story brick), the sphere's hover dimming the
 * other half (aLook.z). And the intro (MATERIALIZE): nothing ahead of its front, its blue behind it —
 * added last, over everything, and left bright enough to glow in the hero's bloom.
 */
function createMaterial(uniforms) {
  return new ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute float emission;
      attribute float aTone;
      attribute vec4 aLook; // x: the story's half (1 design's white, −1 development's faded blue), y: pushed out, z: brightness, w: the ground's bounce

      varying vec2 vUv;
      varying vec3 vPos;
      varying vec3 vNormal;
      varying float vEmission;
      varying float vTone;
      varying vec4 vLook;

      ${glslBend}

      void main() {
        vUv = uv;
        vEmission = emission;
        vTone = aTone;
        vLook = aLook;
        // The instance's scale is its half-size; an arch's brick bends round the arch
        vec3 scale = max(vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)), vec3(1e-4));
        vec3 shapedNormal = normal;
        vec3 shaped = bendBrick(position, scale, shapedNormal);
        vec4 world = modelMatrix * instanceMatrix * vec4(shaped, 1.0);
        vPos = world.xyz;
        // The normal through the brick's turn, its stretch undone
        vec3 n = mat3(modelMatrix) * mat3(instanceMatrix) * (shapedNormal / (scale * scale));
        vNormal = dot(n, n) > 0.0 ? normalize(n) : vec3(0.0, 0.0, 1.0);
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tMap;
      uniform float uTime;
      uniform float uWorld;
      uniform float uStudio;
      uniform vec3 uBlue;
      uniform vec3 uPushBlue;
      uniform vec3 uRim;
      uniform vec3 uWhite;
      uniform float uCeiling;
      uniform vec3 uKey;
      uniform vec4 uCrystals[3];
      uniform vec3 uCrystalColor;
      uniform float uIntroMaterialize;
      uniform sampler2D tTriangles;
      // The night on the gate (LOOK.night): the key moonlight on its faces, the moon behind rimming
      // its tops and backs, the sky and the ground's bounce; the stone's bump, the joints' shade
      uniform vec3 uKeyDir;
      uniform vec3 uKeyColor;
      uniform vec3 uMoonDir;
      uniform vec3 uMoonColor;
      uniform vec3 uSkyColor;
      uniform vec3 uGroundColor;
      uniform float uBump;
      uniform float uJoint;
      uniform float uSheen;

      varying vec2 vUv;
      varying vec3 vPos;
      varying vec3 vNormal;
      varying float vEmission;
      varying float vTone;
      varying vec4 vLook;

      ${glslMaterialize}

      // The stone's relief on the surface: its height's slope across the screen tips the normal
      // (three.js's perturbNormalArb), where the derivatives allow
      vec3 bumped(vec3 n, vec3 position, float height) {
        vec3 dpx = dFdx(position);
        vec3 dpy = dFdy(position);
        float dhx = dFdx(height);
        float dhy = dFdy(height);
        vec3 r1 = cross(dpy, n);
        vec3 r2 = cross(n, dpx);
        float det = dot(dpx, r1);
        if (abs(det) < 1e-10) return n;
        vec3 grad = sign(det) * (dhx * r1 + dhy * r2);
        vec3 tipped = abs(det) * n - grad;
        return dot(tipped, tipped) > 1e-20 ? normalize(tipped) : n;
      }

      void main() {
        // The intro: nothing ahead of its front; behind it the blue, brighter in its triangles
        float introEmissive = 0.0;
        if (uIntroMaterialize < 1.0) {
          introEmissive = introCover(vPos.y);
          if (introEmissive > 0.9999) discard;
          float triangles = texture2D(tTriangles, vUv * ${toGlsl(MATERIALIZE.triangles[0])}).r;
          introEmissive += clamp(introEmissive * triangles * ${toGlsl(MATERIALIZE.triangles[1])}, 0.0, 1.0);
        }

        float pushed = clamp(vLook.y, 0.0, 1.0);

        // The stone: its colour (each brick its own shade, vTone) and its relief
        vec4 stone = texture2D(tMap, vUv);
        vec3 map = stone.rgb;
        vec3 albedo = map * vTone;
        vec3 n = bumped(normalize(vNormal), vPos, stone.a * uBump);

        // Lit by the night: the key on its faces, the moon behind on its tops, sides and backs, the
        // sky above and the ground's bounce below; the joints — the faces' borders and the sides
        // the next brick hides — in shade, so each brick stands out of its neighbours; a soft
        // sheen where its rounded edges turn to the key
        vec3 view = normalize(cameraPosition - vPos);
        float joint = mix(1.0, uJoint, smoothstep(0.62, 1.0, vEmission));
        vec3 diffuse = uKeyColor * max(dot(n, uKeyDir), 0.0);
        diffuse += uMoonColor * max(dot(n, uMoonDir), 0.0);
        diffuse += mix(uGroundColor, uSkyColor, 0.5 + 0.5 * n.y);
        float sheen = pow(max(dot(n, normalize(uKeyDir + view)), 0.0), 28.0) * uSheen;
        vec3 color = albedo * diffuse * joint + uKeyColor * sheen * joint;
        // Pushed out of the wall it catches more of the light (the user, 2026-12-11: never a glow)
        color = mix(color, color * 1.45 + albedo * 0.06, clamp(5.0 * pushed, 0.0, 1.0));

        // The crystals' blue on the bricks near them
        for (int i = 0; i < 3; i++) {
          vec3 d = uCrystals[i].xyz - vPos;
          color += uCrystalColor * uCrystals[i].w / (1.0 + dot(d, d) * 6.0) * uWorld;
        }

        // The sphere's studio: its key from the upper left, its rim from behind — in place of the
        // night once the planet has gone (uWhite: its stone's tint, uStudio of it)
        float key = max(dot(n, uKey), 0.0);
        float rim = pow(max(dot(n, uRim), 0.0), 2.0);
        vec3 studio = albedo * uWhite * (0.4 + 0.9 * key + 0.55 * rim) * joint + uKeyColor * sheen * joint * 0.5;
        color = mix(color, studio, uStudio);

        // The story's halves: the gate's stone, both of them (the user, 2026-12-11: no white half,
        // no faded-blue one) — their seams lit blue while a brick's pushed (leaving the gate, a
        // half's hover, the seal), none of it bright enough to glow; the sphere's hover dims the
        // other half
        float story = clamp(abs(vLook.x), 0.0, 1.0);
        vec3 seams = pow(vEmission, 6.0) * pushed * uPushBlue;
        color = mix(color, min(color + seams, vec3(uCeiling)), story);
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
 * The bricks, and their story. Their meshes go into `group` once their stone has loaded
 * (`ready`), with the plexus over the gate's pushed bricks (plexus.js; `onPoint` hears each brick
 * that joins it). A brick of a half stands for each of its ideas, `points` ([{ half }], MARK).
 * `update(state)` places every brick for the story's `progress`, the time and the pointer, then
 * writes the instances — and says whether the plexus is showing, and where each point's brick is
 * (`anchors`: its outer face, in the world). `pickHalf(ray)` tells which half of the sphere a ray
 * hits, for its hover cards; `halfCentre(name, out)` where a half's centre is now.
 */
export function createBricks({ anisotropy = 1, onPoint, points = [] } = {}) {
  const random = seededRandom(5);
  const gate = gateLayout();
  const slots = sphereLayout();

  // The gate's left half goes to the front of the design half, its right to the development half's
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
  const lastLayer = Math.max(1, ...gate.map((brick) => brick.layer));
  const bricks = gate.map((brick, i) => {
    const slot = places[i];
    const wave = 1 - brick.position.y / height + (random() - 0.5) * 0.05;
    const order = MathUtils.clamp(wave * (1 - FLIGHT.layer) + (brick.layer / lastLayer) * FLIGHT.layer, 0, 1);
    const start = STORY.lift[0] + (STORY.lift[1] - STORY.lift[0]) * order;
    return {
      kind: "gate",
      gate: brick,
      slot,
      design: slot.design,
      order,
      flight: [start, start + STORY.liftFor],
      ...common(slot),
    };
  });

  // The bricks that complete the halves: they sweep in round each half's axis, from the bottom
  // round the back, over the top and down the front — the same way round for both
  const taken = new Set(places);
  for (const slot of slots) {
    if (taken.has(slot)) continue;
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

  // Each brick's way into the one sphere (WIND): when it leaves its half — at random, both halves'
  // bricks mixed, so the sphere fills from both sides at once
  const leave = seededRandom(WIND.seed);
  for (const brick of bricks) {
    const start = leave() * (1 - WIND.flight);
    brick.close = [closeAt(start), closeAt(start + WIND.flight)];
  }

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
    uTime: { value: 0 },
    uWorld: { value: 1 },
    uStudio: { value: 0 },
    uBlue: { value: new Vector3(...LOOK.blue) },
    uPushBlue: { value: new Vector3(...LOOK.pushBlue) },
    uWhite: { value: new Vector3(...LOOK.studio) },
    uCeiling: { value: LOOK.ceiling },
    uKey: { value: LOOK.key.clone() },
    uRim: { value: LOOK.rim.clone() },
    uCrystals: { value: [new Vector4(), new Vector4(), new Vector4()] },
    uCrystalColor: { value: new Vector3() },
    uIntroMaterialize: { value: 1 },
    tTriangles: { value: null },
    uKeyDir: { value: LOOK.night.keyDir.clone() },
    uKeyColor: { value: new Vector3(...LOOK.night.keyColor) },
    uMoonDir: { value: MOON.clone() },
    uMoonColor: { value: new Vector3(...LOOK.night.moonColor) },
    uSkyColor: { value: new Vector3(...LOOK.night.sky) },
    uGroundColor: { value: new Vector3(...LOOK.night.ground) },
    uBump: { value: LOOK.bump },
    uJoint: { value: LOOK.joint },
    uSheen: { value: LOOK.sheen },
  };
  const material = createMaterial(uniforms);
  const depthMaterial = createDepthMaterial(uniforms);
  const group = new Group();
  const gateBricks = bricks.filter((brick) => brick.kind === "gate");

  // The plexus over the gate's pushed bricks: each gate brick's mark — where it is, where it
  // belongs, the way it leaves the wall, how far out it's been pushed — the ones on its face joining it
  const plexus = createPlexus({ onPoint });
  group.add(...plexus.objects);
  for (const brick of gateBricks) {
    brick.mark = {
      now: brick.gate.position.clone(),
      rest: brick.gate.position,
      out: brick.gate.position.clone().sub(REST.heart).normalize(),
      displacement: 0,
    };
  }
  const marks = gateBricks.filter((brick) => brick.gate.face).map((brick) => brick.mark);

  // Each brick one of the shapes, and its place among that shape's instances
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
    [uniforms.tMap.value] = textures;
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
      // Each shape a shade of its own, LOOK.tone either way
      const tone = 1 + LOOK.tone * (2 * ((shape * 0.618034) % 1) - 1);
      geometry.setAttribute(
        "aTone",
        new BufferAttribute(new Float32Array(geometry.attributes.position.count).fill(tone), 1),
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

  // The pointer on the gate's plane, eased after the real one, and how
  // strongly it pushes — easing in and out as it comes and goes; and how far the intro has let the
  // gate's motion in yet (the plexus waits for all of it)
  const mouse = new Vector3();
  let mouseStrength = 0;
  let introIn = 1;

  // The sphere's turn: on its own (SPIN) once it's one — or the pointer's, dragging it — and how
  // far it's tipped; before it's one, back home, so the halves part where they met
  let spin = 0;
  let spinSpeed = 0;
  let tilt = 0;
  const ballQuat = new Quaternion();

  // The two halves: where each is (from the sphere's centre) and how it's turned; the sphere their
  // bricks fly into (WIND); and how much it gives as it locks, when it
  // last locked, and whether it's locked now
  const halves = {
    design: { offset: new Vector3(), quaternion: new Quaternion() },
    development: { offset: new Vector3(), quaternion: new Quaternion() },
  };
  const whole = { offset: new Vector3(), quaternion: new Quaternion() };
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
  const size = new Vector3();

  /**
   * Where a brick's place is now: its place in its half — the halves apart, turned and drifting —
   * or (`pose`: `whole`) in the sphere their bricks fly into; forward while its half is hovered;
   * all of it turned with the ball. Its outward line too, for a brick coming in to dock. A brick
   * sweeping in is still `around` radians back round its half's axis and `away` times as far out.
   */
  function slotPose(
    brick,
    out,
    outQuat,
    outNormal,
    around = 0,
    away = 1,
    pose = brick.design ? halves.design : halves.development,
  ) {
    const { slot } = brick;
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
   * The gate's motion: the pointer's push (fading as the story starts, `rest`) and the
   * gate's own breath out (`exhale`) become a displacement (eased twice), which moves the brick out
   * from the gate's heart and turns it. Returns it.
   */
  function restPose(brick, frames, rest, exhale = 0) {
    const { gate, rand } = brick;
    // The pointer's push: full within reach[0] of it, none beyond reach[1] — more for some bricks
    // than others, by the wobble held still (with no time in it, nothing moves unless the pointer does)
    const wobble = Math.sin(rand[0] * 12.342) * rand[1];
    const distance = _v.copy(gate.position).sub(mouse).length() / REST.scale;
    const pushed = (1 - smooth(REST.reach[0], REST.reach[1], distance)) * (REST.push + REST.wobble * wobble);
    // Every brick, the ones behind the face too (the user, 2026-12-11: "backside bricks… should also move")
    let displacement = pushed * mouseStrength * rest;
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
   * Writes a brick's pose, size (its half-size × `grown`: a brick sweeping in grows as it comes),
   * bend and look (`tone`: its half's colour, design's 1, development's −1) into its shape's instances
   */
  function write(brick, grown, bend, tone, pushed, bright = 1) {
    const mesh = meshes[brick.shape];
    if (!mesh) return;
    _m.compose(position, quaternion, size.copy(half).multiplyScalar(Math.max(grown, 1e-4)));
    mesh.setMatrixAt(brick.index, _m);
    mesh.geometry.attributes.aBend.setX(brick.index, bend);
    mesh.geometry.attributes.aLook.setXYZW(brick.index, tone, pushed, brick.dim * bright, brick.bounce[1]);
  }

  /**
   * Places every brick for the story's `progress`, the time and the pointer, and writes them. While
   * the sphere is dragged, `drag` is how far the pointer has turned it since the last frame (`yaw`,
   * radians) and how far it tips it (`pitch`). `intro` is how far the intro has let the gate's
   * motion in (0–1; the plexus waits for all of it). `lit` says which ideas
   * show (by index) — their bricks light up. `split`: whether the halves hang the wider apart (HALVES.wide).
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
    split = true,
    intro = 1,
    lit = [],
    camera,
    viewport,
    pixelRatio,
  }) {
    uniforms.uTime.value = time;
    introIn = intro;

    // The pointer, eased after (and its strength easing in and out as it comes and goes)
    if (pointer) mouse.lerp(_v.set(pointer.x, pointer.y, 0), 1 - Math.pow(1 - REST.mouse, frames));
    mouseStrength = lerpFPS(mouseStrength, pointer ? pointer.strength : 0, REST.mouse, frames);

    // The ball's turn: none while the third caption reads under it (one → spin: it eases to a
    // stop), then its own slow spin, paused while a half is hovered. Dragged, it turns with the
    // pointer (keeping its speed) and tips with it; let go, it coasts on back into its own spin (or
    // to a stop) and rights itself. Before it's one it turns back home, so the halves part where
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
      const spinTo = p >= STORY.spin && !hoverHalf && !still ? (Math.PI * 2) / SPIN.period : 0;
      spinSpeed = still ? 0 : lerpFPS(spinSpeed, spinTo, SPIN.ease, frames);
      spin += spinSpeed * seconds;
      tilt = still ? 0 : lerpFPS(tilt, 0, SPIN.right, frames);
    }
    ballQuat.setFromAxisAngle(_xAxis, tilt).multiply(_q.setFromAxisAngle(_yAxis, spin));

    // The halves hang apart — turned to show their hollows, drifting — while their bricks leave them
    // one by one (WIND); any nearer the middle than `clear` (phones) move out to it as the close
    // begins, so the sphere forming between them has its room
    const wide = split ? 1 : 0;
    const clear = SPHERE.radius * HALVES.clear;
    const opening = ease(smooth(closeAt(0), closeAt(WIND.flight), p));
    for (const [name, side] of [
      ["design", -1],
      ["development", 1],
    ]) {
      const pose = halves[name];
      const drift = still ? 0 : HALVES.bob * Math.sin(time * 0.9 + side * 1.3);
      const reach = (HALVES.gap + HALVES.wide * wide) * spread;
      pose.offset.set(side * (reach + Math.max(0, clear - reach) * opening), drift, 0);
      pose.quaternion.setFromAxisAngle(_yAxis, side * HALVES.turn);
    }
    // Locked, its last brick in: the flash runs down the seam and the sphere gives a little — each
    // time it's whole (not on arriving at a page already scrolled there, nor with reduced motion)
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
      let grown = 1;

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
      if (brick.kind === "gate" && p < start) {
        // In the gate: the pointer's push, then its breath out — a wave down from the keystone
        const wave = brick.order * 0.025;
        const exhale = smooth(STORY.exhale[0] + wave, STORY.exhale[1] + wave, p);
        pushed = restPose(brick, frames, rest, exhale);
        tone = 0;
        bend = brick.gate.bend;
      } else if (brick.kind === "gate" && p < end) {
        // Leaving the gate: on out the way it breathed, round and in to its place along the place's
        // outward line — a flip on the way that's undone by the time it lands — an arch's brick
        // straightening, its seams' light giving way to its half's colour
        const t = ease((p - start) / (end - start));
        const d = restPose(brick, frames, 0, 1);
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
      } else if (brick.kind === "join" && p < end) {
        // Completing its half: sweeping in round the half's axis and down to its place, growing
        const t = p <= start ? 0 : ease((p - start) / (end - start));
        slotPose(brick, position, quaternion, null, FLIGHT.sweep * (1 - t), 1 + FLIGHT.sweepOut * (1 - t) ** 2);
        quaternion.multiply(_q.setFromAxisAngle(brick.flipAxis, brick.flipBy * 0.6 * Math.sin(Math.PI * t)));
        half.copy(slot.half);
        grown = smooth(0, 0.35, t);
      } else if (p >= brick.close[0] && p < brick.close[1]) {
        // Into the sphere (WIND): out of its half through the half's open face, then round to its
        // place in the sphere, in along the place's outward line —
        // tumbling on the way, the tumble undone by the time it lands
        const t = ease((p - brick.close[0]) / (brick.close[1] - brick.close[0]));
        slotPose(brick, from, fromQuat, null);
        slotPose(brick, to, toQuat, toNormal, 0, 1, whole);
        halfCentre(brick.design ? "design" : "development", lift);
        dock.copy(to).addScaledVector(toNormal, WIND.dock * SPHERE.radius);
        bezier(position, from, lift, dock, to, t);
        quaternion
          .slerpQuaternions(fromQuat, toQuat, smooth(0.1, 0.9, t))
          .multiply(_q.setFromAxisAngle(brick.flipAxis, brick.flipBy * Math.sin(Math.PI * t)));
        half.copy(slot.half);
      } else {
        // In its half — or, its flight done, in the sphere; an idea's brick says where it is
        const marked = brick.point !== undefined;
        slotPose(brick, position, quaternion, marked ? toNormal : null, 0, 1, p < brick.close[0] ? undefined : whole);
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

      write(brick, grown, bend, tone, pushed, bright);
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
      active: !fallen && rest > 0.5 && mouseStrength > 0.05 && introIn >= 1,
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
    const standing = gateBricks.filter((brick) => brick.gate.face);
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
