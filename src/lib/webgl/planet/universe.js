import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  Mesh,
  PerspectiveCamera,
  Points,
  Quaternion,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
} from "three";
import { createNoise3D, seededRandom } from "@/lib/webgl/noise";

/*
 * The Home hero's sky: deep space over the planet. A black sky of stars that twinkle — the
 * brightest with spikes of light — and the Milky Way's faint band across it, the whole sky
 * wheeling slowly about its pole; now and then a shooting star streaks past.
 *
 * It has a scene of its own, drawn under the hero's (post.js composites it wherever the scene left
 * the frame clear), and a camera that turns and zooms as the hero's does but never moves: the sky
 * is infinitely far. Everything in it is made here, from seeded noise — nothing to load.
 */

/** How far away the sky's things sit, in its own scene's units */
const FAR = 500;

/** The sky wheels slowly about its pole — above the view (azimuth, elevation in degrees; the hero looks along −z) — one turn in `period` s */
const WHEEL = { azimuth: -12, elevation: 58, period: 900 };

/** Stars: how many, their size in px (faint → bright), and the brightest share, drawn larger with spikes */
const STARS = { count: 5600, size: [1.5, 4.6], spikeSize: 22, spikes: 0.016, twinkle: 1 };

/**
 * Phones (`small`): a sparser sky of only fine stars — no large spiked ones — twinkling gently (the
 * user, 2026-12-17: "reduce the universe stars for mobile… some mini stars… less count"; at full
 * strength thousands of tiny points twinkling and wheeling across a phone read as a flicker)
 */
const SMALL_STARS = { count: 1100, size: [1.1, 2.4], spikes: 0, twinkle: 0.3 };

/** The Milky Way: a band through these two directions, its width (sine of the latitude) and strength */
const MILKY_WAY = {
  through: [new Vector3(0.05, 0.12, -1), new Vector3(0.78, 0.62, -0.1)],
  width: 0.11,
  strength: 0.075,
};

/** Shooting stars: at most `max` at once, one every `every` s (`everySmall` on phones), each `duration` s and `length` rad long */
const SHOOTING = {
  max: 3,
  every: [2.2, 6],
  everySmall: [6, 14],
  duration: [0.5, 1.05],
  length: [0.1, 0.22],
  width: 2.6,
};

const range = (random, [a, b]) => a + (b - a) * random();
const degToRad = (d) => (d * Math.PI) / 180;
const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** A direction from the hero's view: azimuth (+ right) and elevation, in radians */
const direction = (azimuth, elevation, out = new Vector3()) =>
  out.set(Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation), -Math.cos(azimuth) * Math.cos(elevation));

function gaussian(random) {
  const u = 1 - random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * random());
}

/**
 * The stars, as points on the far sphere: denser along the Milky Way, most faint, a few bright and
 * coloured — `spikes` of them (a share) the brightest, with spikes of light; `brightness` scales the rest
 */
