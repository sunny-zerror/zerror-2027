import {
  BufferAttribute,
  BufferGeometry,
  Mesh,
  ShaderMaterial,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
} from "three";
import { gsap } from "@/lib/gsap";

/*
 * The round platform a particle shape lands on (data-shape="land" — the eCommerce page): the IGLOO
 * clone's ice bricks, laid in circles. A podium — two courses of the igloo's wall bricks in a running
 * bond, topped with a ring of them laid flat round the igloo's own cap, flattened — stands in rings
 * of flat bricks, and light glows up between the rings as it did between the Igloo floor's.
 *
 * The bricks are baked from the clone (public/assets/geometries/igloo.drc: its course-1 wall bricks
 * 3, 7, 8, 10, 12 and 15, and its cap, 1 and 38–42) into igloo-bricks.bin — each wall brick unbent
 * from its course into s (along it), t (out from its middle) and h (up), the cap flattened onto a
 * disc — and their colour is the igloo's own (igloo_color.ktx2), kept only where these bricks read
 * it. The platform is laid out in podium radii and built once, on the CPU.
 */

const BRICKS_URL = "/models/ecommerce/igloo-bricks.bin";
const TEXTURE_URL = "/images/ecommerce/igloo-bricks.webp";

/**
 * In podium radii: the podium's `courses` (each `course` tall, `bricks` round, `gap` apart); its top,
 * a ring of bricks laid flat (`width` across, `depth` deep, `bricks` round), `gap` from the cap inside
 * it; and the floor's `rings` (the Igloo floor's four), each `width` across and `depth` deep, of
 * bricks `length` times that long, `gap` apart
 */
const LAYOUT = {
  podium: { courses: 2, course: 0.09, bricks: 28, gap: 0.012 },
  top: { width: 0.3, depth: 0.05, bricks: 12, gap: 0.03 },
  floor: { rings: 4, width: 0.42, depth: 0.045, length: 2.2, gap: 0.035 },
};

/** The floor's outer edge, in podium radii */
const FLOOR_RADIUS = 1 + LAYOUT.floor.rings * (LAYOUT.floor.width + LAYOUT.floor.gap) + LAYOUT.floor.gap;

/** The floor's top, in podium radii below the podium's */
const FLOOR_LEVEL = LAYOUT.top.depth + LAYOUT.podium.courses * LAYOUT.podium.course;

/** How far down a ring's sides the glow starts, from its top (0) to its foot (1): the lower part, so it reads as a line */
const GLOW_FROM = 0.5;

/**
 * The look: the igloo's white `tint`ed down to night stone; the glow's colour (the Igloo floor's
 * blue) and strength; the floor fading out from `fade[0]` to `fade[1]` of its radius; and a landing's
 * ring of light (land()), running out across the floor in `pulse` seconds, `pulseGlow` times as bright
 */
const LOOK = {
  tint: 0.22,
  glowColor: [0.5, 0.7, 1.0],
  glow: 2.2,
  fade: [0.55, 0.92],
  pulse: 1.6,
  pulseGlow: 6,
};

/** The Igloo floor's radius in its own units: its shader's numbers are kept in those (uFloorUnits) */
const IGLOO_FLOOR_RADIUS = 1.8;

