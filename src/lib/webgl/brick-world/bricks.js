import {
  BoxGeometry,
  DynamicDrawUsage,
  Euler,
  InstancedBufferAttribute,
  InstancedMesh,
  MathUtils,
  Matrix4,
  MeshDepthMaterial,
  MeshStandardMaterial,
  Quaternion,
  RGBADepthPacking,
  Vector3,
} from "three";
import { glslSimplexNoise3D } from "@/lib/webgl/glsl";
import { seededRandom } from "@/lib/webgl/noise";

/*
 * Every brick of the Home hero — the gate's and the sphere's — as one instanced mesh of rounded
 * boxes, so a brick can change size on its way from the gate to the sphere.
 *
 * The gate is the designer's (assets/home/01-hero/options/portal/portal13.py): two piers of real
 * masonry, a full and a half brick per course, alternating, and three rings of voussoirs above.
 * The sphere is chapter 02's (assets/home/02-why/sphere_story.py): igloo masonry on a ball, tilted,
 * white glowing bricks (design) on its left, grey stone (development) on its right, interlocking
 * down the middle. The gate's left half becomes the sphere's design half, its right half the
 * development half, and the sphere's other bricks drift in from all around (STORY).
 */

/** The gate, in the script's numbers: brick unit, seam, opening's half-width, springing height, depth */
const GATE = { u: 0.17, seam: 0.13, opening: 0.78, springing: 2.25, depth: 3, bevel: 0.022 };

/** The sphere: its radius here, and the script's (radius 10) bricks, seam and tilt (degrees) */
const SPHERE = { radius: 1.25, scriptRadius: 10, brick: [3, 1.55, 1.2], seam: 0.22, tilt: [18, -24], pillow: 0.55 };

/**
 * The scroll story (0–1 across the pinned hero, storyboard docs/home-r83-storyboard.md): bricks
 * start to fall top first over `fall` and take `fallFor` to land in their cluster; the clusters
 * gather into a loose ball over `gather` (each brick `gatherFor`), the sphere's other bricks
 * arriving over `arrive`; the ball wraps tight over `wrap`, and is one from `one`.
 */
export const STORY = {
  fall: [0.09, 0.3],
  fallFor: 0.13,
  gather: [0.53, 0.6],
  gatherFor: 0.09,
  arrive: [0.52, 0.62],
  arriveFor: 0.1,
  wrap: [0.64, 0.82],
  one: 0.82,
};

/** Where the story plays: the clusters' and the sphere's centre, and the clusters' spread */
export const STAGE = { center: new Vector3(0, -1.4, 3.0), clusterSpread: 2.3 };

/**
 * At rest (Igloo's igloo, Igloo.js): every brick breathes out and in along its face (`breath`
 * units, each on its own `period` seconds); the pointer lifts the bricks within `reach` of it out
 * by up to `lift` with a wobble and lights them white, and they settle back (`follow`, the Igloo's
 * double-smoothed 0.05–0.06 a frame — about 600 ms)
 */
const REST = { breath: 0.012, period: [6, 8], reach: [0.28, 0.72], lift: 0.3, follow: 0.055 };

/** The sphere's hover (docs: 4% of the radius forward over 300 ms; the other half dims to 45%) */
const HOVER = { forward: 0.04, dim: 0.45, follow: 0.14 };

/** One turn of the finished sphere, in seconds */
const SPIN_PERIOD = 25;

const smooth = (a, b, x) => MathUtils.smoothstep(x, a, b);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerpFPS = (from, to, amount, frames) => from + (to - from) * (1 - Math.pow(1 - amount, frames));

const _v = new Vector3();
const _v2 = new Vector3();
const _q = new Quaternion();
const _q2 = new Quaternion();
const _m = new Matrix4();
const _e = new Euler();
const _scale = new Vector3(1, 1, 1);
const _yAxis = new Vector3(0, 1, 0);