function createStars(
  random,
  count,
  plane,
  { spikes: spikeShare = STARS.spikes, brightness: gain = 1, size = STARS.size, twinkle = STARS.twinkle } = {},
) {
  const positions = new Float32Array(count * 3);
  const looks = new Float32Array(count * 4); // brightness, twinkle speed, phase, spikes
  const colors = new Float32Array(count * 3);
  const dir = new Vector3();
  for (let i = 0; i < count; i++) {
    dir.set(gaussian(random), gaussian(random), gaussian(random)).normalize();
    // A third of them crowd towards the band
    if (random() < 0.34) dir.addScaledVector(plane, -dir.dot(plane) * 0.8).normalize();
    positions.set([dir.x * FAR, dir.y * FAR, dir.z * FAR], i * 3);
    const brightness = Math.pow(random(), 3.2) * gain;
    const spikes = random() < spikeShare ? 1 : 0;
    looks.set([spikes ? 0.85 + 0.15 * random() : brightness, 0.8 + random() * 2.6, random() * 6.28, spikes], i * 4);
    const hue = random();
    colors.set(hue < 0.16 ? [1, 0.82, 0.64] : hue < 0.48 ? [1, 0.97, 0.94] : [0.74, 0.84, 1], i * 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("aLook", new BufferAttribute(looks, 4));
  geometry.setAttribute("aColor", new BufferAttribute(colors, 3));
  const material = new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixel: { value: 1 },
      uOpacity: { value: 0 },
      uSize: { value: new Vector2(...size) },
      uTwinkle: { value: twinkle },
      uSpikeSize: { value: STARS.spikeSize },
    },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPixel;
      uniform vec2 uSize;
      uniform float uSpikeSize;
      uniform float uTwinkle;
      attribute vec4 aLook;
      attribute vec3 aColor;
      varying vec3 vColor;
      varying float vSpikes;
      void main() {
        float b = aLook.x;
        // Scintillation: two beats out of step, the faint stars twinkling the most
        float twinkle = 0.5 + 0.5 * uTwinkle * sin(uTime * aLook.y + aLook.z) * sin(uTime * aLook.y * 0.63 + aLook.z * 2.7);
        float light = b * mix(0.45 + 0.55 * twinkle, 0.8 + 0.2 * twinkle, b);
        // Even the faintest a pinprick, so the black is full of stars
        vColor = aColor * (0.07 + 1.15 * light);
        vSpikes = aLook.w;
        gl_PointSize = (aLook.w > 0.5 ? uSpikeSize : mix(uSize.x, uSize.y, pow(b, 0.6))) * uPixel;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vSpikes;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float d = length(p) * 2.0;
        float light;
        if (vSpikes > 0.5) {
          // A bright star: a hot core, a soft halo and four spikes of light
          float core = exp(-d * d * 60.0);
          float halo = exp(-d * 7.0) * 0.35;
          float spikes = exp(-abs(p.x) * 90.0) * exp(-abs(p.y) * 7.0) + exp(-abs(p.y) * 90.0) * exp(-abs(p.x) * 7.0);
          light = core + halo + spikes * 0.7;
        } else {
          light = exp(-d * d * 5.0);
        }
        gl_FragColor = vec4(vColor * light * uOpacity, 1.0);
      }
    `,
  });
  return new Points(geometry, material);
}

/**
 * The Milky Way: a dense sphere whose every vertex is given the band's light once, here — its
 * clouds, its dark lanes, its cooler arms and paler core — so drawing it costs only the blend of
 * its colours (the sky wheels it about; its pattern never changes)
 */
function createMilkyWay(plane, core) {
  const geometry = new SphereGeometry(FAR * 1.1, 192, 96);
  const noise = createNoise3D(7);
  const fbm = (x, y, z) => {
    let sum = 0;
    let amplitude = 0.5;
    for (let i = 0; i < 4; i++) {
      sum += amplitude * noise(x, y, z);
      x *= 2.07;
      y *= 2.07;
      z *= 2.07;
      amplitude *= 0.5;
    }
    return sum;
  };
  const { width, strength } = MILKY_WAY;
  const position = geometry.attributes.position;
  const glows = new Float32Array(position.count * 3);
  const d = new Vector3();
  for (let i = 0; i < position.count; i++) {
    d.fromBufferAttribute(position, i).normalize();
    const lat = d.dot(plane);
    const band = Math.exp((-lat * lat) / (width * width));
    if (band < 0.002) continue;
    const clouds = fbm(d.x * 3.2, d.y * 3.2, d.z * 3.2) * 0.5 + 0.5;
    const lanes =
      smoothstep(0.42, 0.75, fbm(d.x * 5.5 + 3.1, d.y * 5.5 + 3.1, d.z * 5.5 + 3.1) * 0.5 + 0.5) *
      Math.exp((-lat * lat) / (width * width * 0.18));
    const atCore = Math.pow(Math.max(d.dot(core), 0), 5);
    const glow = band * (0.25 + 0.75 * clouds * clouds) * (1 - 0.8 * lanes) * (0.5 + 1.6 * atCore) * strength;
    const pale = atCore * 0.6;
    glows.set([(0.3 + 0.55 * pale) * glow, (0.37 + 0.43 * pale) * glow, (0.85 - 0.03 * pale) * glow], i * 3);
  }
  geometry.setAttribute("aGlow", new BufferAttribute(glows, 3));
  const material = new ShaderMaterial({
    uniforms: { uOpacity: { value: 0 } },
    side: BackSide,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec3 aGlow;
      varying vec3 vColor;
      void main() {
        vColor = aGlow;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      void main() {
        gl_FragColor = vec4(vColor * uOpacity, 1.0);
      }
    `,
  });
  return new Mesh(geometry, material);
}

/**
 * The shooting stars: quads drawn in screen space between a head and a tail on the sky, `width`
 * px at the head, thinning to the tail
 */
