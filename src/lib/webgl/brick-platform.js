import { Color, Mesh, ShaderMaterial, Vector2, Vector3, Vector4 } from "three";
import { gsap } from "@/lib/gsap";
import { createLayout, glslStone, random, roundedSection, stoneGrain } from "@/lib/webgl/stone-blocks";

/*
 * The round platform a particle shape lands on (data-shape="land" with LAND's own platform — the
 * eCommerce page's, once): night stone laid in circles. A podium — two courses of bricks in a
 * running bond, topped with a ring of bricks laid flat round a round middle stone — stands in rings
 * of flat bricks, and light glows up between the rings. Built in code (stone-blocks.js), no model
 * or texture file, laid out in podium radii.
 */

/**
 * In podium radii: the podium's `courses` (each `course` tall, `bricks` round, `depth` deep, `gap`
 * apart along the course); its top, a ring of bricks laid flat (`width` across, `depth` deep,
 * `bricks` round), `gap` from the round stone inside it; and the floor's `rings`, each `width` across
 * and `depth` deep, of bricks `length` times that long, `gap` apart
 */
const LAYOUT = {
  podium: { courses: 2, course: 0.09, bricks: 28, depth: 0.075, gap: 0.012 },
  top: { width: 0.3, depth: 0.05, bricks: 12, gap: 0.03 },
  floor: { rings: 4, width: 0.42, depth: 0.045, length: 2.2, gap: 0.035 },
};

/** How round the bricks' edges are, how dark the joints' depths and the bed under them (podium radii) */
const STONE = { bevel: 0.014, foot: 0.3, bed: 0.05 };

/** The floor's outer edge, in podium radii */
const FLOOR_RADIUS = 1 + LAYOUT.floor.rings * (LAYOUT.floor.width + LAYOUT.floor.gap) + LAYOUT.floor.gap;

/** The floor's top, in podium radii below the podium's */
const FLOOR_LEVEL = LAYOUT.top.depth + LAYOUT.podium.courses * LAYOUT.podium.course;

/**
 * The look: the stone (linear, night-dark) and how it's lit (`look`: wrap, sky, sheen, gloss); the
 * glow between the rings — its colour and strength, a wave rolling out through it every `waveUnits`
 * of the floor — the floor fading out from `fade[0]` to `fade[1]` of its radius; and a landing's ring
 * of light (land()), running out across the floor in `pulse` seconds, `pulseGlow` times as bright
 */
const LOOK = {
  stone: [0.1, 0.105, 0.12],
  look: [0.35, 0.28, 0.08, 18],
  glowColor: [0.5, 0.7, 1.0],
  glow: 2.2,
  waveUnits: 1.6,
  fade: [0.55, 0.92],
  pulse: 1.6,
  pulseGlow: 6,
};

/**
 * Lays the platform out, the podium's top centred on the origin. Each block's info: its seed, which
 * floor ring it's in (−1 elsewhere: the podium holds still)
 */
function buildPlatform() {
  const layout = createLayout();
  const { podium, top, floor } = LAYOUT;
  const { bevel, foot, bed } = STONE;
  let seeds = 0;
  const info = (ring) => () => [random(++seeds), ring, 0, 0];

  for (let i = 0; i < podium.courses; i++) {
    layout.ring({
      inner: 1 - podium.depth,
      outer: 1,
      base: -FLOOR_LEVEL + i * podium.course,
      height: podium.course - 0.002,
      count: podium.bricks,
      gap: podium.gap,
      bevel,
      turn: i * 0.5,
      foot,
      info: info(-1),
    });
  }
  layout.ring({
    inner: 1 - top.width,
    outer: 1,
    base: -top.depth,
    height: top.depth,
    count: top.bricks,
    gap: podium.gap,
    bevel,
    turn: 0.25,
    foot,
    info: info(-1),
  });
  layout.sweep({
    profile: roundedSection({ inner: 0, outer: 1 - top.width - top.gap, base: -top.depth, top: 0, bevel, foot }),
    segments: 96,
    info: [random(++seeds), -1, 0, 0],
  });
  layout.sweep({
    profile: [
      [0, -top.depth, 0, 1, bed],
      [1, -top.depth, 0, 1, bed],
    ],
    segments: 96,
    info: [0, -1, 0, 0],
  });

  let radius = 1 + floor.gap + floor.width / 2;
  for (let ring = 0; ring < floor.rings; ring++) {
    layout.ring({
      inner: radius - floor.width / 2,
      outer: radius + floor.width / 2,
      base: -FLOOR_LEVEL - floor.depth,
      height: floor.depth,
      count: Math.round((2 * Math.PI * radius) / (floor.width * floor.length)),
      gap: podium.gap,
      bevel,
      turn: ring * 0.37,
      foot,
      info: info(ring),
    });
    radius += floor.width + floor.gap;
  }
  layout.sweep({
    profile: [
      [1 - podium.depth, -FLOOR_LEVEL - floor.depth, 0, 1, bed],
      [FLOOR_RADIUS, -FLOOR_LEVEL - floor.depth, 0, 1, bed],
    ],
    segments: 128,
    info: [0, -1, 0, 0],
  });
  return layout.build();
}

