/*
 * One of the site's voxel shapes (shapes.js) as a 3D model built of particles, the way the hero's
 * ParticleVolume builds its own — lit beads that gather onto the shape, shimmer, scatter and light
 * up where the pointer sweeps through them, shiver at a click, while the model leans to face the
 * mouse — for a shape that's a small part of a page: the cart riding Meet Zcom's line.
 *
 * The hero's engine paints its own night sky behind its particles and blends them into it, so it
 * can't sit over a page. This one draws on a see-through canvas: solid beads, the nearer covering
 * the farther, nothing behind them — and it's far lighter, a few tens of thousands of beads moved
 * by springs on the page's thread only while something has disturbed them.
 *
 *   const shape = createParticleShape(host, { shape: "trolley" });   // null without WebGL 2
 *   shape.ride(position, degrees);   // how far it's ridden (px) — its speed shakes beads loose —
 *                                    // and how its host is turned, to find the pointer on it
 *   shape.destroy();
 *
 * It only runs while its host is on screen — and with reduced motion not at all: the model is
 * drawn once, whole.
 */
import {
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  Euler,
  NoBlending,
  PerspectiveCamera,
  Points,
  Quaternion,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderer,
} from "three";
import { gsap } from "@/lib/gsap";
import { shapes } from "@/lib/webgl/shapes";

/** How many beads, and a bead's width in voxels (never under `least` screen pixels) */
const PARTICLES = 26000;
const BEAD = { size: 0.34, least: 1.5 };

/** How the model is turned to the camera (radians): its right end towards us, seen a little from above */
const POSE = { yaw: -0.5, pitch: 0.3 };

/** The hero's lens, and the share of the canvas's width the shape's width takes — the rest is room for beads that stray */
const FOV = 30;
const FIT = 0.47;

/**
 * The light, from up on the left and a little in front (the camera's own axes): a face turned away
 * from it keeps `ambient` of the light, one facing it gets `diffuse` more; each bead is `speckle`
 * lighter or darker than its face, and round — its own shading `bead` of that
 */
const LIGHT = { from: [-0.4, 1, 0.45], ambient: 0.3, diffuse: 0.82, speckle: 0.16, bead: 0.3 };

/** It leans to face the mouse, as the hero's does: up to `y` radians either way, `x` up and down — all of it `reach` of the screen away — catching up over about `catchUp` seconds */
const TILT = { x: 0.2, y: 0.3, reach: 0.5, catchUp: 0.35 };

/** Riding: the speed (px a second) that counts as full, how far it turns into the ride then, and how quickly it settles */
const RIDE = { full: 1400, turn: 0.22, settle: 5 };

/** The settled beads' wander, in voxels */
const SHIMMER = 0.05;

/** This share of the beads float off the surface, up to `far` voxels out, wandering `wander` — and are the first left behind on a ride */
const STRAY = { share: 0.05, far: 2.6, wander: 0.45 };

/** Each bead is drawn back to its place on the shape: how hard, how soon it comes to rest (1: with no overshoot), and its top speed (voxels a second) */
const SPRING = { pull: 70, damp: 0.5, top: 60 };

/**
 * The pointer sweeping through: beads within `radius` voxels of it are thrown `share` of its speed
 * (never more than `most` voxels a second in a frame), `out` of that away from it and `along` of it
 * the way it's going. A bead moving `spark` voxels a second is fully lit (--color-particle-spark).
 */
const STIR = { radius: 3.4, share: 0.5, most: 36, out: 0.7, along: 0.6, spark: 26 };

/** A click on the shape throws every bead this fast (voxels a second), any way */
const SHIVER = 16;

/**
 * The entrance, the first time it's seen: the beads start anywhere in a ball `ball` times the shape's
 * box and drift onto it over `duration` seconds — the pull starting at `pull` of its strength, a
 * `swirl` turning them round the shape meanwhile. They come a few at a time, all of them there by
 * `shown` of the way, so it's a thin cloud that thickens into the shape, never a block — fading in
 * over `fade` seconds, in the glow colour first
 */
const GATHER = { duration: 2.4, ball: [1.5, 1.5, 3], pull: 0.05, swirl: 2.2, shown: 0.8, fade: 0.5 };