/** The gate's bricks, from the ground up: pose, half-size, the way its face points (out) */
function gateLayout(random) {
  const { u, opening: RI, springing: HS } = GATE;
  const G = GATE.seam * u;
  const T = 3 * u;
  const D = GATE.depth * u;
  const bricks = [];

  // Piers: real masonry, a full and a half brick per course, alternating sides
  for (const side of [-1, 1]) {
    const left = side * (RI + T / 2) - T / 2;
    for (let k = 0; k < Math.floor(HS / u); k++) {
      const y = k * u + u / 2;
      const parts =
        k % 2 === 0
          ? [
              [0, 2 * u],
              [2 * u, 3 * u],
            ]
          : [
              [0, u],
              [u, 3 * u],
            ];
      for (const [a0, a1] of parts) {
        const position = new Vector3(left + (a0 + a1) / 2, y, (random() - 0.5) * 0.02);
        _e.set((random() - 0.5) * 0.06, (random() - 0.5) * 0.06, (random() - 0.5) * 0.06);
        bricks.push({
          position,
          quaternion: new Quaternion().setFromEuler(_e),
          half: new Vector3((a1 - a0) / 2 - G / 2, u / 2 - G / 2, D / 2 - G / 2),
          out: new Vector3(Math.sign(position.x) * 0.55, 0.1, 1).normalize(),
        });
      }
    }
  }

  // The arch: three rings of voussoirs, each turned to its place on the ring
  for (let ring = 0; ring < 3; ring++) {
    const r = RI + ring * u + u / 2;
    const n = Math.round((Math.PI * r) / (u * 1.15));
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * (i + 0.5)) / n;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      // Length along the ring, thickness out from its centre, depth back into the gate
      _m.makeBasis(_v.set(-sa, ca, 0), _v2.set(ca, sa, 0), new Vector3(0, 0, -1));
      bricks.push({
        position: new Vector3(r * ca, HS + r * sa, (random() - 0.5) * 0.02),
        quaternion: new Quaternion().setFromRotationMatrix(_m),
        half: new Vector3((Math.PI * r) / n / 2 - G / 2, u / 2 - G / 2, D / 2 - G / 2),
        out: new Vector3(ca * 0.6, sa * 0.6, 1).normalize(),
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
        radius: Math.min(half.x, half.y, half.z) * SPHERE.pillow,
        design,
        latitude: phi / (Math.PI / 2),
      });
    }
  }
  return slots;
}

/** A unit sphere cut like a cube: pushed out to any half-size, it's a box with round edges (see the vertex shader) */
function createRoundedBoxGeometry(segments = 8) {
  const geometry = new BoxGeometry(1, 1, 1, segments, segments, segments);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    _v.fromBufferAttribute(position, i).normalize();
    position.setXYZ(i, _v.x, _v.y, _v.z);
  }
  geometry.deleteAttribute("normal");
  geometry.deleteAttribute("uv");
  return geometry;
}

/** The rounded box from the unit sphere: every vertex off a face's middle pushed out to the half-size */
const glslRoundedBox = /* glsl */ `
  attribute vec4 aShape; // half-size xyz, corner radius
  vec3 roundedBox(vec3 p) {
    vec3 side = sign(p) * step(vec3(1e-4), abs(p));
    return normalize(p) * aShape.w + side * max(aShape.xyz - aShape.w, 0.0);
  }
`;

function createMaterial(uniforms) {
  const material = new MeshStandardMaterial({ roughness: 0.6, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        ${glslRoundedBox}
        attribute vec4 aLook;
        varying vec3 vBrick;
        varying vec4 vLook;`,
      )
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal = normalize(position);")
      .replace(
        "#include <begin_vertex>",
        /* glsl */ `vec3 transformed = roundedBox(position);
        vBrick = transformed;
        vLook = aLook;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        ${glslSimplexNoise3D}
        uniform float uStudio;
        uniform float uGlow;
        varying vec3 vBrick;
        varying vec4 vLook; // x: design glow, y: the brick's tone, z: brightness (the sphere's hover dim), w: seed`,
      )
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        // Mottled stone (the script's noise ramp, each brick a slightly different stone), or the glowing white
        vec3 q = vBrick * 9.0 + vLook.w * 31.0;
        float mottle = smoothstep(0.2, 0.8, snoise(q) * 0.2 + snoise(q * 2.7) * 0.12 + 0.5);
        vec3 stone = mix(mix(vec3(0.11, 0.105, 0.11), vec3(0.3, 0.295, 0.3), mottle),
                         mix(vec3(0.2, 0.2, 0.215), vec3(0.5, 0.5, 0.52), mottle), uStudio) * vLook.y;
        vec3 white = mix(vec3(0.6, 0.62, 0.68), vec3(0.95, 0.96, 1.0), mottle);
        diffuseColor.rgb = mix(stone, white, vLook.x) * vLook.z;`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        /* glsl */ `#include <roughnessmap_fragment>
        roughnessFactor = mix(0.62, 0.45, vLook.x) + (snoise(vBrick * 22.0) * 0.1);`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        /* glsl */ `#include <emissivemap_fragment>
        totalEmissiveRadiance = white * vLook.x * uGlow * vLook.z;`,
      );
  };
  return material;
}

function createDepthMaterial() {
  const material = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${glslRoundedBox}`)
      .replace("#include <begin_vertex>", "vec3 transformed = roundedBox(position);");
  };
  return material;
}