/** Rotation about an axis, as a mat3 (GLSL's columns) */
const glslRotate3D = /* glsl */ `
  vec3 rotate3D(vec3 v, vec3 axis, float angle) {
    axis = normalize(axis);
    float s = sin(angle);
    float c = cos(angle);
    float oc = 1.0 - c;
    mat3 m = mat3(
      oc * axis.x * axis.x + c, oc * axis.x * axis.y + axis.z * s, oc * axis.z * axis.x - axis.y * s,
      oc * axis.x * axis.y - axis.z * s, oc * axis.y * axis.y + c, oc * axis.y * axis.z + axis.x * s,
      oc * axis.z * axis.x + axis.y * s, oc * axis.y * axis.z - axis.x * s, oc * axis.z * axis.z + c
    );
    return m * v;
  }
`;

/**
 * The floor's rings wobble: each tilts 0.03 rad round an axis that turns, and bobs, out of step with
 * the next — about the floor's own level. The podium holds still.
 */
const vertexShader = /* glsl */ `
  attribute float shade;
  attribute vec4 info;

  uniform float uTime;

  varying vec3 vPos;
  varying vec3 vFacing;
  varying vec3 vNormal;
  varying vec3 vWorld;
  varying float vShade;
  varying vec4 vInfo;

  ${glslRotate3D}

  void main() {
    vShade = shade;
    vInfo = info;
    vFacing = normal;
    vec3 pos = position;
    vec3 norm = normal;
    float ring = info.y;

    if (ring >= 0.0) {
      vec3 axis = rotate3D(vec3(0.0, 0.5, 1.0), vec3(0.0, 1.0, 0.0), uTime * 1.25 + ring * 1.2);
      pos.y += ${FLOOR_LEVEL.toFixed(4)};
      pos = rotate3D(pos, axis, 0.03);
      pos.y -= ${FLOOR_LEVEL.toFixed(4)} + sin(ring - uTime) * ${(0.01 * (FLOOR_RADIUS / 1.8)).toFixed(4)};
      norm = rotate3D(norm, axis, 0.03);
    }

    vPos = pos;
    vec4 world = modelMatrix * vec4(pos, 1.0);
    vWorld = world.xyz;
    // The platform is only ever turned and scaled evenly: its model matrix turns normals into the world
    vNormal = mat3(modelMatrix) * norm;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

/**
 * Night stone in the particles' light, with light glowing up out of the deep joints between the
 * rings — a wave of it rolling outward — a landing's ring of light (uPulse) running out from the
 * podium, and the floor fading into the night at its edge. For the bloom's source (uBloomPass), the
 * glow alone: the rest black, so the bricks still hide what's behind them there.
 */
const fragmentShader = /* glsl */ `
  ${glslStone}

  uniform sampler2D tGrain;
  uniform vec3 uStone;
  uniform vec4 uLook;
  uniform float uTime;
  uniform vec3 uLight;
  uniform vec3 uGlowColor;
  uniform float uGlow;
  uniform float uPulse;
  uniform vec2 uFade;
  uniform float uOpacity;
  uniform float uBloomPass;

  varying vec3 vPos;
  varying vec3 vFacing;
  varying vec3 vNormal;
  varying vec3 vWorld;
  varying float vShade;
  varying vec4 vInfo;

  void main() {
    float radius = length(vPos.xz);
    float alpha = smoothstep(uFade.y, uFade.x, radius) * uOpacity;
    if (alpha < 0.001) discard;

    vec3 normal = normalize(vNormal);
    vec3 eye = normalize(cameraPosition - vWorld);
    vec3 albedo = stoneAlbedo(tGrain, uStone, vPos * 2.5, vFacing, vInfo.x);
    vec3 color = stoneLight(albedo, normal, normalize(uLight), eye, vShade, uLook);

    // Up out of the joints: the deep part of a side (its shade low), most in the floor
    float deep = smoothstep(0.75, 0.35, vShade) * (1.0 - abs(vFacing.y));
    float wave = sin(vPos.z / ${LOOK.waveUnits.toFixed(2)} * 5.0 + radius / ${LOOK.waveUnits.toFixed(2)} * 10.0 - uTime * 0.75) * 0.5 + 0.5;
    float band = (radius - mix(1.0, ${FLOOR_RADIUS.toFixed(4)}, uPulse)) * 4.0;
    float pulse = exp(-band * band) * (1.0 - uPulse) * step(0.001, uPulse);
    vec3 glow = uGlowColor * deep * (uGlow * (0.6 + 0.8 * wave) + ${LOOK.pulseGlow.toFixed(1)} * pulse);

    gl_FragColor = vec4(mix(color + glow, glow, uBloomPass), alpha);
  }
