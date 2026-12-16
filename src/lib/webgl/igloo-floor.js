import { BufferAttribute, BufferGeometry, ImageLoader, Mesh, ShaderMaterial, SRGBColorSpace, Texture } from "three";
import { gsap } from "@/lib/gsap";

/*
 * The IGLOO clone's footer floor — its links room's (scenes/entry/Floor.js), as it is: its stone
 * rings (floor.drc, baked into igloo-floor.bin) in their baked colour (floor_color.ktx2 →
 * igloo-floor.webp), the rings' pieces wobbling and bobbing out of step, a soft shadow drifting over
 * it, blue light along the low seams with a wave of it rolling round, the floor revealed from its
 * middle out and fading at its edge — the clone's shader and numbers, in the floor's own units.
 * A landing platform for particle-volume.js (Home's What we do), as brick-platform.js is.
 */

const FLOOR_URL = "/models/home/what-we-do/igloo-floor.bin";
const TEXTURE_URL = "/images/home/what-we-do/igloo-floor.webp";

/**
 * Beside its shapes, as in the clone's room: the floor 0.73 of its own units to the shapes' model
 * units (Floor.js's scale; its shapes are the same size as ours), turned half round (its rotation),
 * and its top — the middle disc's — `top` up in its own units. The clone's floor turns its pieces
 * at `pace` of the clock, and a change of link spins them on by `kick`, easing out over `kickFor` s.
 */
const FLOOR = { scale: 0.73, top: 0.0825, pace: 0.5, kick: 4, kickFor: 3 };

/** igloo-floor.bin → a geometry in the floor's own units, as the clone has it */
function decodeFloor(buffer) {
  const headerLength = new DataView(buffer).getUint32(0, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, headerLength)));
  const { vertices, indices, scale } = header;
  let offset = 4 + headerLength;
  const take = (Type, count) => {
    const array = new Type(buffer, offset, count);
    offset += array.byteLength;
    return array;
  };
  const positions = take(Int16Array, vertices * 3);
  const uvs = take(Uint16Array, vertices * 2);
  const masks = take(Uint8Array, vertices);
  const iterations = take(Uint8Array, vertices);
  offset += offset % 2;
  const index = take(Uint16Array, indices);

  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new BufferAttribute(
      Float32Array.from(positions, (v) => (v / 32767) * scale),
      3,
    ),
  );
  geometry.setAttribute(
    "uv",
    new BufferAttribute(
      Float32Array.from(uvs, (v) => v / 65535),
      2,
    ),
  );
  geometry.setAttribute("animationmask", new BufferAttribute(Float32Array.from(masks), 1));
  geometry.setAttribute("iteration", new BufferAttribute(Float32Array.from(iterations), 1));
  geometry.setIndex(new BufferAttribute(index, 1));
  return geometry;
}

/** The clone's shader chunks the floor uses (shaders/chunks.js): rotate3D, falloffsmooth */
const glslChunks = /* glsl */ `
  mat4 rotation3D(vec3 axis, float angle) {
    axis = normalize(axis);
    float s = sin(angle);
    float c = cos(angle);
    float oc = 1.0 - c;
    return mat4(
      oc * axis.x * axis.x + c, oc * axis.x * axis.y - axis.z * s, oc * axis.z * axis.x + axis.y * s, 0.0,
      oc * axis.x * axis.y + axis.z * s, oc * axis.y * axis.y + c, oc * axis.y * axis.z - axis.x * s, 0.0,
      oc * axis.z * axis.x - axis.y * s, oc * axis.y * axis.z + axis.x * s, oc * axis.z * axis.z + c, 0.0,
      0.0, 0.0, 0.0, 1.0
    );
  }
  vec3 rotate3D(vec3 v, vec3 axis, float angle) {
    return (rotation3D(axis, angle) * vec4(v, 1.0)).xyz;
  }
  float falloffsmooth(float x, float start, float end, float margin, float progress) {
    float m = margin * sign(end - start);
    float p = mix(start - m, end, progress);
    return smoothstep(p + m, p, x);
  }
`;

/**
 * Floor.js's vertex shader: each ring's pieces tilt 0.03 rad round an axis that turns, bob and sit
 * a little low (animationmask, iteration). Then, in the scene: turned half round, its top at the
 * mesh's origin.
 */
const vertexShader = /* glsl */ `
  ${glslChunks}

  attribute float animationmask;
  attribute float iteration;

  uniform float uRotationTime;

  varying vec2 vUv;
  varying vec3 vPos;
  varying vec3 vPosOriginal;

  void main() {
    vUv = uv;
    vPosOriginal = position;

    vec3 pos = position;
    float t = uRotationTime;

    // animate individual pieces
    vec3 axis = normalize(vec3(0.0, 0.5, 1.0));
    axis = rotate3D(axis, vec3(0.0, 1.0, 0.0), t * 1.25 + iteration * 1.2);
    float angle = 0.03 * animationmask;
    pos = rotate3D(pos, axis, angle);

    pos.y -= sin(iteration - t) * 0.01 * animationmask;
    pos.y -= animationmask * 0.04;

    vPos = pos;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(-pos.x, pos.y - ${FLOOR.top.toFixed(4)}, -pos.z, 1.0);
  }
`;

