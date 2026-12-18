import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DataTexture,
  Group,
  LinearMipmapLinearFilter,
  LineSegments,
  NearestFilter,
  Points,
  RepeatWrapping,
  RGBAFormat,
  ShaderMaterial,
  SRGBColorSpace,
} from "three";
import { CustomEase, gsap } from "@/lib/gsap";
import { glslFalloff } from "@/lib/webgl/glsl";
import { seededRandom } from "@/lib/webgl/noise";

/*
 * The Home hero's intro, played on the gate. Out of black the gate's outline draws itself in fine
 * white lines, top to bottom, inside a lattice of flickering lines that spreads out through the air
 * from the gate — a cage of cells and their diagonals, small two-digit readouts ticking over at its
 * nodes as the wave passes them. The bricks come in behind a front of blue light, from the top down
 * (bricks.js MATERIALIZE). A ring of blue triangles races out over the empty ground and the land
 * comes in behind it, its front glowing (planet/terrain.js), the far land and the stars fading up.
 * Then the camera, which has been looking down on it all from high over the gate, comes down to the
 * rest view, the outline and the lattice fade, the plexus joins the bricks' push and the pointer gets
 * its look around; at 4.5 s the hero's words come in (`onUi`).
 *
 * `state` holds what the timeline moves, and brick-world.js hands it to the bricks, the land, the
 * sky and the finish each frame; the lattice, the readouts and the outline are drawn here. All of
 * it is made here — the lattice (LATTICE), its readouts' digits, the triangles and the mosaic noise
 * the fronts are cut with (TEXTURES) — nothing loaded.
 */

/** The intro's eases, registered once */
const EASES = {
  "intro-inOut1": "M0,0 C0.5,0 0.1,1 1,1",
  "intro-inOut3": "M0,0 C0.6,0 0,1 1,1",
  "intro-inOut4": "M0,0 C0.4,0 -0.06,1 1,1",
  "intro-ease-1": "M0,0 C0.662,0.073 0.047,1 1,1",
};
let easesReady = false;
function registerEases() {
  if (easesReady) return;
  easesReady = true;
  for (const [name, path] of Object.entries(EASES)) CustomEase.create(name, path, { precision: 2 });
}

/**
 * Where everything starts: the land, the bricks and the lattice not there yet, the sky dark, the
 * bloom up by half (its 1.5), the camera on its intro view. `ui` is when the hero's words come in.
 */
const START = {
  fade: 0,
  touch: 0,
  outline: 0,
  outlineAlpha: 1,
  cage: 0,
  cageAlpha: 0,
  cageVisible: true,
  digits: 0,
  digitsAlpha: 1,
  digitsVisible: true,
  materialize: 0,
  breath: 0,
  near: 0,
  far: 0,
  wave: 0,
  wave2: 0,
  sky: 0,
  bloom: 1.5,
  grade: 0,
  weight: 0,
  crystals: 0,
};
const UI_AT = 4.5;

/**
 * The crystals come last (the user, 2026-12-14: "appear after my overall hero section animation"):
 * once the camera has come down (`at` s, where its move ends) they rise out of the snow, over
 * `duration` s
 */
const CRYSTALS_IN = { at: 7.5, duration: 1.6, ease: "power3.out" };

/**
 * Scrolled during the intro (the page isn't held while it plays): the
 * rest of it plays out `speed` times as fast, picking up speed over `ramp` s — so the lattice and
 * the outline don't hang over the story, and the camera comes down to it
 */
const HURRY = { speed: 5, ramp: 0.4 };

/** The lattice's and the readouts' shockwave: out from the gate to 20 units, 5 deep */
const glslShockwave = /* glsl */ `
  ${glslFalloff}
  float shockwave(vec3 worldPosition, float progress) {
    return falloff(length(worldPosition), 0.0, 20.0, 5.0, progress);
  }
`;

