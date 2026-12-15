import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  Group,
  LineSegments,
  NearestFilter,
  Points,
  RepeatWrapping,
  RGBAFormat,
  ShaderMaterial,
  SRGBColorSpace,
  TextureLoader,
} from "three";
import { CustomEase, gsap } from "@/lib/gsap";
import { glslFalloff } from "@/lib/webgl/glsl";

/*
 * The Home hero's intro — the IGLOO clone's (IglooScene's intro timeline: its moves, its timings,
 * its eases, its shaders), played on the gate. Out of black (the clone's flat grey: the user wants
 * black) the gate's outline draws itself in fine white lines, top to bottom, inside a lattice of
 * flickering lines that spreads out through the air from the gate — a cage of cells and their
 * diagonals, small two-digit readouts ticking over at its nodes as the wave passes them. The
 * bricks come in behind a front of blue light, from the top down (bricks.js MATERIALIZE). A ring of
 * blue triangles races out over the empty ground and the land comes in behind it, its front
 * glowing (planet/terrain.js), the far land and the stars fading up. Then the camera, which has
 * been looking down on it all from high over the gate, comes down to the rest view, the outline and
 * the lattice fade, the plexus joins the bricks' push and the pointer gets its look around; at 4.5 s the
 * hero's words come in (`onUi`).
 *
 * `state` holds what the timeline moves, and brick-world.js hands it to the bricks, the land, the
 * sky and the finish each frame; the lattice, the readouts and the outline are drawn here. The
 * lattice and its readouts are the clone's own (igloo_cage.drc, intro_particles.drc — baked by
 * that session's bake-intro.cjs into igloo-intro.bin), as are its triangles, mosaic and numbers
 * textures. Everything is in the clone's units: the gate stands as tall as its igloo.
 */

const INTRO_URL = "/models/home/hero/igloo-intro.bin";
const NUMBERS_URL = "/images/home/hero/igloo-numbers.webp";
const TRIANGLES_URL = "/images/home/hero/igloo-triangles.webp";
const MOSAIC_URL = "/images/home/hero/igloo-mosaic.webp";

/** The clone's own eases (its gsap.js and webgl/index.js), registered once */
const EASES = {
  "igloo-inOut1": "M0,0 C0.5,0 0.1,1 1,1",
  "igloo-inOut3": "M0,0 C0.6,0 0,1 1,1",
  "igloo-inOut4": "M0,0 C0.4,0 -0.06,1 1,1",
  "igloo-ease-1": "M0,0 C0.662,0.073 0.047,1 1,1",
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
 * `duration` s — not the clone's, which has none
 */
const CRYSTALS_IN = { at: 7.5, duration: 1.6, ease: "power3.out" };

/**
 * Scrolled during the intro (the clone holds the scroll till it's over; this page doesn't): the
 * rest of it plays out `speed` times as fast, picking up speed over `ramp` s — so the lattice and
 * the outline don't hang over the story, and the camera comes down to it
 */
const HURRY = { speed: 5, ramp: 0.4 };

/** The lattice's and the readouts' shockwave (the clone's): out from the gate to 20 units, 5 deep */
const glslShockwave = /* glsl */ `
  ${glslFalloff}
  float shockwave(vec3 worldPosition, float progress) {
    return falloff(length(worldPosition), 0.0, 20.0, 5.0, progress);
  }
`;

/** The lattice (IglooCageMaterial): white, as bright as its alpha, revealed by the shockwave, each line flickering on its own beat */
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
 * The readouts at the lattice's nodes (IntroParticles): a digit pair from the numbers strip (32
 * cells), ticking over cell by cell as the shockwave passes, half as bright as white, a hundredth of
 * the screen's height. The clone's timeline fades them out (uAlpha) — its shader forgets to, so
 * there they vanish at once at 3.75 s; on black that shows, so here they fade as it meant.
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
 * The gate's outline (IglooOutlineMaterial): white lines along the bricks' edges, shimmering in a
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

/** igloo-intro.bin → the lattice's segments (with each end's centre and flicker) and the readouts' points */
function decodeIntro(buffer) {
  const headerLength = new DataView(buffer).getUint32(0, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, headerLength)));
  const { vertices } = header.cage;
  const { count } = header.particles;
  const read = (array) => Float32Array.from(array, (v) => v * header.scale);
  let offset = 4 + headerLength;
  const positions = read(new Int16Array(buffer, offset, vertices * 3));
  offset += vertices * 6;
  const centres = read(new Int16Array(buffer, offset, vertices * 3));
  offset += vertices * 6;
  const points = read(new Int16Array(buffer, offset, count * 3));
  offset += count * 6;
  const flicker = Float32Array.from(new Uint8Array(buffer, offset, vertices), (v) => v / 255);

  const cage = new BufferGeometry();
  cage.setAttribute("position", new BufferAttribute(positions, 3));
  cage.setAttribute("centre", new BufferAttribute(centres, 3));
  cage.setAttribute("flicker", new BufferAttribute(flicker, 1));
  const digits = new BufferGeometry();
  digits.setAttribute("position", new BufferAttribute(points, 3));
  return { cage, digits };
}

