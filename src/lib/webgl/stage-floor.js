import { BufferAttribute, BufferGeometry, Color, Mesh, ShaderMaterial, Vector2, Vector3, Vector4 } from "three";
import { gsap } from "@/lib/gsap";
import { glslFalloff } from "@/lib/webgl/glsl";
import { createLayout, glslStone, random, roundedSection, stoneGrain } from "@/lib/webgl/stone-blocks";

/*
 * What we do's stage, as the designer drew it (zerror-dev-handoff assets/home/03-what-we-do,
 * scene_*@2x.jpg — the user, 2026-12-18: our own world, not Igloo's): a round dais of grey stone in
 * the middle — its top laid in rings of pavers round a middle stone, its side two courses of rounded
 * bricks — standing in terraces of pavers that step down and out to the edge, thin strips of light
 * along the dais's rim, a ring inside it and the lip of each terrace. All built in code
 * (stone-blocks.js), no model or texture file.
 *
 * It keeps the old floor's place and ways (particle-volume.js lands Home's What we do and every
 * expertise hero on it): 1.8 of its own units across from its middle, scaled `radius` to the
 * shapes' model units; its top — the dais's — on the mesh's origin; revealed from its middle out,
 * fading at its edge (to clear, or with uSolid to black, still covering what's behind); its moving
 * terraces wobbling and bobbing out of step, spun on when the shape changes (turn); for the bloom's
 * source, its light alone. Its lights come on from the middle out (update's `lights`).
 */

/**
 * Beside its shapes: its units to the shapes' model units (`scale` — the dais just wider than a
 * shape, the whole stage reaching well past the screen's edges), and how its moving terraces move —
 * each tilting up to `tilt` radians round an axis that turns at `pace` of the clock and bobbing
 * `bob`, out of step with the next — spun on by `kick` over `kickFor` s when the shape changes
 */
const FLOOR = { scale: 0.73, tilt: 0.018, bob: 0.006, pace: 0.5, kick: 4, kickFor: 3 };

/** The joints between stones (along a ring and between rings), how round their edges are, and how dark the joints' depths */
const STONE = { gap: 0.007, bevel: 0.013, foot: 0.28, bed: 0.05 };

/**
 * The dais (its own units): its top `height` thick, a round stone `centre` across in its middle and
 * courses of pavers round it (each [inner, outer, pavers]); its side, `courses` of bricks
 * `height` tall, `bricks` round, from `inner` to its rim (`radius`), laid in a running bond
 */
const DAIS = {
  radius: 0.42,
  top: {
    height: 0.025,
    centre: 0.05,
    courses: [
      [0.057, 0.128, 6],
      [0.135, 0.2, 10],
      [0.207, 0.257, 12],
      [0.276, 0.336, 16],
      [0.343, 0.418, 20],
    ],
  },
  side: { inner: 0.382, height: 0.037, courses: 2, bricks: 24, foot: 0.65 },
};

/**
 * The terraces round it, stepping down and out: each from `inner` to `outer`, its top at `top`, laid
 * in two rings of pavers about `length` long (`thick` deep), a strip of light along its edge (`lip`),
 * and wobbling (`moves`: the old floor's middle rings did, its edge held still)
 */
const TERRACES = [
  { inner: 0.426, outer: 0.66, top: -0.099, length: 0.17, lip: true, moves: true },
  { inner: 0.668, outer: 0.95, top: -0.12, length: 0.2, lip: true, moves: true },
  { inner: 0.958, outer: 1.3, top: -0.141, length: 0.24, lip: true, moves: true },
  { inner: 1.308, outer: 1.8, top: -0.162, length: 0.3, lip: false, moves: false },
];
const TERRACE = { thick: 0.03, under: 0.12 };

/**
 * The strips of light: bars `width` across along the edges, `inset` in from them, set `sunk` into
 * the stone and standing `raised` over it, each broken into dashes about `dash` long; and a ring
 * inside the dais at `inner`, `innerWidth` across, all but flush with its pavers
 */
const LIGHTS = { width: 0.011, inset: 0.004, sunk: 0.016, raised: 0.004, dash: 0.042, inner: 0.266, innerWidth: 0.009 };

/**
 * The look: the stone's colour (linear), the light it's lit by (world: from above, a little left and
 * toward the eye) and how (`look`: wrap, sky, sheen, gloss); the strips' colour and strength, how
 * far their light spills onto the stone round them (`reach`, its own units) and how strongly
 * (`spill`); and the lights coming on from the middle out, `sweep` of its units behind their front
 */