/** Below this (voxels a second, squared — and voxels from home, squared) everything has settled: the springs rest */
const REST = 0.0004;

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
  uniform float uDrive;
  uniform float uShown;
  uniform vec3 uLight;

  attribute float aSpeed;
  attribute vec4 aSeed;
  attribute vec2 aTrail;

  varying float vShade;
  varying float vSpeed;

  void main() {
    // The wander: each bead round its own small loop
    float angle = uTime * aSeed.y + aSeed.x;
    vec3 place = position + vec3(sin(angle), cos(angle * 1.3), sin(angle * 0.7 + 1.7)) * aSeed.z;

    // Riding, the loose ones trail behind and lift a little
    vec4 seen = modelViewMatrix * vec4(place, 1.0);
    seen.x -= uDrive * aTrail.x;
    seen.y += abs(uDrive) * aTrail.y;

    // Not come yet (the entrance): off the screen
    gl_Position = aSeed.x > uShown * 6.2832 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * seen;
    gl_PointSize = uSize;

    // Lit by where its face looks now, however the model's turned
    float lit = max(dot(normalize(normalMatrix * normal), uLight), 0.0);
    vShade = clamp(${LIGHT.ambient.toFixed(2)} + ${LIGHT.diffuse.toFixed(2)} * lit + aSeed.w, 0.0, 1.0);
    vSpeed = aSpeed;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColorLight;
  uniform vec3 uColorDark;
  uniform vec3 uColorFast;
  uniform vec3 uColorInitial;
  uniform vec3 uLight;
  uniform float uAlpha;
  uniform float uGlow;

  varying float vShade;
  varying float vSpeed;

  void main() {
    // A round bead, lit as a little ball
    vec2 uv = 2.0 * gl_PointCoord.xy - 1.0;
    float reach = dot(uv, uv);
    if (reach > 1.0) discard;
    vec3 n = vec3(uv.x, -uv.y, sqrt(1.0 - reach));
    float ball = 1.0 - ${LIGHT.bead.toFixed(2)} + ${LIGHT.bead.toFixed(2)} * max(dot(n, uLight), 0.0);

    vec3 color = mix(uColorDark, uColorLight, vShade * ball);
    // Lit up while it's moving fast, and in the glow it first appears in
    color = mix(color, uColorFast, smoothstep(0.25, 1.0, vSpeed) * (1.0 - uGlow));
    color = mix(color, uColorInitial, uGlow);

    gl_FragColor = vec4(color * uAlpha, uAlpha);
  }
`;

const hex = (value) => [1, 3, 5].map((at) => parseInt(value.slice(at, at + 2), 16) / 255);

/**
 * The beads' places: spread evenly over every outer face of the voxel shape — x right, y up, z
 * towards the camera, the shape centred on 0, in voxels — each with the way its face looks
 */
function scatter(name, count) {
  const { rows, depth } = shapes[name];
  const cols = Math.max(...rows.map((row) => row.length));
  const thick = (col, row) => depth[rows[row]?.[col]] ?? 0;
  // Every face: its area (voxels²), the way it looks, and a point on it
  const faces = [];

  rows.forEach((_, row) => {
    for (let col = 0; col < cols; col++) {
      const deep = thick(col, row);
      if (!deep) continue;
      const [x, y] = [col - cols / 2, rows.length / 2 - row - 1];
      faces.push([1, [0, 0, 1], () => [x + Math.random(), y + Math.random(), deep / 2]]);
      faces.push([1, [0, 0, -1], () => [x + Math.random(), y + Math.random(), -deep / 2]]);
      // Its sides show wherever the neighbour is thinner: a strip at the front and one at the back
      [
        [col + 1, row, [1, 0, 0], () => [x + 1, y + Math.random()]],
        [col - 1, row, [-1, 0, 0], () => [x, y + Math.random()]],
        [col, row - 1, [0, 1, 0], () => [x + Math.random(), y + 1]],
        [col, row + 1, [0, -1, 0], () => [x + Math.random(), y]],
      ].forEach(([nextCol, nextRow, normal, edge]) => {
        const next = thick(nextCol, nextRow);
        if (next >= deep) return;
        faces.push([
          deep - next,
          normal,
          () => {
            const z = next / 2 + (Math.random() * (deep - next)) / 2;
            return [...edge(), Math.random() < 0.5 ? z : -z];
          },
        ]);
      });
    }
  });

  const area = faces.reduce((sum, [share]) => sum + share, 0);
  const home = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  let made = 0;
  let passed = 0;
  for (const [share, normal, point] of faces) {
    passed += share;
    const upTo = Math.round((passed / area) * count);
    for (; made < upTo; made++) {
      home.set(point(), made * 3);
      normals.set(normal, made * 3);
    }
  }
  return { home, normals, cols, rows: rows.length, deep: Math.max(...Object.values(depth)) };
}

export function createParticleShape(host, { shape = "cart" } = {}) {
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";

  let renderer;
  try {
    // Throws without WebGL 2
    renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      stencil: false,
      powerPreference: "low-power",
    });
  } catch (error) {
    console.warn("ParticleShape could not start:", error);
    return null;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  host.append(canvas);

  // With reduced motion it's simply there: whole and still, drawn once
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const count = PARTICLES;
  const { home, normals, cols, rows, deep } = scatter(shapes[shape] ? shape : "cart", count);
  const position = new Float32Array(count * 3);
  const velocity = new Float32Array(count * 3);
  const speed = new Float32Array(count);
  const stiff = new Float32Array(count);
  // Each bead's own: its wander's phase, rate and reach, and how much lighter or darker it is than its face
  const seed = new Float32Array(count * 4);
  // And how far it trails and lifts on a ride
  const trail = new Float32Array(count * 2);

  for (let i = 0; i < count; i++) {
    const stray = Math.random() < STRAY.share;
    if (stray) {
      // Off the surface, the way its face looks — most of them only just
      const out = Math.random() ** 2 * STRAY.far;
      for (let axis = 0; axis < 3; axis++) home[i * 3 + axis] += normals[i * 3 + axis] * out;
    }
    stiff[i] = 0.5 + Math.random();
    seed.set(
      [
        Math.random() * Math.PI * 2,
        0.6 + Math.random() * 1.6,
        stray ? STRAY.wander * (0.4 + Math.random()) : SHIMMER,
        (Math.random() - 0.5) * LIGHT.speckle,
      ],
      i * 4,
    );
    trail.set(
      stray ? [2 + Math.random() * 6, Math.random() * 3] : [Math.random() ** 4 * 1.6, Math.random() ** 4],
      i * 2,
    );
    // Where it starts: on the shape with reduced motion, anywhere in a ball round it otherwise
    const [along, round, out] = [Math.random() * 2 - 1, Math.random() * Math.PI * 2, Math.cbrt(Math.random()) / 2];
    const ring = Math.sqrt(1 - along * along);
    [ring * Math.cos(round), along, ring * Math.sin(round)].forEach((way, axis) => {
      const span = [cols, rows, deep][axis] * GATHER.ball[axis];
      position[i * 3 + axis] = still ? home[i * 3 + axis] : way * out * span;
    });
  }

  const geometry = new BufferGeometry();
  const positionAttribute = new BufferAttribute(position, 3).setUsage(DynamicDrawUsage);
  const speedAttribute = new BufferAttribute(speed, 1).setUsage(DynamicDrawUsage);
  geometry.setAttribute("position", positionAttribute);
  geometry.setAttribute("normal", new BufferAttribute(normals, 3));
  geometry.setAttribute("aSpeed", speedAttribute);
  geometry.setAttribute("aSeed", new BufferAttribute(seed, 4));
  geometry.setAttribute("aTrail", new BufferAttribute(trail, 2));

  // The hero's colours (globals.css), used as they are: the page's own sRGB
  const style = getComputedStyle(host);
  const token = (name, fallback) => ({ value: new Vector3(...hex(style.getPropertyValue(name).trim() || fallback)) });
  const uniforms = {
    uTime: { value: 0 },
    uSize: { value: 2 },
    uDrive: { value: 0 },
    uShown: { value: still ? 1 : 0 },
    uAlpha: { value: still ? 1 : 0 },
    uGlow: { value: still ? 0 : 1 },
    uLight: { value: new Vector3(...LIGHT.from).normalize() },
    uColorLight: token("--color-particle", "#bdc6d4"),
    uColorDark: token("--color-particle-shade", "#222b42"),
    uColorFast: token("--color-particle-spark", "#d7ebfa"),
    uColorInitial: token("--color-particle-glow", "#b5d5ff"),
  };
  const material = new ShaderMaterial({ uniforms, vertexShader, fragmentShader, blending: NoBlending });
  const points = new Points(geometry, material);
  // Its beads move: never guessed off screen from where they started
  points.frustumCulled = false;

  const scene = new Scene();
  scene.add(points);
  const camera = new PerspectiveCamera(FOV, 1, 1, 1000);
  const tan = Math.tan((FOV * Math.PI) / 360);
  const euler = new Euler(POSE.pitch, POSE.yaw, 0, "XYZ");
  points.quaternion.setFromEuler(euler);

  const state = { gather: still ? 1 : 0 };
  // The mouse on the page (client px), null while it's off it; its place on the canvas (-1 to 1) this frame and last
  let mouse = null;
  const pointer = { x: 0, y: 0, lastX: 0, lastY: 0, known: false };
  const lean = { x: 0, y: 0 };
  let size = { width: 0, height: 0 };
  let distance = 100;
  let clock = 0;
  let ridden = null;
  let turn = 0;
  let moved = 0;
  let drive = 0;
  let running = false;
  let awake = !still;
  let gathering = null;

  const origin = new Vector3();
  const ray = new Vector3();
  const sweep = new Vector3();
  const unturned = new Quaternion();

  /** The springs: every bead drawn home, thrown by the pointer's sweep if there's one (voxels a second, in the model's own axes) */
  const simulate = (delta, kick) => {
    const pull = SPRING.pull * (GATHER.pull + (1 - GATHER.pull) * state.gather ** 2);
    const swirl = GATHER.swirl * (1 - state.gather) * delta;
    const radius = STIR.radius ** 2;
    let energy = 0;

    for (let i = 0; i < count; i++) {
      const p = i * 3;
      let [x, y, z] = [position[p], position[p + 1], position[p + 2]];
      let [vx, vy, vz] = [velocity[p], velocity[p + 1], velocity[p + 2]];

      if (kick) {
        // How far it is from the line through the pointer, into the screen
        const [ax, ay, az] = [x - origin.x, y - origin.y, z - origin.z];
        const along = ax * ray.x + ay * ray.y + az * ray.z;
        const [ox, oy, oz] = [ax - ray.x * along, ay - ray.y * along, az - ray.z * along];
        const off = ox * ox + oy * oy + oz * oz;
        if (off < radius) {
          const far = Math.sqrt(off);
          const share = (1 - far / STIR.radius) ** 2 * kick;
          const out = (share * STIR.out) / (far + 0.001);
          vx += ox * out + sweep.x * share * STIR.along;
          vy += oy * out + sweep.y * share * STIR.along;
          vz += oz * out + sweep.z * share * STIR.along;
        }
      }

      const [dx, dy, dz] = [home[p] - x, home[p + 1] - y, home[p + 2] - z];
      const k = pull * stiff[i];
      const c = 2 * SPRING.damp * Math.sqrt(k);
      vx += (dx * k - vx * c) * delta - z * swirl;
      vy += (dy * k - vy * c) * delta;
      vz += (dz * k - vz * c) * delta + x * swirl;

      let fast = vx * vx + vy * vy + vz * vz;
      if (fast > SPRING.top ** 2) {
        const slow = SPRING.top / Math.sqrt(fast);
        vx *= slow;
        vy *= slow;
        vz *= slow;
        fast = SPRING.top ** 2;
      }

      position[p] = x + vx * delta;
      position[p + 1] = y + vy * delta;
      position[p + 2] = z + vz * delta;
      velocity[p] = vx;
      velocity[p + 1] = vy;
      velocity[p + 2] = vz;
      speed[i] = Math.sqrt(fast) / STIR.spark;
      energy = Math.max(energy, fast, dx * dx + dy * dy + dz * dz);
    }

    // Settled: each bead exactly home, and the springs rest till something disturbs them
    if (energy < REST && state.gather >= 1 && !kick) {
      position.set(home);
      velocity.fill(0);
      speed.fill(0);
      awake = false;
    }
    positionAttribute.needsUpdate = true;
    speedAttribute.needsUpdate = true;
  };

  /** The pointer's sweep through the model this frame: sets the line through it and its way (model axes), returns how hard it throws */
  const sweepThrough = (delta) => {
    if (!mouse || !size.width) return (pointer.known = false) || 0;
    // From the host's middle (its box's, however it's turned), turned back to the host's own way up
    const rect = host.getBoundingClientRect();
    const [dx, dy] = [mouse.x - rect.left - rect.width / 2, mouse.y - rect.top - rect.height / 2];
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const x = ((dx * cos + dy * sin) / host.clientWidth) * 2;
    const y = (-(dy * cos - dx * sin) / host.clientHeight) * 2;
    const [wasX, wasY, known] = [pointer.x, pointer.y, pointer.known];
    Object.assign(pointer, { x, y, known: true });
    if (!known || Math.abs(x) > 1.2 || Math.abs(y) > 1.2 || (x === wasX && y === wasY)) return 0;

    const aspect = size.width / size.height;
    unturned.copy(points.quaternion).invert();
    origin.set(0, 0, distance).applyQuaternion(unturned);
    ray
      .set(x * tan * aspect, y * tan, -1)
      .normalize()
      .applyQuaternion(unturned);
    // How fast it's going across the shape, in voxels a second
    sweep.set((x - wasX) * tan * aspect * distance, (y - wasY) * tan * distance, 0).divideScalar(delta);
    const fast = sweep.length();
    sweep.divideScalar(fast || 1).applyQuaternion(unturned);
    return Math.min(fast * STIR.share, STIR.most);
  };

  const render = () => {
    uniforms.uTime.value = clock;
    uniforms.uDrive.value = drive;
    renderer.render(scene, camera);
  };

  const tick = (_time, deltaTime) => {
    const delta = Math.min(deltaTime / 1000, 1 / 30);
    clock += delta;

    // Its speed along the ride, eased: beads trail behind, and it turns a little the way it goes
    const riding = Math.min(1, Math.max(-1, moved / Math.max(delta, 1 / 240) / RIDE.full));
    moved = 0;
    drive += (riding - drive) * (1 - Math.exp(-delta * RIDE.settle));

    // It leans to face the mouse, from wherever it is on the screen
    const aim = { x: 0, y: 0 };
    if (mouse) {
      const rect = host.getBoundingClientRect();
      const reach = (value, span) => Math.min(1, Math.max(-1, value / (span * TILT.reach)));
      aim.y = TILT.y * reach(mouse.x - rect.left - rect.width / 2, window.innerWidth);
      aim.x = TILT.x * reach(mouse.y - rect.top - rect.height / 2, window.innerHeight);
    }
    const catchUp = 1 - Math.exp(-delta / TILT.catchUp);
    lean.x += (aim.x - lean.x) * catchUp;
    lean.y += (aim.y - lean.y) * catchUp;
    euler.set(POSE.pitch + lean.x, POSE.yaw + lean.y + drive * RIDE.turn, 0);
    points.quaternion.setFromEuler(euler);

    const kick = sweepThrough(delta);
    if (kick) awake = true;
    if (awake) simulate(delta, kick);

    // Fading in, in the glow first
    uniforms.uAlpha.value = Math.min(1, (state.gather * GATHER.duration) / GATHER.fade);
    uniforms.uGlow.value = (1 - state.gather) ** 3;
    uniforms.uShown.value = Math.min(1, state.gather / GATHER.shown);
    render();
  };

  const onMove = (event) => {
    if (event.pointerType === "mouse") mouse = { x: event.clientX, y: event.clientY };
  };
  const onLeave = () => {
    mouse = null;
  };
  // A click on it: every bead shivers
  const onDown = (event) => {
    const rect = host.getBoundingClientRect();
    const [dx, dy] = [event.clientX - rect.left - rect.width / 2, event.clientY - rect.top - rect.height / 2];
    if (Math.abs(dx) > rect.width / 3 || Math.abs(dy) > rect.height / 3) return;
    for (let i = 0; i < count * 3; i++) velocity[i] += (Math.random() - 0.5) * 2 * SHIVER;
    awake = true;
  };

  const run = (on) => {
    if (still || on === running) return;
    running = on;
    if (on) {
      gathering ??= gsap.to(state, { gather: 1, duration: GATHER.duration, ease: "none" });
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onDown, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
      gsap.ticker.add(tick);
    } else {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      gsap.ticker.remove(tick);
      mouse = null;
    }
  };

  // Only while it's on screen
  const watch = new IntersectionObserver(([entry]) => run(entry.isIntersecting));
  watch.observe(host);

  // Sharp on any screen, never more than twice its CSS size; the camera stands back till the shape is FIT of the view's width
  const resize = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    if (!width || !height || (width === size.width && height === size.height)) return;
    size = { width, height };
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    distance = cols / (FIT * camera.aspect * 2 * tan);
    camera.position.z = distance;
    camera.updateProjectionMatrix();
    // A voxel's height on screen, in the drawing's own pixels
    const voxel = (height * ratio) / (2 * distance * tan);
    uniforms.uSize.value = Math.max(BEAD.size * voxel, BEAD.least);
    render();
  });
  resize.observe(host);

  return {
    ride(position, degrees = 0) {
      if (ridden !== null) moved += position - ridden;
      ridden = position;
      turn = (degrees * Math.PI) / 180;
    },
    destroy() {
      run(false);
      gathering?.kill();
      watch.disconnect();
      resize.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