function createStreaks(count) {
  const vertices = count * 4;
  const geometry = new BufferGeometry();
  const attribute = (size) => new BufferAttribute(new Float32Array(vertices * size), size).setUsage(DynamicDrawUsage);
  geometry.setAttribute("position", attribute(3));
  geometry.setAttribute("aOther", attribute(3));
  geometry.setAttribute("aLook", attribute(4)); // side (±1), head (0 tail – 1 head), alpha, width
  const index = new Uint16Array(count * 6);
  for (let k = 0; k < count; k++)
    index.set(
      [0, 1, 2, 2, 1, 3].map((n) => n + k * 4),
      k * 6,
    );
  geometry.setIndex(new BufferAttribute(index, 1));
  const material = new ShaderMaterial({
    uniforms: { uViewport: { value: new Vector2(1, 1) }, uOpacity: { value: 0 } },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform vec2 uViewport;
      attribute vec3 aOther;
      attribute vec4 aLook;
      varying float vAcross;
      varying float vHead;
      varying float vAlpha;
      void main() {
        vec4 clip = projectionMatrix * viewMatrix * vec4(position, 1.0);
        vec4 other = projectionMatrix * viewMatrix * vec4(aOther, 1.0);
        vec2 a = clip.xy / clip.w * uViewport * 0.5;
        vec2 b = other.xy / other.w * uViewport * 0.5;
        vec2 along = b - a;
        along = dot(along, along) > 1e-6 ? normalize(along) : vec2(1.0, 0.0);
        // From the head, "along" points back: its side flips, so each edge runs straight down the streak
        float side = aLook.x * (aLook.y > 0.5 ? -1.0 : 1.0);
        vec2 across = vec2(-along.y, along.x) * side * aLook.w * mix(0.2, 1.0, aLook.y) * 0.5;
        clip.xy += across / (uViewport * 0.5) * clip.w;
        vAcross = aLook.x;
        vHead = aLook.y;
        vAlpha = aLook.z;
        gl_Position = clip;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying float vAcross;
      varying float vHead;
      varying float vAlpha;
      void main() {
        float core = 1.0 - abs(vAcross);
        float fade = pow(vHead, 2.4);
        float light = smoothstep(0.0, 1.0, core) * fade * vAlpha * uOpacity;
        gl_FragColor = vec4((vec3(0.72, 0.84, 1.0) + vec3(0.6) * pow(core, 8.0)) * light, 1.0);
      }
    `,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;

  /** Sets streak `k`: its head and tail (sky points), its alpha and its width (px) — 0 alpha hides it */
  function set(k, head, tail, alpha, width) {
    const { position, aOther, aLook } = geometry.attributes;
    for (let v = 0; v < 4; v++) {
      const isHead = v >= 2;
      const at = isHead ? head : tail;
      const other = isHead ? tail : head;
      const i = k * 4 + v;
      position.setXYZ(i, at.x, at.y, at.z);
      aOther.setXYZ(i, other.x, other.y, other.z);
      aLook.setXYZW(i, v % 2 ? 1 : -1, isHead ? 1 : 0, alpha, width);
    }
  }
  return { mesh, set };
}

/**
 * The night's own glow behind the stars, for a sky that isn't black (the designer's closing call: its
 * thin haze lit by the moon): `horizon` low down, `zenith` by `rise` (the sine of its elevation) —
 * colours as the finish shows them (display-linear: it's laid under the scene after its tone mapping)
 */
function createGlow({ horizon, zenith, rise }) {
  const mesh = new Mesh(
    new SphereGeometry(FAR * 2, 32, 16),
    new ShaderMaterial({
      uniforms: { uHorizon: { value: new Vector3(...horizon) }, uZenith: { value: new Vector3(...zenith) } },
      side: BackSide,
      depthTest: false,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uHorizon;
        uniform vec3 uZenith;
        varying vec3 vDir;
        void main() {
          gl_FragColor = vec4(mix(uHorizon, uZenith, smoothstep(0.0, ${rise.toFixed(3)}, vDir.y)), 1.0);
        }
      `,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return mesh;
}

/**
 * The sky. `small` screens get fewer stars; without `milkyWay` it's the plain starfield; `starfield`
 * thins it ({ count: a share of the stars, spikes: the share with spikes, brightness }); `glow` lays the
 * night's glow behind it (createGlow)
 */
export function createUniverse({ small = false, milkyWay: band = true, starfield = {}, glow = null } = {}) {
  const random = seededRandom(17);
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 1, FAR * 3);

  // The band's plane and its core's direction, in the sky's frame
  const plane = new Vector3().crossVectors(...MILKY_WAY.through).normalize();
  const core = MILKY_WAY.through[0].clone().normalize();

  const wheel = new Group();
  const milkyWay = createMilkyWay(plane, core);
  milkyWay.renderOrder = 0;
  milkyWay.visible = band;
  const count = Math.round((small ? SMALL_STARS.count : STARS.count) * (starfield.count ?? 1));
  const stars = createStars(random, count, plane, small ? { ...starfield, ...SMALL_STARS } : starfield);
  stars.renderOrder = 1;
  stars.frustumCulled = false;
  wheel.add(milkyWay, stars);

  const streaks = createStreaks(SHOOTING.max);
  streaks.mesh.renderOrder = 2;
  scene.add(wheel, streaks.mesh);
  const night = glow && createGlow(glow);
  if (night) scene.add(night);

  // What's in flight: each shooting star's path and timing
  const shooting = Array.from({ length: SHOOTING.max }, () => ({ live: false }));
  const every = small ? SHOOTING.everySmall : SHOOTING.every;
  let nextShooting = range(random, every);
  const head = new Vector3();
  const tail = new Vector3();
  const pole = direction(degToRad(WHEEL.azimuth), degToRad(WHEEL.elevation));
  const turn = new Quaternion();

  /** A point on the sky between two directions, `t` of the way */
  const between = (from, to, t, out) => out.lerpVectors(from, to, t).normalize().multiplyScalar(FAR);

  function launch(star, time) {
    const azimuth = degToRad(range(random, [-32, 32]));
    const elevation = degToRad(range(random, [6, 30]));
    const angle = degToRad(range(random, [-160, -20]));
    const length = range(random, SHOOTING.length);
    star.from = direction(azimuth, elevation);
    star.to = direction(azimuth + Math.cos(angle) * length, elevation + Math.sin(angle) * length);
    star.start = time;
    star.duration = range(random, SHOOTING.duration);
    star.live = true;
  }

  /**
   * Aims the sky's camera as the hero's and moves the sky on: `camera` the hero's, `time` seconds,
   * `pixelRatio`, the drawing buffer's `width` × `height`, `opacity` 0–1 (the planet falling away)
   */
  function update({ camera: view, time, pixelRatio, width, height, opacity }) {
    if (camera.fov !== view.fov || camera.aspect !== view.aspect || camera.zoom !== view.zoom) {
      camera.fov = view.fov;
      camera.aspect = view.aspect;
      camera.zoom = view.zoom;
      camera.updateProjectionMatrix();
    }
    camera.quaternion.copy(view.quaternion);
    camera.updateMatrixWorld();

    // The sky wheels about its pole
    wheel.quaternion.copy(turn.setFromAxisAngle(pole, (-time * Math.PI * 2) / WHEEL.period));

    for (const material of [milkyWay.material, stars.material, streaks.mesh.material]) {
      material.uniforms.uOpacity.value = opacity;
    }
    stars.material.uniforms.uTime.value = time;
    stars.material.uniforms.uPixel.value = pixelRatio;
    streaks.mesh.material.uniforms.uViewport.value.set(width, height);

    // Shooting stars: one now and then, racing across and fading
    if (time >= nextShooting) {
      const free = shooting.find((star) => !star.live);
      if (free) launch(free, time);
      nextShooting = time + range(random, every);
    }
    shooting.forEach((star, k) => {
      const t = star.live ? (time - star.start) / star.duration : 1;
      if (t >= 1 || t < 0) {
        star.live = false;
        streaks.set(k, head.set(0, 0, -FAR), tail.set(0, 0, -FAR), 0, 0);
        return;
      }
      const run = 1 - Math.pow(1 - t, 2);
      between(star.from, star.to, run, head);
      between(star.from, star.to, Math.max(0, run - 0.45), tail);
      const alpha = Math.min(1, t * 6) * (1 - Math.max(0, (t - 0.6) / 0.4));
      streaks.set(k, head, tail, alpha, SHOOTING.width);
    });
    const { position, aOther, aLook } = streaks.mesh.geometry.attributes;
    position.needsUpdate = aOther.needsUpdate = aLook.needsUpdate = true;
  }

  return {
    scene,
    camera,
    update,
    dispose() {
      scene.traverse((object) => {
        object.geometry?.dispose();
        object.material?.dispose();
      });
    },
  };
}