const LOOK = {
  stone: [0.1, 0.105, 0.125],
  light: [0.5, 1, -0.75],
  look: [0.3, 0.4, 0.1, 26],
  glow: [0.82, 0.9, 1],
  level: 3,
  reach: 0.028,
  spill: 0.7,
  sweep: 0.25,
};

/** The strips of light's middles — [radius, height] — for the light they spill (filled in by buildStage), room for STRIPS */
const strips = [];
const STRIPS = 8;

/** The whole stage laid out, once a visit (its arrays shared by every floor made from them) */
let stage = null;

function buildStage() {
  if (stage) return stage;
  const layout = createLayout();
  const { gap, bevel, foot, bed } = STONE;
  // Each part's four numbers: its seed, whether it moves, which terrace (the wobble's step), and
  // for a strip of light its dashes round
  const still = (seed) => [seed, 0, 0, 0];
  let seeds = 0;
  const seeded = (moves, step) => () => [random(++seeds), moves ? 1 : 0, step, 0];
  // A bar of light round `radius`, `width` across, from `base` up to `top`
  const light = ({ radius, width = LIGHTS.width, base, top, moves = false, step = 0 }) => {
    layout.sweep({
      profile: roundedSection({
        inner: radius - width / 2,
        outer: radius + width / 2,
        base,
        top,
        bevel: width * 0.45,
        smooth: 2,
        foot: 0.1,
      }),
      segments: 256,
      info: [0.5, moves ? 1 : 0, step, Math.round((2 * Math.PI * radius) / LIGHTS.dash)],
    });
    strips.push([radius, top]);
  };
  // One along an edge at `outer`, on stone whose top is at `level`
  const edgeLight = (outer, level, moves, step) =>
    light({
      radius: outer - LIGHTS.inset - LIGHTS.width / 2,
      base: level - LIGHTS.sunk,
      top: level + LIGHTS.raised,
      moves,
      step,
    });
  const bedUnder = (inner, outer, height, moves, step) =>
    layout.sweep({
      profile: [
        [inner, height, 0, 1, bed],
        [outer, height, 0, 1, bed],
      ],
      segments: 128,
      info: [0, moves ? 1 : 0, step, 0],
    });

  // The dais's top: its middle stone, the courses round it, the ring of light among them, the bed under them
  const { top, side, radius } = DAIS;
  layout.sweep({
    profile: roundedSection({ inner: 0, outer: top.centre, base: -top.height, top: 0, bevel, foot }),
    segments: 48,
    info: still(random(++seeds)),
  });
  top.courses.forEach(([inner, outer, count], course) =>
    layout.ring({
      inner,
      outer,
      base: -top.height,
      height: top.height,
      count,
      gap,
      bevel,
      turn: course % 2 ? 0.5 : 0,
      foot,
      info: seeded(false, 0),
    }),
  );
  light({ radius: LIGHTS.inner, width: LIGHTS.innerWidth, base: -0.02, top: 0.002 });
  bedUnder(0, radius, -top.height, false, 0);

  // Its side: courses of bricks in a running bond, a wall behind their joints, and its rim's light on top
  for (let course = 0; course < side.courses; course++) {
    layout.ring({
      inner: side.inner,
      outer: radius - 0.002,
      base: -top.height - (course + 1) * side.height,
      height: side.height - 0.001,
      count: side.bricks,
      gap,
      bevel,
      turn: course % 2 ? 0.5 : 0.25,
      foot: side.foot,
      info: seeded(false, 0),
    });
  }
  const sideFoot = -top.height - side.courses * side.height;
  layout.sweep({
    // (down from its top: facing out)
    profile: [
      [side.inner + 0.002, -top.height, 1, 0, bed],
      [side.inner + 0.002, sideFoot, 1, 0, bed],
    ],
    segments: 96,
    info: still(0),
  });
  edgeLight(radius - 0.002, 0, false, 0);

  // The terraces, each two rings of pavers on their bed, a light along its edge
  TERRACES.forEach(({ inner, outer, top: level, length, lip, moves }, step) => {
    const half = (inner + outer) / 2;
    [
      [inner, half - gap / 2],
      [half + gap / 2, outer],
    ].forEach(([from, to], ring) => {
      const middle = (from + to) / 2;
      layout.ring({
        inner: from,
        outer: to,
        base: level - TERRACE.thick,
        height: TERRACE.thick,
        count: Math.round((2 * Math.PI * middle) / length),
        gap,
        bevel,
        turn: ring * 0.5 + step * 0.37,
        foot,
        info: seeded(moves, step),
      });
    });
    // (reaching in under the level above it: seen past that one's foot, there's no gap to the night)
    bedUnder(Math.max(0, inner - TERRACE.under), outer, level - TERRACE.thick, moves, step);
    if (lip) edgeLight(outer, level, moves, step);
  });

  stage = layout.build();
  return stage;
}

