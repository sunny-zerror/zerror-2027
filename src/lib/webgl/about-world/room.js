import {
  AddEquation,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CustomBlending,
  CylinderGeometry,
  DataTexture,
  DirectionalLight,
  DoubleSide,
  Euler,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  LatheGeometry,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  OneFactor,
  PlaneGeometry,
  PointLight,
  RectAreaLight,
  RepeatWrapping,
  RGBAFormat,
  Shape,
  ShaderMaterial,
  SpotLight,
  SRGBColorSpace,
  TextureLoader,
  TorusGeometry,
  Vector2,
  Vector3,
  ZeroFactor,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { createNoise3D, seededRandom } from "@/lib/webgl/noise";

/*
 * The studio room (the designer's assets/about/planet/room_v5.py, matched to their Figma frame 1):
 * a dark glossy floor; a tall plaster back wall with an arched door out to the planet; a slatted
 * screen of slim fins along the left, open to the land, the moonlight streaking through it; a low
 * plaster stage in the corner with the marble table, the navy lounge chair turned to it and an ivory
 * pouf; on the table a laptop facing the chair and a crystal lamp lit from inside; and the zerror
 * sign — extruded letters standing off the wall, glowing, with a soft halo behind them.
 *
 * The table and the chair are Poly Haven's coffee_table_round_01 and mid_century_lounge_chair (CC0,
 * the handoff's models), packed as .glb with the script's recolours baked in (public/models/about/).
 * Units are metres in the room's frame (land.js): (x, y ahead, h) is three's (x, h, −y).
 */

const at = (x, y, h = 0) => new Vector3(x, h, -y);

/** The back wall's face (BWY), its span and height, and the door: jambs to the springing, a half-round head */
const WALL = { y: 9.8, x: [-4, 12], height: 9, thickness: 0.4 };
const DOOR = { x: 3.7, width: 1.9, height: 2.7 };

/**
 * The fins along the left (V5): where, from and every how far, each one's size (thick, tall, deep),
 * the beam on top. 16 cm deep rather than the script's 22, so that seen from inside the room the
 * moonlit land shows between them, as in the designer's frame 1
 */
const FINS = { x: -3.15, from: -1, step: 0.34, size: [0.07, 5.2, 0.16], head: { h: 5.25, size: 0.12 } };

/** The stage in the corner, the same plaster as the walls */
const STAGE = { x: [-3.1, 2.1], y: [6.3, 9.8], height: 0.3 };

/** The set on the stage (V4 table, chair, pouf), yaw in degrees */
const SET = {
  table: { x: -0.45, y: 8, scale: 0.72 },
  chair: { x: 0.7, y: 8.1, yaw: -60 },
  pouf: { x: -1.45, y: 7.95, radius: 0.23, height: 0.4, base: 0.04 },
};

/**
 * The sign: the logo this wide, its middle this high and this far left, standing off the wall, this
 * deep. Crisp letters, lit from inside: their faces white (`face`, shown as they are — no glow of the
 * finish's bloom smearing them, the user 2026-12-18: "the logo is too bright"), their sides a paler
 * blue-grey (`side`). Their light on the wall right round them (`glow`, a halo like the designer's
 * render's): the logo's shape blurred `tight` and `wide` (σ, m), that much (linear) of `color`,
 * reaching `pad` m past the letters, drawn `px` pixels across
 */
const SIGN = {
  width: 2.6,
  h: 2.55,
  x: -0.5,
  off: 0.05,
  depth: 0.035,
  face: [0.93, 0.95, 1.0],
  side: [0.34, 0.39, 0.54],
  glow: { color: [0.62, 0.7, 1.0], tight: 0.022, wide: 0.11, strength: [0.9, 0.16], pad: 0.4, px: 1024 },
};

/**
 * Plaster and fin tones (V4_WALL_V and V5Fin, the fins paler, as the designer's render has them), the
 * door's reveal this much of the plaster's, linear
 */
const TONES = { plaster: 0.12, reveal: 0.12, fin: [0.3, 0.3, 0.31], floor: [0.016, 0.016, 0.02] };

/**
 * Soft contact shadows (ambient occlusion) where the set stands on the stage — under the pouf, the
 * table and the chair (`under`: x, y, size m, how dark) — and along the foot of the back wall, up it
 * `tall` m and out over the ground `deep` m
 */
const CONTACT = {
  under: [
    ["pouf", 0.78, 0.8],
    ["table", 1.25, 0.7],
    ["chair", 1.35, 0.75],
  ],
  wall: { tall: 0.55, deep: 0.3, dark: 0.55 },
};

/**
 * The lights, after the designer's night render of the room (assets/about/planet/ai_edit/
 * room1_night@2x.jpg; the user, 2026-12-18: "the graphics are missing the shadows and depth that would
 * make them look realistic"): the moon the room's one strong light, low from the left and a touch
 * toward the camera, streaming through the fins — sharp stripes of light and shadow across the stage
 * and the floor (its shadow map's `size`, its PCF `radius` in texels), none on the back wall — and
 * `outside` as strong out at the lake (about-world.js eases it as the camera goes through the door); a
 * soft light from the open front (room_v5.py's V4_FRONT, about what it was), moonlight in through the
 * arched door (a spot, so the wall can shade it); the lamp. Three's units: a sun's strength its
 * illuminance, an area light's its radiance, a point's its intensity. The sign lights the wall
 * itself (SIGN.glow), no light of its own
 */
const ROOM_LIGHTS = {
  moon: {
    color: [0.74, 0.81, 1.0],
    intensity: 26,
    outside: 4.5,
    toward: [1, -0.62, -0.5],
    size: 2048,
    small: 1024,
    radius: 1.5,
  },
  front: { color: [0.86, 0.89, 1.0], intensity: 6, size: [5, 2.5], from: [-1.2, 2.2, 4.2], to: [-0.4, 8.6, 0.4] },
  door: { color: [0.62, 0.72, 1.0], intensity: 12, from: [3.9, 11.4, 2.3], to: [2.6, 7.3, 0], angle: 0.75 },
  lamp: { color: [0.72, 0.8, 1.0], intensity: 0.5, distance: 1.6 },
};

/**
 * The fins' faces turned to the room and to the camera, lit by the moonlight the stage and the floor
 * throw back up (the designer's render has them bright): its colour, linear, fading in over the first
 * `low` m from the floor and out from `high` to the fins' tops
 */
const BOUNCE = { color: [0.05, 0.056, 0.075], low: 0.25, high: [3.2, 5.2] };

/** A tiling grain for a bump map: fine noise, `scale` cells across the tile */
function grainTexture(seed, scale, size = 128) {
  const noise = createNoise3D(seed);
  const grain = (x, y) => noise(x, y, 0.5) * 0.65 + noise(x * 2.3, y * 2.3, 7) * 0.35;
  const data = new Uint8Array(size * size * 4);
  const k = scale / size;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Blended with its neighbours a tile over, so the tile wraps without a seam
      const u = x / size;
      const v = y / size;
      const n =
        grain(x * k, y * k) * (1 - u) * (1 - v) +
        grain((x - size) * k, y * k) * u * (1 - v) +
        grain(x * k, (y - size) * k) * (1 - u) * v +
        grain((x - size) * k, (y - size) * k) * u * v;
      const value = Math.round(Math.min(1, Math.max(0, 0.5 + 0.7 * n)) * 255);
      data.set([value, value, value, 255], (y * size + x) * 4);
    }
  }
  const texture = new DataTexture(data, size, size, RGBAFormat);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/** A soft round shadow for under the furniture (its contact shadow) */