`;

/**
 * The platform under a shape `size` across (model units: the voxel shapes' SHAPE_SIZE), its podium
 * `BrickPlatform.podium` of that across. `mesh` is placed by its owner (matrixAutoUpdate is off):
 * the podium's top centred on its origin, one podium radius to a unit — scale it by `radius`.
 */
export class BrickPlatform {
  /** The podium's radius, as a share of the shape's size */
  static podium = 0.8;

  constructor({ size, light }) {
    this.radius = BrickPlatform.podium * size;
    /** How far the floor lies below the podium's top, in model units */
    this.floorDepth = FLOOR_LEVEL * this.radius;

    this.material = new ShaderMaterial({
      uniforms: {
        tGrain: { value: stoneGrain() },
        uStone: { value: new Color(...LOOK.stone) },
        uLook: { value: new Vector4(...LOOK.look) },
        uTime: { value: 0 },
        uLight: { value: new Vector3(...light).normalize() },
        uGlowColor: { value: new Vector3(...LOOK.glowColor) },
        uGlow: { value: LOOK.glow },
        uPulse: { value: 0 },
        uFade: { value: new Vector2(LOOK.fade[0] * FLOOR_RADIUS, LOOK.fade[1] * FLOOR_RADIUS) },
        uOpacity: { value: 1 },
        uBloomPass: { value: 0 },
      },
      vertexShader,
      fragmentShader,
      // Its edge fades; it still hides what's behind it
      transparent: true,
      depthWrite: true,
    });

    this.mesh = new Mesh(buildPlatform(), this.material);
    this.mesh.matrixAutoUpdate = false;
    this.mesh.frustumCulled = false;
    // Drawn before the particles, which blend over it
    this.mesh.renderOrder = -0.5;
  }

  /** Before each draw: the bricks' time (seconds) and how present the platform is (0–1) */
  update(time, opacity = 1) {
    this.material.uniforms.uTime.value = time;
    this.material.uniforms.uOpacity.value = opacity;
  }

  /** While drawing the bloom's source: the glow alone */
  setBloomPass(on) {
    this.material.uniforms.uBloomPass.value = on ? 1 : 0;
  }

  /** A landing: a ring of light runs out across the floor */
  land() {
    gsap.fromTo(
      this.material.uniforms.uPulse,
      { value: 0.001 },
      { value: 1, duration: LOOK.pulse, ease: "power1.out", overwrite: true },
    );
  }

  dispose() {
    gsap.killTweensOf(this.material.uniforms.uPulse);
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}

/** Builds the platform (see BrickPlatform) — null if it can't be made */
export async function loadBrickPlatform({ size, light }) {
  try {
    return new BrickPlatform({ size, light });
  } catch (error) {
    console.warn("BrickPlatform could not be made:", error);
    return null;
  }
}