/**
 * The bricks, and their story. `update(state)` places every brick for the scroll `progress`, the
 * time and the pointer, then writes the instances. `pickHalf(ray)` tells which half of the sphere
 * a ray hits, for its hover cards.
 */
export function createBricks({ small = false } = {}) {
  const random = seededRandom(5);
  const gate = gateLayout(random);
  const slots = sphereLayout();

  // The gate's left half becomes the design half, its right the development half; the other slots
  // are filled by bricks that drift in. Door bricks take front-facing slots first, so the ball you
  // see is mostly the gate's.
  const byFront = (a, b) => b.normal.z - a.normal.z + (random() - 0.5) * 0.6;
  const design = slots.filter((slot) => slot.design).sort(byFront);
  const development = slots.filter((slot) => !slot.design).sort(byFront);
  const taken = new Set();
  const height = Math.max(...gate.map((brick) => brick.position.y));

  const bricks = gate.map((brick) => {
    const left = brick.position.x < 0;
    const pool = left ? design : development;
    const slot = pool.find((candidate) => !taken.has(candidate));
    taken.add(slot);
    const side = left ? -1 : 1;
    const top = brick.position.y / height;
    const fallStart = STORY.fall[0] + (STORY.fall[1] - STORY.fall[0]) * (1 - top) * 0.85 + random() * 0.04;
    return {
      gate: brick,
      slot,
      design: left,
      fall: [fallStart, fallStart + STORY.fallFor],
      gather: (() => {
        const start = STORY.gather[0] + (STORY.gather[1] - STORY.gather[0]) * random();
        return [start, start + STORY.gatherFor];
      })(),
      // Where it floats in its cluster, and how it lies there
      cluster: new Vector3(
        side * STAGE.clusterSpread + gaussian(random) * 0.45,
        0.1 + gaussian(random) * 0.4,
        gaussian(random) * 0.45,
      ),
      clusterTurn: new Quaternion().setFromEuler(
        _e.set((random() - 0.5) * 1.8, (random() - 0.5) * 1.8, (random() - 0.5) * 1.2),
      ),
      // On the way down: a push forward and out to its side, a tumble
      push: new Vector3(side * (0.4 + random() * 0.6), 0.3 + random() * 0.4, 1.2 + random() * 0.8),
      tumble: new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(),
      tumbleBy: 1.5 + random() * 2.5,
      breath: { period: REST.period[0] + random() * (REST.period[1] - REST.period[0]), phase: random() * 6.28 },
      wobble: [random(), random(), random()],
      tone: 0.7 + random() * 0.48,
      seed: random(),
      // Smoothed state: the pointer's lift (two stages, as the Igloo), the sphere's hover
      lift: [0, 0, 0],
      forward: 0,
      dim: 1,
    };
  });

  for (const slot of slots) {
    if (taken.has(slot)) continue;
    const start = STORY.arrive[0] + (STORY.arrive[1] - STORY.arrive[0]) * random();
    // From all around: far out along a random direction, a little below more often than above
    const from = new Vector3(random() - 0.5, random() - 0.65, random() - 0.4)
      .normalize()
      .multiplyScalar(6 + random() * 4);
    bricks.push({
      gate: null,
      slot,
      design: slot.design,
      arrive: [start, start + STORY.arriveFor],
      from,
      fromTurn: new Quaternion().setFromEuler(_e.set(random() * 6, random() * 6, random() * 6)),
      tone: 0.7 + random() * 0.48,
      seed: random(),
      wobble: [random(), random(), random()],
      lift: [0, 0, 0],
      forward: 0,
      dim: 1,
    });
  }

  const count = bricks.length;
  const geometry = createRoundedBoxGeometry(small ? 6 : 8);
  const shape = new InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(DynamicDrawUsage);
  const look = new InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(DynamicDrawUsage);
  geometry.setAttribute("aShape", shape);
  geometry.setAttribute("aLook", look);

  const uniforms = { uStudio: { value: 0 }, uGlow: { value: 1.1 } };
  const material = createMaterial(uniforms);
  const mesh = new InstancedMesh(geometry, material, count);
  mesh.customDepthMaterial = createDepthMaterial();
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);

  // The sphere's turn: a gentle one while it forms, then on its own (SPIN_PERIOD a turn) once it's one
  let spin = 0;
  let spinSpeed = 0;
  const ballQuat = new Quaternion();

  const position = new Vector3();
  const quaternion = new Quaternion();
  const half = new Vector3();
  const slotPos = new Vector3();
  const slotQuat = new Quaternion();

  /** Where a brick sits in the ball: its slot, loosened by `loose` and twisted by `twist`, turned with the ball */
  function ballPose(brick, loose, twist, out, outQuat) {
    const { slot } = brick;
    slotPos.copy(slot.position).multiplyScalar(loose);
    // Loose, every brick a little off its slot
    slotPos.x += (brick.wobble[0] - 0.5) * 0.3 * (loose - 1);
    slotPos.y += (brick.wobble[1] - 0.5) * 0.3 * (loose - 1);
    _q.setFromAxisAngle(_yAxis, twist * slot.latitude);
    slotPos.applyQuaternion(_q);
    slotQuat.copy(_q).multiply(slot.quaternion);
    // The sphere's hover: that half forward along its face
    slotPos.addScaledVector(slot.normal, (brick.forward * HOVER.forward * SPHERE.radius) / Math.max(1, loose));
    out.copy(slotPos).applyQuaternion(ballQuat).add(STAGE.center);
    outQuat.copy(ballQuat).multiply(slotQuat);
  }

  /** A brick's place in its cluster, the two clusters drawn `spread` of their way apart (narrow screens bring them in) */
  const clusterAt = (brick, spread, out) =>
    out.set(brick.cluster.x * spread, brick.cluster.y, brick.cluster.z).add(STAGE.center);

  function update({ progress: p, time, frames, pointer, hoverHalf, still, spread = 1 }) {
    // The ball's turn: a gentle one as it forms, then its own slow spin, paused while a half is hovered
    const forming = smooth(STORY.gather[0], STORY.one, p);
    const spinTo = p >= STORY.one && !hoverHalf && !still ? (Math.PI * 2) / SPIN_PERIOD : 0;
    spinSpeed = lerpFPS(spinSpeed, spinTo, 0.04, frames);
    spin += spinSpeed * (frames / 60);
    ballQuat.setFromAxisAngle(_yAxis, -0.7 + 0.7 * forming + spin);

    const wrap = ease(smooth(STORY.wrap[0], STORY.wrap[1], p));
    const loose = 1.55 - 0.55 * wrap;
    const twist = (1 - wrap) * 1.3;
    const rest = still ? 0 : 1 - smooth(0.005, 0.04, p);

    for (let i = 0; i < count; i++) {
      const brick = bricks[i];
      const { slot } = brick;
      let glow = brick.design ? 1 : 0;
      let size = 1;

      // The sphere's hover, eased (the hovered half comes forward, the other dims)
      const hovered = hoverHalf && (hoverHalf === "design") === brick.design;
      brick.forward = lerpFPS(brick.forward, hovered && !still ? 1 : 0, HOVER.follow, frames);
      brick.dim = lerpFPS(brick.dim, hoverHalf && !hovered ? HOVER.dim : 1, HOVER.follow, frames);

      if (brick.gate) {
        const { gate } = brick;
        if (p <= brick.fall[0]) {
          // The gate at rest: breathing, lifted and lit where the pointer is (Igloo.js)
          const breathe =
            REST.breath *
            rest *
            (0.5 + 0.5 * Math.sin((time * Math.PI * 2) / brick.breath.period + brick.breath.phase));
          let lift = 0;
          if (pointer && rest > 0) {
            const distance = _v.set(gate.position.x - pointer.x, gate.position.y - pointer.y, 0).length();
            const wobble = Math.sin(time + brick.wobble[0] * 12.342) * brick.wobble[1];
            lift =
              (1 - smooth(REST.reach[0], REST.reach[1], distance)) * (0.75 + 0.25 * wobble) * pointer.strength * rest;
          }
          brick.lift[1] = lerpFPS(brick.lift[1], lift, REST.follow, frames);
          brick.lift[2] = lerpFPS(brick.lift[2], brick.lift[1], REST.follow, frames);
          const lifted = brick.lift[2];
          position.copy(gate.position).addScaledVector(gate.out, breathe + lifted * REST.lift);
          // A lifted brick turns a little, each its own way
          _e.set(
            Math.cos(lifted * 2 + brick.wobble[2] * 30) * lifted * 0.5,
            Math.cos(lifted * 2 + brick.wobble[0] * 30) * lifted * 0.5,
            Math.cos(lifted * 2 + brick.wobble[1] * 30) * lifted * 0.4,
          );
          quaternion.copy(gate.quaternion).multiply(_q.setFromEuler(_e));
          half.copy(gate.half);
          shape.setXYZW(i, half.x, half.y, half.z, GATE.bevel);
          glow = Math.min(1, lifted * 1.6);
        } else if (p < brick.fall[1]) {
          // Falling: pushed forward and out to its side, tumbling, into its cluster
          const t = ease((p - brick.fall[0]) / (brick.fall[1] - brick.fall[0]));
          const target = clusterAt(brick, spread, _v2);
          bezier(
            position,
            gate.position,
            _v.copy(gate.position).add(brick.push),
            target.clone().setY(target.y + 1.2),
            target,
            t,
          );
          quaternion.slerpQuaternions(gate.quaternion, brick.clusterTurn, t);
          quaternion.multiply(_q.setFromAxisAngle(brick.tumble, Math.sin(Math.PI * t) * brick.tumbleBy));
          half.lerpVectors(gate.half, slot.half, smooth(0.2, 0.9, t));
          shape.setXYZW(i, half.x, half.y, half.z, MathUtils.lerp(GATE.bevel, slot.radius, smooth(0.2, 0.9, t)));
          glow = brick.design ? smooth(0.1, 0.65, t) : 0;
        } else if (p < brick.gather[0]) {
          // Floating in its cluster
          clusterAt(brick, spread, position);
          position.y += Math.sin(time * 0.6 + brick.seed * 20) * 0.03;
          quaternion
            .copy(brick.clusterTurn)
            .multiply(_q.setFromAxisAngle(brick.tumble, Math.sin(time * 0.3 + brick.seed * 9) * 0.08));
          shape.setXYZW(i, slot.half.x, slot.half.y, slot.half.z, slot.radius);
        } else {
          // Into the ball, which then wraps tight
          ballPose(brick, loose, twist, _v2, _q2);
          if (p < brick.gather[1]) {
            const t = ease((p - brick.gather[0]) / (brick.gather[1] - brick.gather[0]));
            const from = clusterAt(brick, spread, _v);
            bezier(
              position,
              from,
              from.clone().setY(from.y + 0.5),
              _v2.clone().multiplyScalar(1).addScaledVector(slot.normal, 0.6),
              _v2,
              t,
            );
            quaternion.slerpQuaternions(brick.clusterTurn, _q2, t);
          } else {
            position.copy(_v2);
            quaternion.copy(_q2);
          }
          shape.setXYZW(i, slot.half.x, slot.half.y, slot.half.z, slot.radius);
        }
      } else {
        // A brick of the sphere's own: unseen until it drifts in from all around
        if (p <= brick.arrive[0]) {
          size = 0;
          position.copy(brick.from).add(STAGE.center);
          quaternion.copy(brick.fromTurn);
        } else {
          ballPose(brick, loose, twist, _v2, _q2);
          if (p < brick.arrive[1]) {
            const t = ease((p - brick.arrive[0]) / (brick.arrive[1] - brick.arrive[0]));
            const from = _v.copy(brick.from).add(STAGE.center);
            bezier(
              position,
              from,
              from
                .clone()
                .lerp(_v2, 0.4)
                .setY(from.y + 0.8),
              _v2.clone().addScaledVector(slot.normal, 0.8),
              _v2,
              t,
            );
            quaternion.slerpQuaternions(brick.fromTurn, _q2, t);
            size = smooth(0, 0.3, t);
          } else {
            position.copy(_v2);
            quaternion.copy(_q2);
          }
        }
        shape.setXYZW(i, slot.half.x * size, slot.half.y * size, slot.half.z * size, slot.radius * size);
      }

      look.setXYZW(i, glow, brick.tone, brick.dim, brick.seed);
      _m.compose(position, quaternion, _scale);
      mesh.setMatrixAt(i, _m);
    }
    mesh.instanceMatrix.needsUpdate = true;
    shape.needsUpdate = true;
    look.needsUpdate = true;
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
    mesh,
    uniforms,
    count,
    sphereRadius: SPHERE.radius,
    update,
    pickHalf,
    dispose() {
      geometry.dispose();
      material.dispose();
      mesh.customDepthMaterial.dispose();
      mesh.dispose();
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

/** A standard normal draw from a uniform random (Box–Muller) */
function gaussian(random) {
  const u = 1 - random();
  const v = random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