/** The terraces' wobble, the old floor's (each piece tilted round an axis that turns, bobbing), about the stage's middle */
const vertexShader = /* glsl */ `
  attribute float shade;
  attribute vec4 info;

  uniform float uRotationTime;

  varying vec3 vPos;
  varying vec3 vPlace;
  varying vec3 vFacing;
  varying vec3 vNormal;
  varying vec3 vWorld;
  varying float vShade;
  varying vec4 vInfo;

  mat3 rotation3D(vec3 axis, float angle) {
    axis = normalize(axis);
    float s = sin(angle);
    float c = cos(angle);
    float oc = 1.0 - c;
    return mat3(
      oc * axis.x * axis.x + c, oc * axis.x * axis.y + axis.z * s, oc * axis.z * axis.x - axis.y * s,
      oc * axis.x * axis.y - axis.z * s, oc * axis.y * axis.y + c, oc * axis.y * axis.z + axis.x * s,
      oc * axis.z * axis.x + axis.y * s, oc * axis.y * axis.z - axis.x * s, oc * axis.z * axis.z + c
    );
  }

  void main() {
    vPlace = position;
    vFacing = normal;
    vShade = shade;
    vInfo = info;

    vec3 pos = position;
    vec3 norm = normal;
    float moves = info.y;
    if (moves > 0.5) {
      float t = uRotationTime;
      float step = info.z;
      vec3 axis = rotation3D(vec3(0.0, 1.0, 0.0), t * 1.25 + step * 1.2) * vec3(0.0, 0.5, 1.0);
      mat3 tilt = rotation3D(axis, ${FLOOR.tilt.toFixed(4)});
      pos = tilt * pos;
      norm = tilt * norm;
      pos.y -= sin(step - t) * ${FLOOR.bob.toFixed(4)};
    }
    vPos = pos;

    vec4 world = modelMatrix * vec4(pos, 1.0);
    vWorld = world.xyz;
    // Only ever turned and scaled evenly: its model matrix takes normals into the world
    vNormal = mat3(modelMatrix) * norm;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = /* glsl */ `
  ${glslFalloff}
  ${glslStone}

  uniform sampler2D tGrain;
  uniform vec3 uStone;
  uniform vec3 uLightDir;
  uniform vec4 uLook;
  uniform vec3 uGlowColor;
  uniform float uTime;
  uniform float uAlpha;
  uniform float uLights;
  uniform float uBloomPass;
  uniform float uSolid;
  uniform vec2 uStrips[${STRIPS}];

  varying vec3 vPos;
  varying vec3 vPlace;
  varying vec3 vFacing;
  varying vec3 vNormal;
  varying vec3 vWorld;
  varying float vShade;
  varying vec4 vInfo;

  // How far the lights have come on, from the middle out, at a radius
  float lit(float radius) {
    return smoothstep(radius - ${LOOK.sweep.toFixed(3)}, radius, uLights * 2.3);
  }

  void main() {
    float posLen = length(vPlace.xz);
    // Revealed from the middle out
    float alpha = falloffsmooth(posLen * 3.0, 0.0, 6.0, 3.0, uAlpha);
    // Fading at the edge — to clear, or (uSolid) to black, still covering what's behind
    float edge = smoothstep(1.99, 1.3, posLen);
    alpha *= mix(edge, 1.0, uSolid);

    vec3 normal = normalize(vNormal);
    vec3 eye = normalize(cameraPosition - vWorld);
    float dashes = vInfo.w;
    vec3 albedo = stoneAlbedo(tGrain, uStone, vPlace, vFacing, vInfo.x);

    // The strips: lit dashes round the ring — a wave of light rolling round them as the old floor's
    // blue did — between them, pale stone
    vec3 glow = vec3(0.0);
    if (dashes > 0.5) {
      float along = fract(atan(vPlace.x, vPlace.z) / 6.2831853 * dashes);
      float dash = smoothstep(0.0, 0.14, along) * smoothstep(1.0, 0.86, along);
      float wave = sin(vPos.z * 5.0 + posLen * 10.0 - uTime * 0.75) * 0.5 + 0.5;
      float top = smoothstep(0.35, 0.85, vFacing.y);
      // (only what stands over the stone: down in a joint, its side is dark)
      float above = smoothstep(0.55, 0.95, vShade);
      glow = uGlowColor * dash * mix(0.7, 1.0, wave) * lit(posLen) * mix(0.2, 1.0, top) * above;
      albedo *= mix(1.0, 2.4, above);
    }

    // Their light on the stone round them
    float spill = 0.0;
    for (int i = 0; i < ${STRIPS}; i++) {
      vec2 strip = uStrips[i];
      if (strip.x <= 0.0) break;
      vec2 off = vec2(posLen - strip.x, vPlace.y - strip.y) / ${LOOK.reach.toFixed(3)};
      spill += exp(-dot(off, off)) * lit(strip.x);
    }

    vec3 color = stoneLight(albedo, normal, normalize(uLightDir), eye, vShade, uLook);
    color += albedo * uGlowColor * spill * ${LOOK.spill.toFixed(2)} / ${LOOK.level.toFixed(2)} * (0.4 + 0.6 * vShade);
    color += glow;

    color *= mix(1.0, edge, uSolid);
    glow *= mix(1.0, edge, uSolid);
    gl_FragColor = vec4(mix(color, glow, uBloomPass), alpha);
  }