function blobTexture(size = 64) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x / (size - 1) - 0.5, y / (size - 1) - 0.5) * 2;
      const a = Math.max(0, 1 - d) ** 1.6;
      data.set([0, 0, 0, Math.round(a * 255)], (y * size + x) * 4);
    }
  }
  const texture = new DataTexture(data, size, size, RGBAFormat);
  texture.needsUpdate = true;
  return texture;
}

/** A shadow darkest at its foot, gone at its top (the back wall's foot) */
function footTexture(size = 64) {
  const data = new Uint8Array(size * 4);
  for (let y = 0; y < size; y++) data.set([0, 0, 0, Math.round((1 - y / (size - 1)) ** 2.2 * 255)], y * 4);
  const texture = new DataTexture(data, 1, size, RGBAFormat);
  texture.needsUpdate = true;
  return texture;
}

/**
 * The sign's light on the wall (SIGN.glow): the logo at `url` drawn into a canvas `px` across with
 * `pad` m round it, blurred tight into the red channel and wide into the green — drawn off the canvas
 * with its shadow on it, the one blur every browser's canvas has (shadowBlur: twice the Gaussian's σ)
 */
async function glowTexture(url) {
  const { tight, wide, pad, px } = SIGN.glow;
  const image = new Image();
  image.src = url;
  await image.decode();
  const perMetre = px / (SIGN.width + pad * 2);
  const logo = [SIGN.width * perMetre, (SIGN.width * perMetre * image.naturalHeight) / image.naturalWidth];
  const canvas = document.createElement("canvas");
  canvas.width = px;
  canvas.height = Math.round(logo[1] + pad * 2 * perMetre);
  const context = canvas.getContext("2d");
  context.fillStyle = "#000";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.globalCompositeOperation = "lighter";
  const away = canvas.width * 2;
  for (const [color, sigma] of [
    ["#f00", tight],
    ["#0f0", wide],
  ]) {
    context.shadowColor = color;
    context.shadowBlur = sigma * 2 * perMetre;
    context.shadowOffsetX = away;
    context.drawImage(image, pad * perMetre - away, pad * perMetre, ...logo);
  }
  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearMipmapLinearFilter;
  return { texture, size: [canvas.width / perMetre, canvas.height / perMetre] };
}