/** The lattice: white, as bright as its alpha, revealed by the shockwave, each line flickering on its own beat */
function createCage(geometry) {
  const material = new ShaderMaterial({
    uniforms: { uProgress: { value: 0 }, uAlpha: { value: 0 }, uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec3 centre;
      attribute float flicker;
      varying vec3 vWorldPos;
      varying float vFlicker;
      void main() {
        vFlicker = flicker;
        vWorldPos = (modelMatrix * vec4(centre, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uProgress;
      uniform float uAlpha;
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vFlicker;
      ${glslShockwave}
      void main() {
        float alpha = uAlpha;
        alpha *= shockwave(vWorldPos, uProgress);
        alpha *= sin(vFlicker * 13.0 + uTime * 6.0) * 0.5 + 0.5;
        gl_FragColor = vec4(vec3(1.0), alpha);
      }
    `,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const lines = new LineSegments(geometry, material);
  lines.frustumCulled = false;
  lines.renderOrder = 999;
  return lines;
}

/**
 * The readouts at the lattice's nodes: a digit pair from the numbers strip (32 cells), ticking over
 * cell by cell as the shockwave passes, half as bright as white, a hundredth of the screen's height,
 * fading out with the timeline (uAlpha).
 */
function createDigits(geometry, numbers) {
  const material = new ShaderMaterial({
    uniforms: { tNumbers: { value: numbers }, uProgress: { value: 0 }, uAlpha: { value: 1 }, uSize: { value: 10 } },
    vertexShader: /* glsl */ `
      uniform float uSize;
      varying vec3 vWorldPos;
      void main() {
        vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = uSize;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tNumbers;
      uniform float uProgress;
      uniform float uAlpha;
      varying vec3 vWorldPos;
      ${glslShockwave}
      void main() {
        // scale uvs to match a single character of the spritesheet
        vec2 uv = gl_PointCoord.xy;
        uv.y = 1.0 - uv.y;
        uv.y /= 32.0;
        uv.y += 1.0 / 32.0;

        // animate spritesheet character offset
        float offset = length(vWorldPos);
        float progress = uProgress * 4.0;
        progress = floor(progress * 12.0 - offset) / 32.0;
        progress = clamp(progress, 0.0, 1.0);
        uv.y += progress;

        float numbers = texture2D(tNumbers, uv).r;
        float alpha = shockwave(vWorldPos, uProgress) * 0.5 * uAlpha;
        gl_FragColor = vec4(vec3(numbers), alpha);
      }
    `,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 1000;
  return points;
}

/**
 * The gate's outline: white lines along the bricks' edges, shimmering in a
 * slow interference of three waves through space, drawn in from the top down (uMaterialize)
 */
function createOutline(geometry) {
  const material = new ShaderMaterial({
    uniforms: { uMaterialize: { value: 0 }, uAlpha: { value: 1 }, uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uMaterialize;
      uniform float uAlpha;
      uniform float uTime;
      varying vec3 vWorldPos;
      ${glslFalloff}
      void main() {
        float alpha = uAlpha;
        float idleAnimation = sin(vWorldPos.y * 6.0 + uTime * 5.0) * 0.5 + 0.5;
        idleAnimation *= cos(vWorldPos.z * 6.0 + uTime * 5.0) * 0.5 + 0.5;
        idleAnimation *= sin(vWorldPos.x * 6.0 + uTime * 5.0) * 0.5 + 0.5;
        idleAnimation = idleAnimation * 0.8 + 0.2;
        alpha *= idleAnimation;

        // materialize effect
        alpha *= falloffsmooth(vWorldPos.y, 3.5, 0.1, 2.0, uMaterialize);
        gl_FragColor = vec4(vec3(1.0), alpha);
      }
    `,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const lines = new LineSegments(geometry, material);
  lines.frustumCulled = false;
  lines.renderOrder = 999;
  return lines;
}

/**
 * The lattice round the gate: a grid of nodes `spacing` apart filling `box` (x, y, z ranges, in
 * the world), each a little out of line (`jitter`); a line to each next node along x, y and z with
 * `chance`, a cell's diagonal with `diagonal`; a readout at `readouts` of the nodes. Seeded, so it's
 * the same lattice every visit.
 */
const LATTICE = {
  spacing: 1.45,
  box: [
    [-14, 14],
    [0, 9],
    [-16, 8],
  ],
  jitter: 0.18,
  // Sparse (the user, 2026-12-18: "too much mesh… reduce by 50%"): under half the lines it had
  chance: 0.24,
  diagonal: 0.04,
  readouts: 0.03,
  seed: 29,
};

/** The lattice's segments (each end with its segment's centre and flicker) and the readouts' points */
function makeLattice() {
  const random = seededRandom(LATTICE.seed);
  const { spacing, box, jitter } = LATTICE;
  const counts = box.map(([from, to]) => Math.floor((to - from) / spacing) + 1);
  const at = (i, j, k) => (k * counts[1] + j) * counts[0] + i;
  const nodes = [];
  for (let k = 0; k < counts[2]; k++) {
    for (let j = 0; j < counts[1]; j++) {
      for (let i = 0; i < counts[0]; i++) {
        nodes.push([
          box[0][0] + i * spacing + (random() - 0.5) * 2 * jitter,
          box[1][0] + j * spacing + (random() - 0.5) * 2 * jitter,
          box[2][0] + k * spacing + (random() - 0.5) * 2 * jitter,
        ]);
      }
    }
  }
  const positions = [];
  const centres = [];
  const flicker = [];
  const line = (a, b) => {
    const [p, q] = [nodes[a], nodes[b]];
    const centre = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
    const beat = random();
    positions.push(...p, ...q);
    centres.push(...centre, ...centre);
    flicker.push(beat, beat);
  };
  for (let k = 0; k < counts[2]; k++) {
    for (let j = 0; j < counts[1]; j++) {
      for (let i = 0; i < counts[0]; i++) {
        const here = at(i, j, k);
        if (i + 1 < counts[0] && random() < LATTICE.chance) line(here, at(i + 1, j, k));
        if (j + 1 < counts[1] && random() < LATTICE.chance) line(here, at(i, j + 1, k));
        if (k + 1 < counts[2] && random() < LATTICE.chance) line(here, at(i, j, k + 1));
        if (i + 1 < counts[0] && j + 1 < counts[1] && random() < LATTICE.diagonal) line(here, at(i + 1, j + 1, k));
        if (j + 1 < counts[1] && k + 1 < counts[2] && random() < LATTICE.diagonal) line(here, at(i, j + 1, k + 1));
      }
    }
  }
  const cage = new BufferGeometry();
  cage.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  cage.setAttribute("centre", new BufferAttribute(new Float32Array(centres), 3));
  cage.setAttribute("flicker", new BufferAttribute(new Float32Array(flicker), 1));
  const points = nodes.filter(() => random() < LATTICE.readouts).flat();
  const digits = new BufferGeometry();
  digits.setAttribute("position", new BufferAttribute(new Float32Array(points), 3));
  return { cage, digits };
}

/**
 * The fronts' textures, made here: `triangles` — a tiling of triangles, `cells` squares across,
 * each halved, `on` of them lit, each its own brightness; `mosaic` — blocky noise, `blocks` across
 * (read nearest, so its blocks stay square); `numbers` — 32 two-digit readouts one above another,
 * white on black, `cell` px square
 */
const TEXTURES = { size: 256, cells: 16, on: 0.42, mosaic: 64, blocks: 16, cell: 64, seed: 31 };

function dataTexture(data, size, { nearest = false } = {}) {
  const texture = new DataTexture(data, size, size, RGBAFormat);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  if (nearest) {
    texture.magFilter = texture.minFilter = NearestFilter;
    texture.generateMipmaps = false;
  } else {
    texture.minFilter = LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
  }
  texture.needsUpdate = true;
  return texture;
}

function makeTriangles(random) {
  const { size, cells, on } = TEXTURES;
  const values = Float32Array.from({ length: cells * cells * 2 }, () => (random() < on ? 0.35 + 0.65 * random() : 0));
  const data = new Uint8Array(size * size * 4);
  const cell = size / cells;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = Math.floor(x / cell);
      const j = Math.floor(y / cell);
      const fx = x / cell - i;
      const fy = y / cell - j;
      // Each square halved along one diagonal or the other, by turns
      const upper = (i + j) % 2 ? fx + fy > 1 : fx > fy;
      const v = Math.round(values[(j * cells + i) * 2 + (upper ? 1 : 0)] * 255);
      data.set([v, v, v, 255], (y * size + x) * 4);
    }
  }
  return dataTexture(data, size);
}

function makeMosaic(random) {
  const { mosaic: size, blocks } = TEXTURES;
  const values = Uint8Array.from({ length: blocks * blocks }, () => Math.round(random() * 255));
  const data = new Uint8Array(size * size * 4);
  const block = size / blocks;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = values[Math.floor(y / block) * blocks + Math.floor(x / block)];
      data.set([v, v, v, 255], (y * size + x) * 4);
    }
  }
  return dataTexture(data, size, { nearest: true });
}

function makeNumbers(random) {
  const { cell } = TEXTURES;
  const canvas = document.createElement("canvas");
  canvas.width = cell;
  canvas.height = cell * 32;
  const context = canvas.getContext("2d");
  context.fillStyle = "#000";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#fff";
  context.font = `500 ${Math.round(cell * 0.42)}px "IBM Plex Mono", ui-monospace, monospace`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  for (let row = 0; row < 32; row++) {
    const value = String(Math.floor(random() * 100)).padStart(2, "0");
    context.fillText(value, cell / 2, row * cell + cell / 2);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.flipY = false;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}

/**
 * The intro. `textures` (the triangles and the mosaic, for the bricks' and the land's shaders) and
 * the lattice and its readouts load into `group` (`ready`); `setOutline(geometry)` gives it the
 * gate's outline (bricks.gateEdges). `play()` runs it, `skip()` jumps to its end (reduced motion, or
 * a page opened further down), `hurry()` plays out the rest of it quickly (the page scrolled);
 * either way `onUi` hears when the hero's words should come in, and `onEnd` when it's over.
 * `update()` draws a frame of its own pieces; `state` is the rest of it, for the world.
 */
export function createIntro({ onUi, onEnd } = {}) {
  registerEases();
  const state = { ...START };
  const group = new Group();
  const random = seededRandom(TEXTURES.seed);
  const textures = { triangles: makeTriangles(random), mosaic: makeMosaic(random), numbers: makeNumbers(random) };
  const pieces = { cage: null, digits: null, outline: null };
  let disposed = false;
  let uiShown = false;
  let ended = false;

  const showUi = () => {
    if (uiShown) return;
    uiShown = true;
    onUi?.();
  };
  const end = () => {
    if (ended) return;
    ended = true;
    onEnd?.();
  };

  // The lattice and its readouts, made here — ready at once
  const { cage, digits } = makeLattice();
  pieces.cage = createCage(cage);
  pieces.digits = createDigits(digits, textures.numbers);
  group.add(pieces.cage, pieces.digits);
  const ready = Promise.resolve();

  // The timeline: the fade in out of black, the outline and the lattice, the bricks, the land's
  // waves, the readouts, the sky, the finish and the camera coming down
  const timeline = gsap.timeline({ paused: true, onComplete: end });
  timeline.fromTo(state, { fade: 0 }, { fade: 1, duration: 1, ease: "intro-inOut3" }, 0);
  timeline.fromTo(state, { touch: 0 }, { touch: 1, duration: 5, ease: "power2.inOut" }, 2);

  // outline + cage materialize, then the gate itself
  timeline.fromTo(state, { outline: 0 }, { outline: 1, duration: 2.5, ease: "power3.inOut" }, 0);
  timeline.fromTo(state, { outlineAlpha: 1 }, { outlineAlpha: 0, duration: 3, ease: "intro-inOut4" }, 2);
  timeline.fromTo(state, { cage: 0 }, { cage: 1, duration: 4, ease: "sine.inOut" }, 0);
  timeline.fromTo(state, { cageAlpha: 0 }, { cageAlpha: 0.28, duration: 0.1, ease: "power2.inOut" }, 0);
  timeline.fromTo(state, { cageAlpha: 0.28 }, { cageAlpha: 0, duration: 3, ease: "power2.inOut" }, 2.1);
  timeline.set(state, { cageVisible: true }, 0);
  timeline.set(state, { cageVisible: false }, 2.1 + 3);
  timeline.fromTo(state, { materialize: 0 }, { materialize: 1, duration: 2.25, ease: "intro-ease-1" }, 1.1);
  timeline.fromTo(state, { breath: 0 }, { breath: 1, duration: 2, ease: "none" }, 2);

  // ground reveal
  timeline.set(state, { near: 0 }, 0);
  timeline.set(state, { near: 1 }, 2.1);
  timeline.fromTo(state, { far: 0 }, { far: 1, duration: 3, ease: "power2.inOut" }, 0.7);
  timeline.fromTo(state, { wave: 0 }, { wave: 1, duration: 7.5, ease: "intro-inOut1" }, 0.7);
  timeline.fromTo(state, { wave2: 0 }, { wave2: 1, duration: 7.5, ease: "intro-inOut3" }, 0.7);

  // the readouts, the sky
  timeline.fromTo(state, { digits: 0 }, { digits: 1, duration: 4, ease: "sine.out" }, 0.5);
  timeline.fromTo(state, { digitsAlpha: 1 }, { digitsAlpha: 0, duration: 2, ease: "none" }, 1.75);
  timeline.set(state, { digitsVisible: true }, 0);
  timeline.set(state, { digitsVisible: false }, 1.75 + 2);
  timeline.fromTo(state, { sky: 0 }, { sky: 1, duration: 3, ease: "power2.inOut" }, 1.5);

  // the finish
  timeline.fromTo(state, { bloom: 1.5 }, { bloom: 1, duration: 2, ease: "sine.inOut" }, 2.5);
  timeline.fromTo(state, { grade: 0 }, { grade: 1, duration: 4, ease: "sine.inOut" }, 1);

  timeline.call(showUi, null, UI_AT);

  // camera: from the intro view down to the rest view
  timeline.fromTo(state, { weight: 0 }, { weight: 1, duration: 5.5, ease: "intro-inOut1" }, 2);

  // the crystals, once it's all in
  timeline.fromTo(
    state,
    { crystals: 0 },
    { crystals: 1, duration: CRYSTALS_IN.duration, ease: CRYSTALS_IN.ease },
    CRYSTALS_IN.at,
  );

  // Created at its start, so nothing shows before it plays
  timeline.progress(0, true);

  /** Draws a frame of the lattice, the readouts and the outline: `time` s, the canvas `height` in pixels */
  function update({ time, height }) {
    const { cage, digits, outline } = pieces;
    if (cage) {
      // Drawn from the first frame, unseen, so its shader is ready before it shows
      cage.visible = state.cageVisible;
      cage.material.uniforms.uProgress.value = state.cage;
      cage.material.uniforms.uAlpha.value = state.cageAlpha;
      cage.material.uniforms.uTime.value = time;
    }
    if (digits) {
      digits.visible = state.digitsVisible;
      digits.material.uniforms.uProgress.value = state.digits;
      digits.material.uniforms.uAlpha.value = state.digitsAlpha;
      digits.material.uniforms.uSize.value = height / 100;
    }
    if (outline) {
      outline.visible = state.outlineAlpha > 0;
      outline.material.uniforms.uMaterialize.value = state.outline;
      outline.material.uniforms.uAlpha.value = state.outlineAlpha;
      outline.material.uniforms.uTime.value = time;
    }
  }

  return {
    group,
    state,
    textures,
    ready,
    setOutline(geometry) {
      if (!geometry || disposed) return geometry?.dispose();
      pieces.outline = createOutline(geometry);
      group.add(pieces.outline);
    },
    play() {
      timeline.play(0);
    },
    skip() {
      timeline.progress(1, true);
      showUi();
      end();
    },
    /** The page is being scrolled: if it's still playing, the intro plays out quickly (HURRY) */
    hurry() {
      if (!timeline.isActive() || timeline.timeScale() > 1) return;
      gsap.to(timeline, { timeScale: HURRY.speed, duration: HURRY.ramp, ease: "power1.in" });
    },
    update,
    dispose() {
      disposed = true;
      gsap.killTweensOf(timeline);
      timeline.kill();
      for (const piece of Object.values(pieces)) {
        piece?.geometry.dispose();
        piece?.material.dispose();
      }
      Object.values(textures).forEach((texture) => texture.dispose());
    },
  };
}