`;

/**
 * The stage, `mesh` placed by its owner (matrixAutoUpdate off): its top — the dais's — centred on the
 * mesh's origin, scaled by `radius` (its units to the shapes' model units)
 */
export class StageFloor {
  constructor() {
    const built = buildStage();
    const geometry = new BufferGeometry();
    for (const [name, attribute] of Object.entries(built.attributes)) {
      geometry.setAttribute(name, new BufferAttribute(attribute.array, attribute.itemSize));
    }
    geometry.setIndex(new BufferAttribute(built.index.array, 1));
    this.radius = FLOOR.scale;
    // How far it reaches from its middle, in its own units: its far rim shows well above its top
    // through a near lens (particle-volume.js keeps it drawn while that's on screen)
    const { min, max } = built.boundingBox;
    this.reach = Math.max(-min.x, max.x, -min.z, max.z);
    this.spin = { extra: 0 };
    this.material = new ShaderMaterial({
      uniforms: {
        tGrain: { value: stoneGrain() },
        uStone: { value: new Color(...LOOK.stone) },
        uLightDir: { value: new Vector3(...LOOK.light) },
        uLook: { value: new Vector4(...LOOK.look) },
        uGlowColor: { value: new Color(...LOOK.glow).multiplyScalar(LOOK.level) },
        uStrips: { value: Array.from({ length: STRIPS }, (_, i) => new Vector2(...(strips[i] ?? [0, 0]))) },
        uTime: { value: 0 },
        uRotationTime: { value: 0 },
        uAlpha: { value: 0 },
        uLights: { value: 1 },
        uBloomPass: { value: 0 },
        uSolid: { value: 0 },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: true,
    });
    this.mesh = new Mesh(geometry, this.material);
    this.mesh.matrixAutoUpdate = false;
    this.mesh.frustumCulled = false;
    // Drawn before the particles, which blend over it
    this.mesh.renderOrder = -0.5;
  }

  /**
   * Before each draw: the clock (seconds), how present the stage is — revealed from its middle out —
   * and how far its lights have come on (from the middle out)
   */
  update(time, presence = 1, lights = presence) {
    const { uniforms } = this.material;
    uniforms.uTime.value = time;
    uniforms.uRotationTime.value = time * FLOOR.pace + this.spin.extra;
    uniforms.uAlpha.value = presence;
    uniforms.uLights.value = lights;
  }

  /** While drawing the bloom's source: its light alone */
  setBloomPass(on) {
    this.material.uniforms.uBloomPass.value = on ? 1 : 0;
  }

  /** The shape changed (`direction` 1 on, −1 back): the terraces spin on, as the old floor's pieces did */
  turn(direction = 1) {
    gsap.to(this.spin, {
      extra: this.spin.extra + FLOOR.kick * -direction,
      duration: FLOOR.kickFor,
      ease: "power4.out",
      overwrite: true,
    });
  }

  /** A landing: the same stir */
  land() {
    this.turn(1);
  }

  dispose() {
    gsap.killTweensOf(this.spin);
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}

/** Lays the stage out ahead of the page that shows it (the menu, as its expertise pages fold open) */
export function preloadStageFloor() {
  buildStage();
}

/** The stage (see StageFloor) — null if it can't be made */
export async function loadStageFloor() {
  try {
    return new StageFloor();
  } catch (error) {
    console.warn("StageFloor could not be made:", error);
    return null;
  }
}