/**
 * The glow on the wall: added to what's drawn there (its alpha left alone — post.js reads the scene's
 * alpha), so much of SIGN.glow's colour as its strengths say of the tight and the wide blur
 */
function glowMaterial(texture) {
  const { color, strength } = SIGN.glow;
  return new ShaderMaterial({
    uniforms: {
      tGlow: { value: texture },
      uColor: { value: new Color(...color) },
      uStrength: { value: new Vector2(...strength) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tGlow;
      uniform vec3 uColor;
      uniform vec2 uStrength;
      varying vec2 vUv;
      void main() {
        vec2 glow = texture2D(tGlow, vUv).rg;
        gl_FragColor = vec4(uColor * dot(glow * glow, uStrength), 0.0);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: OneFactor,
    blendDst: OneFactor,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: OneFactor,
  });
}

/**
 * The letters, lit from inside: the faces (turned out of the wall) white, the sides a paler blue-grey —
 * drawn with an alpha over 1, which the finish (post.js) shows as it is, past its tone mapping: a clean
 * white, not a bright light smeared by the bloom
 */
function signMaterial() {
  return new ShaderMaterial({
    uniforms: { uFace: { value: new Color(...SIGN.face) }, uSide: { value: new Color(...SIGN.side) } },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uFace;
      uniform vec3 uSide;
      varying vec3 vWorld;
      void main() {
        vec3 across = cross(dFdx(vWorld), dFdy(vWorld));
        float area = length(across);
        vec3 normal = area > 1e-12 ? across / area : vec3(0.0, 0.0, 1.0);
        float face = smoothstep(0.7, 0.95, abs(normal.z));
        // The sides catch a little more of the face's light the more they turn down, to the room
        vec3 side = uSide * (0.85 + 0.3 * max(-normal.y, 0.0));
        gl_FragColor = vec4(mix(side, uFace, face), 2.0);
      }
    `,
  });
}

/**
 * The fins' faces turned to the room and to the camera lit by the moonlight thrown back up off the
 * stage and the floor (BOUNCE): added to their glow, by how much they face that way and their height
 */
function addBounce(material) {
  const [from, to] = BOUNCE.high;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uBounce = { value: new Color(...BOUNCE.color) };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vBounceHeight;")
      .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvBounceHeight = worldPosition.y;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uBounce;\nvarying float vBounceHeight;")
      .replace(
        "#include <emissivemap_fragment>",
        /* glsl */ `#include <emissivemap_fragment>
        {
          vec3 facing = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
          float toward = max(facing.x, 0.0) * 0.65 + max(facing.z, 0.0) * 0.35;
          float height = smoothstep(0.0, ${BOUNCE.low.toFixed(2)}, vBounceHeight) * (1.0 - smoothstep(${from.toFixed(2)}, ${to.toFixed(2)}, vBounceHeight));
          totalEmissiveRadiance += uBounce * toward * height;
        }`,
      );
  };
  material.customProgramCacheKey = () => "about-fin-bounce";
}

/** The back wall's outline, the door notched up out of its foot, the head a half circle */
function wallShape() {
  const [left, right] = WALL.x;
  const half = DOOR.width / 2;
  const shape = new Shape();
  shape.moveTo(left, 0);
  shape.lineTo(DOOR.x - half, 0);
  shape.lineTo(DOOR.x - half, DOOR.height);
  shape.absarc(DOOR.x, DOOR.height, half, Math.PI, 0, true);
  shape.lineTo(DOOR.x + half, 0);
  shape.lineTo(right, 0);
  shape.lineTo(right, WALL.height);
  shape.lineTo(left, WALL.height);
  shape.closePath();
  return shape;
}

/** A pouf's profile for a lathe: a cylinder with softly rounded top and bottom edges */
function poufProfile(radius, height, round = 0.05, steps = 8) {
  const points = [new Vector2(0, 0)];
  for (let i = 0; i <= steps; i++) {
    const a = -Math.PI / 2 + (i / steps) * (Math.PI / 2);
    points.push(new Vector2(radius - round + Math.cos(a) * round, round + Math.sin(a) * round));
  }
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * (Math.PI / 2);
    points.push(new Vector2(radius - round + Math.cos(a) * round, height - round + Math.sin(a) * round));
  }
  points.push(new Vector2(0, height));
  return points;
}

/** The lamp's crystals (room_v5.py, crystal()): six-sided, pointed, one tall in the middle and four around it */
function lampGeometry(random) {
  const positions = [];
  const heights = [];
  const tilt = new Matrix4();
  const point = new Vector3();
  const crystal = (base, height, radius, lean) => {
    tilt.makeRotationFromEuler(lean);
    const turn = random();
    const ring = [];
    const top = [];
    for (let k = 0; k < 6; k++) {
      const a = ((k + turn) * Math.PI) / 3;
      ring.push(
        point
          .set(Math.cos(a) * radius, 0, Math.sin(a) * radius)
          .applyMatrix4(tilt)
          .add(base)
          .toArray(),
      );
      top.push(
        point
          .set(Math.cos(a) * radius * 0.98, height - radius * 1.6, Math.sin(a) * radius * 0.98)
          .applyMatrix4(tilt)
          .add(base)
          .toArray(),
      );
    }
    const tip = point.set(0, height, 0).applyMatrix4(tilt).add(base).toArray();
    const hTop = (height - radius * 1.6) / height;
    const push = (p, h) => {
      positions.push(...p);
      heights.push(h);
    };
    for (let k = 0; k < 6; k++) {
      const n = (k + 1) % 6;
      push(ring[k], 0);
      push(top[k], hTop);
      push(ring[n], 0);
      push(ring[n], 0);
      push(top[k], hTop);
      push(top[n], hTop);
      push(top[k], hTop);
      push(tip, 1);
      push(top[n], hTop);
    }
  };
  crystal(new Vector3(), 0.24, 0.028, new Euler());
  for (let j = 0; j < 4; j++) {
    // Around the tall one, leaning out (the script's lean about its x and y, here x and −z)
    const a = (j * Math.PI) / 2 + 0.4;
    const lean = new Euler(Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35);
    crystal(
      new Vector3(Math.cos(a) * 0.022, 0, -Math.sin(a) * 0.022),
      0.1 + random() * 0.07,
      0.014 + random() * 0.006,
      lean,
    );
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("aHeight", new BufferAttribute(new Float32Array(heights), 1));
  return geometry;
}

/** Clear quartz lit from inside, brightest low down (the lamp): cut-glass facets, a cool rim */
function lampMaterial() {
  return new ShaderMaterial({
    uniforms: { uGlow: { value: 0.25 } },
    vertexShader: /* glsl */ `
      attribute float aHeight;
      varying vec3 vWorld;
      varying float vHeight;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vHeight = aHeight;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uGlow;
      varying vec3 vWorld;
      varying float vHeight;
      void main() {
        vec3 across = cross(dFdx(vWorld), dFdy(vWorld));
        float area = length(across);
        vec3 normal = area > 1e-10 ? across / area : vec3(0.0, 1.0, 0.0);
        vec3 view = normalize(cameraPosition - vWorld);
        float facing = abs(dot(normal, view));
        float facet = fract(sin(dot(floor(normal * 6.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        // pow() of a hair below zero is NaN (the tips interpolate a touch past 1), which the bloom would spread
        float inner = pow(max(1.0 - vHeight, 0.0), 1.6);
        vec3 color = vec3(0.03, 0.04, 0.07) * (0.6 + facet)
          + vec3(0.72, 0.8, 1.0) * (0.25 + 2.6 * inner) * uGlow * (0.55 + 0.45 * facet)
          + vec3(0.6, 0.7, 1.0) * pow(max(1.0 - facing, 0.0), 3.0) * 0.6;
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
}

/**
 * Builds the room. The walls, the fins, the stage and the pouf are there at once; the two models,
 * what stands on the table and the sign's letters load after — `ready` resolves when they're in
 * (and rejects if they can't load: the rest of the room still stands).
 */
export function createRoom({ logo, small = false }) {
  const group = new Group();
  const disposables = [];
  const keep = (...items) => {
    disposables.push(...items);
    return items[0];
  };
  const random = seededRandom(41);

  // Materials
  const plasterGrain = keep(grainTexture(3, 18));
  plasterGrain.repeat.set(4, 4);
  const plaster = keep(
    new MeshStandardMaterial({
      color: new Color().setScalar(TONES.plaster),
      roughness: 0.88,
      bumpMap: plasterGrain,
      bumpScale: 0.35,
    }),
  );
  const finMaterial = keep(new MeshStandardMaterial({ color: new Color(...TONES.fin), roughness: 0.6 }));
  addBounce(finMaterial);
  const floorMaterial = keep(
    new MeshStandardMaterial({ color: new Color(...TONES.floor), roughness: 0.3, metalness: 0 }),
  );

  const add = (geometry, material, position, { cast = true, receive = true } = {}) => {
    keep(geometry);
    const mesh = new Mesh(geometry, material);
    mesh.position.copy(position);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    group.add(mesh);
    return mesh;
  };

  // The floor, to the back wall (past the door is the planet's own ground)
  const floor = add(new BoxGeometry(24, 0.1, 19.8), floorMaterial, at(4, -0.1, -0.05), { cast: false });

  // The back wall, the door notched out of it
  const wallGeometry = new ExtrudeGeometry(wallShape(), {
    depth: WALL.thickness,
    bevelEnabled: false,
    curveSegments: 48,
  });
  // Its sides — the door's jambs and arch — in shade, as the designer's render has them. Both its faces
  // cast the moon's shadow, the outside one too: from the room's alone the moonlight leaked along the
  // foot of the wall, a line of light where the stage meets it
  const face = keep(plaster.clone());
  face.shadowSide = DoubleSide;
  const reveal = keep(plaster.clone());
  reveal.color.setScalar(TONES.plaster * TONES.reveal);
  add(wallGeometry, [face, reveal], at(0, WALL.y + WALL.thickness, 0));

  // The fins and the beam along their tops
  const [finThick, finTall, finDeep] = FINS.size;
  const finCount = Math.ceil((WALL.y - 0.05 - FINS.from) / FINS.step);
  const fins = new InstancedMesh(keep(new BoxGeometry(finThick, finTall, finDeep)), finMaterial, finCount);
  const dummy = new Object3D();
  for (let i = 0; i < finCount; i++) {
    dummy.position.copy(at(FINS.x, FINS.from + i * FINS.step, finTall / 2));
    dummy.updateMatrix();
    fins.setMatrixAt(i, dummy.matrix);
  }
  fins.castShadow = true;
  fins.receiveShadow = true;
  group.add(fins);
  const headLength = WALL.y - FINS.from;
  add(
    new BoxGeometry(FINS.head.size, FINS.head.size, headLength),
    finMaterial,
    at(FINS.x, FINS.from + headLength / 2, FINS.head.h),
  );

  // The stage
  const [sx0, sx1] = STAGE.x;
  const [sy0, sy1] = STAGE.y;
  add(
    new RoundedBoxGeometry(sx1 - sx0, STAGE.height, sy1 - sy0, 2, 0.006),
    plaster,
    at((sx0 + sx1) / 2, (sy0 + sy1) / 2, STAGE.height / 2),
  );
  const top = STAGE.height;

  // The pouf: ivory bouclé with piping, on a thin walnut base
  const { pouf } = SET;
  const boucleGrain = keep(grainTexture(8, 40, 96));
  boucleGrain.repeat.set(6, 3);
  const boucle = keep(
    new MeshStandardMaterial({
      color: new Color(0.3, 0.288, 0.27),
      roughness: 0.95,
      bumpMap: boucleGrain,
      bumpScale: 1.2,
    }),
  );
  const walnut = keep(new MeshStandardMaterial({ color: new Color(0.08, 0.045, 0.025), roughness: 0.45 }));
  add(
    new CylinderGeometry(pouf.radius + 0.008, pouf.radius + 0.008, pouf.base, 48),
    walnut,
    at(pouf.x, pouf.y, top + pouf.base / 2),
  );
  add(new LatheGeometry(poufProfile(pouf.radius, pouf.height), 64), boucle, at(pouf.x, pouf.y, top + pouf.base));
  const piping = add(
    new TorusGeometry(pouf.radius - 0.012, 0.008, 8, 64),
    boucle,
    at(pouf.x, pouf.y, top + pouf.base + pouf.height - 0.01),
  );
  piping.rotation.x = Math.PI / 2;

  // Soft contact shadows under the set (CONTACT)
  const blob = keep(blobTexture());
  for (const [name, size, dark] of CONTACT.under) {
    const material = keep(
      new MeshBasicMaterial({ color: 0x000000, alphaMap: blob, transparent: true, opacity: dark, depthWrite: false }),
    );
    const shadow = add(new PlaneGeometry(size, size), material, at(SET[name].x, SET[name].y, top + 0.002), {
      cast: false,
      receive: false,
    });
    shadow.rotation.x = -Math.PI / 2;
  }
  // …and along the back wall's foot: on the stage, and on the floor either side of it (not in the door)
  const foot = keep(
    new MeshBasicMaterial({
      color: 0x000000,
      alphaMap: keep(footTexture()),
      transparent: true,
      opacity: CONTACT.wall.dark,
      depthWrite: false,
    }),
  );
  const floorFoot = keep(foot.clone());
  floorFoot.side = DoubleSide;
  const half = DOOR.width / 2;
  for (const [from, to, h] of [
    [WALL.x[0], sx0, 0],
    [sx0, sx1, top],
    [sx1, DOOR.x - half, 0],
    [DOOR.x + half, WALL.x[1], 0],
  ]) {
    add(
      new PlaneGeometry(to - from, CONTACT.wall.tall),
      foot,
      at((from + to) / 2, WALL.y - 0.004, h + CONTACT.wall.tall / 2),
      {
        cast: false,
        receive: false,
      },
    );
    // …and on the ground there, along the wall (seen from above: both faces)
    const along = add(
      new PlaneGeometry(to - from, CONTACT.wall.deep),
      floorFoot,
      at((from + to) / 2, WALL.y - CONTACT.wall.deep / 2, h + 0.003),
      { cast: false, receive: false },
    );
    along.rotation.x = Math.PI / 2;
  }

  // Lights
  const moonLight = ROOM_LIGHTS.moon;
  const moon = new DirectionalLight();
  moon.color.setRGB(...moonLight.color);
  moon.intensity = moonLight.intensity;
  moon.userData = { inside: moonLight.intensity, outside: moonLight.outside };
  const travel = at(...moonLight.toward).normalize();
  moon.target.position.copy(at(-0.5, 5, 0));
  moon.position.copy(moon.target.position).addScaledVector(travel, -14);
  moon.castShadow = true;
  moon.shadow.mapSize.setScalar(small ? moonLight.small : moonLight.size);
  Object.assign(moon.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 2, far: 32 });
  moon.shadow.bias = -0.0002;
  moon.shadow.normalBias = 0.01;
  moon.shadow.radius = moonLight.radius;

  const front = new RectAreaLight(0xffffff, ROOM_LIGHTS.front.intensity, ...ROOM_LIGHTS.front.size);
  front.color.setRGB(...ROOM_LIGHTS.front.color);
  front.position.copy(at(...ROOM_LIGHTS.front.from));
  front.lookAt(at(...ROOM_LIGHTS.front.to));

  const door = new SpotLight(0xffffff, ROOM_LIGHTS.door.intensity, 0, ROOM_LIGHTS.door.angle, 0.6, 2);
  door.color.setRGB(...ROOM_LIGHTS.door.color);
  door.position.copy(at(...ROOM_LIGHTS.door.from));
  door.target.position.copy(at(...ROOM_LIGHTS.door.to));
  door.castShadow = true;
  door.shadow.mapSize.setScalar(1024);
  door.shadow.bias = -0.0004;
  door.shadow.camera.near = 0.5;
  door.shadow.camera.far = 14;

  for (const light of [moon, front, door]) group.add(light);
  group.add(moon.target, door.target);

  // What the floor's mirror leaves out (the sign: the designer's render has no sign in the floor), once in
  const unmirrored = [];

  // The set's models, the laptop and lamp on the table, and the sign: loaded, then placed
  const ready = (async () => {
    const loader = new GLTFLoader();
    const [table, chair] = await Promise.all(
      ["/models/about/coffee-table.glb", "/models/about/lounge-chair.glb"].map((url) => loader.loadAsync(url)),
    );
    const place = (gltf, { x, y, yaw = 0, scale = 1 }) => {
      const model = gltf.scene;
      model.position.copy(at(x, y, top));
      model.rotation.y = (yaw * Math.PI) / 180;
      model.scale.setScalar(scale);
      model.traverse((child) => {
        if (!child.isMesh) return;
        child.castShadow = true;
        child.receiveShadow = true;
        keep(child.geometry, child.material);
        for (const map of ["map", "normalMap", "roughnessMap", "metalnessMap"])
          if (child.material[map]) keep(child.material[map]);
      });
      group.add(model);
      model.updateMatrixWorld(true);
      return model;
    };
    const tableModel = place(table, SET.table);
    place(chair, SET.chair);

    // The table's top, for what stands on it
    let tableTop = 0;
    tableModel.traverse((child) => {
      if (!child.isMesh) return;
      child.geometry.computeBoundingBox();
      const box = child.geometry.boundingBox.clone().applyMatrix4(child.matrixWorld);
      tableTop = Math.max(tableTop, box.max.y);
    });

    // The laptop, turned to face the chair, its lid open 112°, the code on its screen
    const screenTexture = keep(await new TextureLoader().loadAsync("/images/about/world/screen-code.webp"));
    screenTexture.colorSpace = SRGBColorSpace;
    const alu = keep(new MeshStandardMaterial({ color: new Color(0.32, 0.33, 0.35), roughness: 0.28, metalness: 1 }));
    const keys = keep(new MeshStandardMaterial({ color: new Color(0.02, 0.02, 0.022), roughness: 0.6 }));
    const bezel = keep(new MeshStandardMaterial({ color: new Color(0.005, 0.005, 0.006), roughness: 0.2 }));
    const pad = keep(new MeshStandardMaterial({ color: new Color(0.27, 0.28, 0.3), roughness: 0.35, metalness: 1 }));
    const screen = keep(
      new MeshStandardMaterial({
        color: 0x000000,
        emissive: 0xffffff,
        emissiveMap: screenTexture,
        emissiveIntensity: 0.55,
        roughness: 0.15,
      }),
    );
    const laptop = new Group();
    laptop.position.copy(at(SET.table.x + 0.06, SET.table.y - 0.03, tableTop + 0.006));
    laptop.rotation.y = (70 * Math.PI) / 180;
    const part = (geometry, material, x, y, z, parent = laptop) => {
      keep(geometry);
      const mesh = new Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    part(new RoundedBoxGeometry(0.31, 0.011, 0.216, 2, 0.0045), alu, 0, 0, 0);
    part(new BoxGeometry(0.26, 0.0012, 0.1), keys, 0, 0.0052, -0.022);
    part(new RoundedBoxGeometry(0.11, 0.0008, 0.064, 1, 0.0003), pad, 0, 0.0052, 0.065);
    const lid = new Group();
    lid.position.set(0, 0.004, -0.108);
    lid.rotation.x = -((112 - 90) * Math.PI) / 180;
    laptop.add(lid);
    part(new RoundedBoxGeometry(0.31, 0.208, 0.007, 2, 0.003), alu, 0, 0.104, 0.003, lid);
    part(new BoxGeometry(0.302, 0.2, 0.0008), bezel, 0, 0.104, 0.0068, lid);
    part(new PlaneGeometry(0.288, 0.18), screen, 0, 0.106, 0.0075, lid).castShadow = false;
    group.add(laptop);

    // The crystal lamp: our quartz on a small dark stone base, lit from inside
    const lampAt = at(SET.table.x - 0.2, SET.table.y + 0.14, tableTop);
    const stone = keep(new MeshStandardMaterial({ color: new Color(0.03, 0.03, 0.035), roughness: 0.4 }));
    part(new CylinderGeometry(0.055, 0.055, 0.024, 32), stone, lampAt.x, lampAt.y + 0.012, lampAt.z, group);
    const crystals = new Mesh(keep(lampGeometry(random)), keep(lampMaterial()));
    crystals.position.copy(lampAt).add(new Vector3(0, 0.024, 0));
    group.add(crystals);
    const lamp = new PointLight(0xffffff, ROOM_LIGHTS.lamp.intensity, ROOM_LIGHTS.lamp.distance, 2);
    lamp.color.setRGB(...ROOM_LIGHTS.lamp.color);
    lamp.position.copy(lampAt).add(new Vector3(0, 0.12, 0));
    group.add(lamp);

    // The sign: the logo's letters, extruded, standing off the wall, lit white from inside — and their
    // light on the wall round them
    const [svg, glow] = await Promise.all([new SVGLoader().loadAsync(logo), glowTexture(logo)]);
    const shapes = svg.paths.flatMap((path) => path.toShapes(true));
    const letters = keep(
      new ExtrudeGeometry(shapes, {
        depth: SIGN.depth,
        bevelEnabled: true,
        bevelThickness: 0.002,
        bevelSize: 0.002,
        bevelSegments: 1,
        curveSegments: 10,
      }),
    );
    letters.computeBoundingBox();
    const box = letters.boundingBox;
    const scale = SIGN.width / (box.max.x - box.min.x);
    const sign = new Mesh(letters, keep(signMaterial()));
    // The SVG runs down the page: flipped upright, centred on its spot
    sign.scale.set(scale, -scale, 1);
    sign.position.copy(at(SIGN.x, WALL.y - SIGN.off, SIGN.h));
    sign.position.x -= ((box.min.x + box.max.x) / 2) * scale;
    sign.position.y += ((box.min.y + box.max.y) / 2) * scale;
    sign.castShadow = true;
    group.add(sign);

    // Its light on the wall: just off the plaster, behind the letters
    keep(glow.texture);
    const halo = new Mesh(keep(new PlaneGeometry(...glow.size)), keep(glowMaterial(glow.texture)));
    halo.position.copy(at(SIGN.x, WALL.y - 0.003, SIGN.h));
    halo.renderOrder = 1;
    group.add(halo);
    unmirrored.push(sign, halo);
  })();

  return {
    group,
    floor,
    ready,
    unmirrored,
    moon,
    dispose() {
      disposables.forEach((item) => item?.dispose?.());
    },
  };
}