/**
 * Floor.js's fragment shader: the baked colour, shaded across and lifted a touch; its fake shadow,
 * drifting; the blue in its low seams and a wave of it rolling round, both gone past the rings;
 * revealed from the middle out (uAlpha) and fading at the edge — to clear, or with uSolid to black,
 * opaque, so a starry sky stays behind it rather than showing through (Home's). For the bloom's
 * source (uBloomPass), the blue alone.
 */
const fragmentShader = /* glsl */ `
  ${glslChunks}

  uniform sampler2D tMap;
  uniform float uTime;
  uniform float uAlpha;
  uniform float uBloomPass;
  uniform float uSolid;

  varying vec2 vUv;
  varying vec3 vPos;
  varying vec3 vPosOriginal;

  void main() {
    float time = uTime;
    float posLen = length(vPos.xz);
    // baked texture
    vec3 color = texture2D(tMap, vUv).rgb;
    color *= mix(0.65, 1.0, vPos.x * 0.5 + 0.5);
    color += (vPos.x + 1.0) * 0.02;

    float radialGradient = smoothstep(1.4, 1.6, posLen);

    // animate alpha on scroll
    float alpha = falloffsmooth(posLen * 3.0, 0.0, 6.0, 3.0, uAlpha);

    // fade to distance — to clear, or (uSolid) to black, still covering what's behind
    float edge = smoothstep(1.99, 1.3, posLen);
    alpha *= mix(edge, 1.0, uSolid);

    // fake shadow
    float shadow = min(1.0, length(vPos * 1.5 + vec3(1.15, 0.0, -0.55)));
    shadow = pow(shadow, 2.0);
    shadow += sin(time * 3.3 + vPos.z * 5.0) * 0.1 + 0.1;
    shadow += sin(time * 3.1 + vPos.x * 4.0) * 0.1 + 0.1;
    shadow = mix(0.5, 1.0, shadow);
    color *= mix(vec3(0.5, 0.7, 1.0) * 0.1, vec3(1.0), shadow);

    vec3 blue = vec3(0.5, 0.7, 1.0);
    blue *= 1.0 - radialGradient;
    float glowModulation = smoothstep(0.087, -0.1, vPosOriginal.y);
    float animatedGlow = smoothstep(0.087, 0.05, vPosOriginal.y);
    animatedGlow *= sin(vPos.z * 5.0 + posLen * 10.0 - time * 0.75) * 0.5 + 0.5;
    vec3 glow = blue * glowModulation + blue * animatedGlow;
    color += glow;

    color *= mix(1.0, edge, uSolid);
    glow *= mix(1.0, edge, uSolid);

    gl_FragColor = vec4(mix(color, glow, uBloomPass), alpha);
  }
`;

/**
 * The floor, `mesh` placed by its owner (matrixAutoUpdate off): its top centred on the mesh's
 * origin, scaled by `radius` — model units to its own, as the clone has it beside its shapes.
 */
export class IglooFloor {
  constructor(geometry, texture) {
    this.radius = FLOOR.scale;
    // How far it reaches from its middle, in its own units: its far rim shows well above its top
    // through a near lens (particle-volume.js keeps it drawn while that's on screen)
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox;
    this.reach = Math.max(-min.x, max.x, -min.z, max.z);
    this.spin = { extra: 0 };
    this.material = new ShaderMaterial({
      uniforms: {
        tMap: { value: texture },
        uTime: { value: 0 },
        uRotationTime: { value: 0 },
        uAlpha: { value: 0 },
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

  /** Before each draw: the clock (seconds), and how present the floor is — revealed from its middle out */
  update(time, presence = 1) {
    const { uniforms } = this.material;
    uniforms.uTime.value = time;
    uniforms.uRotationTime.value = time * FLOOR.pace + this.spin.extra;
    uniforms.uAlpha.value = presence;
  }

  /** While drawing the bloom's source: the blue alone */
  setBloomPass(on) {
    this.material.uniforms.uBloomPass.value = on ? 1 : 0;
  }

  /** The shape changed (`direction` 1 on, −1 back): its pieces spin on, as the clone's do when its link changes */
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
    this.material.uniforms.tMap.value.dispose();
    this.material.dispose();
  }
}

/**
 * Its two files — the rings and their colour — fetched and decoded once a visit: every page with the
 * room builds its own floor from them, so the next page's is there at once (a failed load is tried again)
 */
let files = null;
function floorFiles() {
  files ??= Promise.all([
    fetch(FLOOR_URL).then((response) => {
      if (!response.ok) throw new Error(`${FLOOR_URL}: ${response.status}`);
      return response.arrayBuffer();
    }),
    new ImageLoader().loadAsync(TEXTURE_URL),
  ]).catch((error) => {
    files = null;
    throw error;
  });
  return files;
}

/** Fetches the floor's files ahead of the page that shows it (the menu, as its expertise pages fold open) */
export function preloadIglooFloor() {
  floorFiles().catch(() => {});
}

/** Loads the floor and its colour (see IglooFloor) — null if they can't load */
export async function loadIglooFloor({ anisotropy = 1 } = {}) {
  try {
    const [buffer, image] = await floorFiles();
    const texture = new Texture(image);
    texture.needsUpdate = true;
    texture.colorSpace = SRGBColorSpace;
    // Its colour reads top row first, as the clone's KTX2 did
    texture.flipY = false;
    texture.anisotropy = anisotropy;
    return new IglooFloor(decodeFloor(buffer), texture);
  } catch (error) {
    console.warn("IglooFloor could not load:", error);
    return null;
  }
}