/** A steady pseudo-random 0–1 for a whole number, so the same bricks come out every time */
function random(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function smoothstep(from, to, x) {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** igloo-bricks.bin → { header, bricks: [{ kind, position, normal, uv, index }] }, in the bricks' own units */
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
  const normals = new Int8Array(buffer, offset, vertices * 3);

  let vertex = 0;
  let first = 0;
  const bricks = header.bricks.map(({ kind, vertices: count, indices: indexCount }) => {
    const brick = {
      kind,
      position: Float32Array.from(
        positions.subarray(vertex * 3, (vertex + count) * 3),
        (v) => (v / 32767) * header.scale,
      ),
      normal: Float32Array.from(normals.subarray(vertex * 3, (vertex + count) * 3), (v) => v / 127),
      uv: Float32Array.from(uvs.subarray(vertex * 2, (vertex + count) * 2), (v) => v / 65535),
      index: index.subarray(first, first + indexCount),
    };
    vertex += count;
    first += indexCount;
    return brick;
  });
  return { header, bricks };
}

/**
 * Lays the bricks out (LAYOUT) into one geometry, in podium radii, the podium's top centred on the
 * origin. Each vertex also carries how much it glows (the foot of a ring's sides) and, on the floor,
 * which ring it's in (−1 elsewhere: the podium holds still).
 */
function buildPlatform({ header, bricks }) {
  const walls = bricks.filter((brick) => brick.kind === "wall");
  const caps = bricks.filter((brick) => brick.kind === "cap");
  const { s: S, t: T, h: H } = header.wall;

  const parts = [];
  let picked = 0;
  const wallBrick = () => walls[Math.floor(random(++picked) * walls.length)];

  /** Adds a brick, `place(position, normal)` → [position, normal, glow] for each of its vertices */
  const add = (brick, place, ring = -1) => {
    const count = brick.position.length / 3;
    const position = new Float32Array(count * 3);
    const normal = new Float32Array(count * 3);
    const glow = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const [p, n, g] = place(brick.position.subarray(i * 3, i * 3 + 3), brick.normal.subarray(i * 3, i * 3 + 3));
      position.set(p, i * 3);
      normal.set(n, i * 3);
      glow[i] = g;
    }
    parts.push({ position, normal, glow, uv: brick.uv, index: brick.index, ring });
  };

  /** Brick `i` of `count` round a circle of `radius`, a little apart: its s → the angle at that point */
  const along = (radius, i, count, turn) => {
    const middle = ((i + turn) / count) * 2 * Math.PI;
    const arc = (2 * Math.PI) / count - LAYOUT.podium.gap / radius;
    return (s) => middle + (s / S) * (arc / 2);
  };

  // A standing course round `radius` (the bricks' middle), from `bottom` up `height`
  const course = (radius, bottom, height, count, turn) => {
    const k = height / (2 * H);
    for (let i = 0; i < count; i++) {
      const angle = along(radius, i, count, turn);
      add(wallBrick(), ([s, t, h], [ns, nt, nh]) => {
        const phi = angle(s);
        const r = radius + t * k;
        const cos = Math.cos(phi);
        const sin = Math.sin(phi);
        return [[r * cos, bottom + (h + H) * k, r * sin], [nt * cos - ns * sin, nh, nt * sin + ns * cos], 0];
      });
    }
  };

  // A ring of bricks laid flat round `radius` (their middle), `width` across and `depth` deep, the top
  // at `top`: a wall brick on its back, its outer face up and its height across the ring (inward, so
  // it isn't mirrored). The foot of the ring's inner and outer sides glows.
  const flatRing = (radius, top, width, depth, count, turn, ring) => {
    const k = width / (2 * H);
    const kDepth = depth / (2 * T);
    for (let i = 0; i < count; i++) {
      const angle = along(radius, i, count, turn);
      add(
        wallBrick(),
        ([s, t, h], [ns, nt, nh]) => {
          const phi = angle(s);
          const r = radius - h * k;
          const cos = Math.cos(phi);
          const sin = Math.sin(phi);
          // Squashed flat: the normal's upward part grows as the brick thins
          const up = (nt * k) / kDepth;
          const length = Math.hypot(ns, nh, up) || 1;
          return [
            [r * cos, top + (t - T) * kDepth, r * sin],
            [(-nh * cos - ns * sin) / length, up / length, (-nh * sin + ns * cos) / length],
            (nh / length) ** 2 * smoothstep(GLOW_FROM, 1, (T - t) / (2 * T)),
          ];
        },
        ring,
      );
    }
  };

  // The cap: the igloo's top, flattened, `radius` across and `depth` deep, its top at y = 0; its edge glows at the foot
  const cap = (radius, depth) => {
    const k = radius / header.cap.radius;
    const kDepth = depth / header.cap.depth;
    for (const brick of caps) {
      add(brick, ([x, y, z], [nx, ny, nz]) => {
        const up = (ny * k) / kDepth;
        const length = Math.hypot(nx, up, nz) || 1;
        const outward = Math.max(0, (nx * x + nz * z) / (Math.hypot(x, z) || 1) / length);
        return [
          [x * k, y * kDepth, z * k],
          [nx / length, up / length, nz / length],
          outward ** 2 * smoothstep(GLOW_FROM, 1, -y / header.cap.depth),
        ];
      });
    }
  };

  const { podium, top, floor } = LAYOUT;
  const wallDepth = (T / H) * podium.course;
  for (let i = 0; i < podium.courses; i++) {
    course(1 - wallDepth / 2, -FLOOR_LEVEL + i * podium.course, podium.course, podium.bricks, i * 0.5);
  }
  flatRing(1 - top.width / 2, 0, top.width, top.depth, top.bricks, 0.25, -1);
  cap(1 - top.width - top.gap, top.depth);
  let radius = 1 + floor.gap + floor.width / 2;
  for (let ring = 0; ring < floor.rings; ring++) {
    const count = Math.round((2 * Math.PI * radius) / (floor.width * floor.length));
    flatRing(radius, -FLOOR_LEVEL, floor.width, floor.depth, count, ring * 0.37, ring);
    radius += floor.width + floor.gap;
  }

  // Into one geometry
  const vertices = parts.reduce((sum, part) => sum + part.glow.length, 0);
  const indices = parts.reduce((sum, part) => sum + part.index.length, 0);
  const position = new Float32Array(vertices * 3);
  const normal = new Float32Array(vertices * 3);
  const uv = new Float32Array(vertices * 2);
  const glow = new Float32Array(vertices);
  const ring = new Float32Array(vertices);
  const index = new Uint32Array(indices);
  let vertex = 0;
  let first = 0;
  for (const part of parts) {
    const count = part.glow.length;
    position.set(part.position, vertex * 3);
    normal.set(part.normal, vertex * 3);
    uv.set(part.uv, vertex * 2);
    glow.set(part.glow, vertex);
    ring.fill(part.ring, vertex, vertex + count);
    for (let i = 0; i < part.index.length; i++) index[first + i] = part.index[i] + vertex;
    vertex += count;
    first += part.index.length;
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setAttribute("normal", new BufferAttribute(normal, 3));
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  geometry.setAttribute("glow", new BufferAttribute(glow, 1));
  geometry.setAttribute("ring", new BufferAttribute(ring, 1));
  geometry.setIndex(new BufferAttribute(index, 1));
  return geometry;
}

/** The Igloo engine's rotate3D (shaders/chunks.js), as a mat3 */
const glslRotate3D = /* glsl */ `
  vec3 rotate3D(vec3 v, vec3 axis, float angle) {
    axis = normalize(axis);
    float s = sin(angle);
    float c = cos(angle);
    float oc = 1.0 - c;
    mat3 m = mat3(
      oc * axis.x * axis.x + c, oc * axis.x * axis.y - axis.z * s, oc * axis.z * axis.x + axis.y * s,
      oc * axis.x * axis.y + axis.z * s, oc * axis.y * axis.y + c, oc * axis.y * axis.z - axis.x * s,
      oc * axis.z * axis.x - axis.y * s, oc * axis.y * axis.z + axis.x * s, oc * axis.z * axis.z + c
    );
    return m * v;
  }
`;

/**
 * The floor's rings wobble as the Igloo floor's pieces did (its animationmask and iteration): each
 * tilts 0.03 rad round an axis that turns, and bobs, out of step with the next — about the floor's
 * own level, in its units (uFloorUnits). The podium holds still.
 */
const vertexShader = /* glsl */ `
  attribute float glow;
  attribute float ring;

  uniform float uTime;
  uniform float uFloorUnits;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPos;
  varying float vGlow;

  ${glslRotate3D}

  void main() {
    vUv = uv;
    vGlow = glow;
    vec3 pos = position;
    vec3 norm = normal;

    if (ring >= 0.0) {
      vec3 axis = rotate3D(vec3(0.0, 0.5, 1.0), vec3(0.0, 1.0, 0.0), uTime * 1.25 + ring * 1.2);
      pos.y += ${FLOOR_LEVEL.toFixed(4)};
      pos = rotate3D(pos, axis, 0.03);
      pos.y -= ${FLOOR_LEVEL.toFixed(4)} + sin(ring - uTime) * 0.01 / uFloorUnits;
      norm = rotate3D(norm, axis, 0.03);
    }

    vPos = pos;
    // The platform is only ever turned and scaled evenly: its model matrix turns normals into the world
    vNormal = mat3(modelMatrix) * norm;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

/**
 * Night stone — the igloo's colour, darkened, in the particles' wrapped light — with the Igloo
 * floor's blue at the foot of each ring, a wave of it rolling outward (its animatedGlow, in its
 * units); a landing's ring of light (uPulse) running out from the podium; and the floor fading into
 * the night at its edge. For the bloom's source (uBloomPass), the glow alone: the rest black, so the
 * bricks still hide what's behind them.
 */
const fragmentShader = /* glsl */ `
  uniform sampler2D tMap;
  uniform float uTime;
  uniform float uFloorUnits;
  uniform vec3 uLight;
  uniform vec3 uGlowColor;
  uniform float uTint;
  uniform float uGlow;
  uniform float uPulse;
  uniform vec2 uFade;
  uniform float uOpacity;
  uniform float uBloomPass;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPos;
  varying float vGlow;

  void main() {
    float radius = length(vPos.xz);
    float alpha = smoothstep(uFade.y, uFade.x, radius) * uOpacity;
    if (alpha < 0.001) discard;

    vec3 albedo = texture2D(tMap, vUv).rgb * uTint;
    float wrap = 0.35;
    float diffuse = max(0.0, (dot(normalize(vNormal), uLight) + wrap) / (1.0 + wrap));
    vec3 color = albedo * (0.25 + 0.9 * diffuse);

    vec3 floorPos = vPos * uFloorUnits;
    float posLen = length(floorPos.xz);
    float wave = sin(floorPos.z * 5.0 + posLen * 10.0 - uTime * 0.75) * 0.5 + 0.5;
    float band = (radius - mix(1.0, ${FLOOR_RADIUS.toFixed(4)}, uPulse)) * 4.0;
    float pulse = exp(-band * band) * (1.0 - uPulse) * step(0.001, uPulse);
    vec3 glow = uGlowColor * vGlow * (uGlow * (0.6 + 0.8 * wave) + ${LOOK.pulseGlow.toFixed(1)} * pulse);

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

  constructor(source, texture, { size, light }) {
    this.radius = BrickPlatform.podium * size;
    /** How far the floor lies below the podium's top, in model units */
    this.floorDepth = FLOOR_LEVEL * this.radius;

    this.material = new ShaderMaterial({
      uniforms: {
        tMap: { value: texture },
        uTime: { value: 0 },
        uFloorUnits: { value: IGLOO_FLOOR_RADIUS / FLOOR_RADIUS },
        uLight: { value: new Vector3(...light).normalize() },
        uGlowColor: { value: new Vector3(...LOOK.glowColor) },
        uTint: { value: LOOK.tint },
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

    this.mesh = new Mesh(buildPlatform(source), this.material);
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
    this.material.uniforms.tMap.value.dispose();
    this.material.dispose();
  }
}

/** Loads the bricks and their colour and builds the platform (see BrickPlatform) — null if they can't load */
export async function loadBrickPlatform({ size, light, anisotropy = 1 }) {
  try {
    const [buffer, texture] = await Promise.all([
      fetch(BRICKS_URL).then((response) => {
        if (!response.ok) throw new Error(`${BRICKS_URL}: ${response.status}`);
        return response.arrayBuffer();
      }),
      new TextureLoader().loadAsync(TEXTURE_URL),
    ]);
    texture.colorSpace = SRGBColorSpace;
    // The atlas reads top row first, as the igloo's KTX2 did
    texture.flipY = false;
    texture.anisotropy = anisotropy;
    return new BrickPlatform(decodeBricks(buffer), texture, { size, light });
  } catch (error) {
    console.warn("BrickPlatform could not load:", error);
    return null;
  }
}