/** One of the clone's textures, as its KTX2 was: sRGB, repeating, read top row first */
async function loadTexture(loader, url, { nearest = false } = {}) {
  const texture = await loader.loadAsync(url);
  texture.colorSpace = SRGBColorSpace;
  texture.flipY = false;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  if (nearest) {
    texture.magFilter = texture.minFilter = NearestFilter;
    texture.generateMipmaps = false;
  }
  texture.needsUpdate = true;
  return texture;
}

/** Should a texture not load: black, so its pattern is simply missing */
function blank() {
  const texture = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, RGBAFormat);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.needsUpdate = true;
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
  const textures = { triangles: blank(), mosaic: blank(), numbers: blank() };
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

  const loader = new TextureLoader();
  const ready = Promise.all([
    fetch(INTRO_URL).then((response) => {
      if (!response.ok) throw new Error(`${INTRO_URL}: ${response.status}`);
      return response.arrayBuffer();
    }),
    loadTexture(loader, TRIANGLES_URL),
    loadTexture(loader, MOSAIC_URL, { nearest: true }),
    loadTexture(loader, NUMBERS_URL),
  ])
    .then(([buffer, triangles, mosaic, numbers]) => {
      if (disposed) {
        [triangles, mosaic, numbers].forEach((texture) => texture.dispose());
        return;
      }
      Object.values(textures).forEach((texture) => texture.dispose());
      Object.assign(textures, { triangles, mosaic, numbers });
      const { cage, digits } = decodeIntro(buffer);
      pieces.cage = createCage(cage);
      pieces.digits = createDigits(digits, numbers);
      group.add(pieces.cage, pieces.digits);
    })
    .catch((error) => console.warn("The hero's intro could not load:", error));

  // The clone's timeline, line for line (IglooScene.createIntroTimeline, with MainController's fade
  // in from the flat colour alongside it) — but for its smoke and its falling snow, which this world
  // hasn't got; its LUT's gradient, `grade`, lies on the land (planet/igloo-land.js)
  const timeline = gsap.timeline({ paused: true, onComplete: end });
  timeline.fromTo(state, { fade: 0 }, { fade: 1, duration: 1, ease: "igloo-inOut3" }, 0);
  timeline.fromTo(state, { touch: 0 }, { touch: 1, duration: 5, ease: "power2.inOut" }, 2);

  // outline + cage materialize, then the gate itself
  timeline.fromTo(state, { outline: 0 }, { outline: 1, duration: 2.5, ease: "power3.inOut" }, 0);
  timeline.fromTo(state, { outlineAlpha: 1 }, { outlineAlpha: 0, duration: 3, ease: "igloo-inOut4" }, 2);
  timeline.fromTo(state, { cage: 0 }, { cage: 1, duration: 4, ease: "sine.inOut" }, 0);
  timeline.fromTo(state, { cageAlpha: 0 }, { cageAlpha: 0.4, duration: 0.1, ease: "power2.inOut" }, 0);
  timeline.fromTo(state, { cageAlpha: 0.4 }, { cageAlpha: 0, duration: 3, ease: "power2.inOut" }, 2.1);
  timeline.set(state, { cageVisible: true }, 0);
  timeline.set(state, { cageVisible: false }, 2.1 + 3);
  timeline.fromTo(state, { materialize: 0 }, { materialize: 1, duration: 2.25, ease: "igloo-ease-1" }, 1.1);
  timeline.fromTo(state, { breath: 0 }, { breath: 1, duration: 2, ease: "none" }, 2);

  // ground reveal
  timeline.set(state, { near: 0 }, 0);
  timeline.set(state, { near: 1 }, 2.1);
  timeline.fromTo(state, { far: 0 }, { far: 1, duration: 3, ease: "power2.inOut" }, 0.7);
  timeline.fromTo(state, { wave: 0 }, { wave: 1, duration: 7.5, ease: "igloo-inOut1" }, 0.7);
  timeline.fromTo(state, { wave2: 0 }, { wave2: 1, duration: 7.5, ease: "igloo-inOut3" }, 0.7);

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
  timeline.fromTo(state, { weight: 0 }, { weight: 1, duration: 5.5, ease: "igloo-inOut1" }, 2);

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
