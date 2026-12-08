import {
  HalfFloatType,
  MathUtils,
  NoToneMapping,
  PerspectiveCamera,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { gsap } from "@/lib/gsap";
import { backdropDrawing } from "@/lib/webgl/cover";
import { readHex } from "@/lib/webgl/night-gradient";
import { createCrystalEnvironment, createCrystals } from "@/lib/webgl/planet/crystals";
import { CRYSTALS, createNightLights, GROUND, WIND_URL } from "@/lib/webgl/planet/night";
import { createPost } from "@/lib/webgl/planet/post";
import { createHeight, createTerrain } from "@/lib/webgl/planet/terrain";
import { createUniverse } from "@/lib/webgl/planet/universe";

/*
 * Home's closing call, live: the hero's planet at night, seen from its crown — the dunes running
 * away under the stars, the wind drifting sand over them, and crystals of the brand's blue glowing
 * in the foreground, lit from inside. The hero's own pieces (planet/terrain.js, crystals.js,
 * universe.js, post.js, and the night's lights, planet/night.js); nothing moves but what lives there
 * — the sand, the glints, the twinkling and the shooting stars — and the view, swaying a little on
 * its own and turning a few degrees after the mouse.
 *
 * Kept light: made ahead a step at a time, the dearer steps on frames where nothing moves (BUILD) —
 * so none of their long frames lands mid-scroll — only the land it sees, no shadows (nothing here
 * casts one), the crystals' lights worked out only within their reach (terrain.js), its shaders
 * compiled and its first frames drawn before it's on screen, drawn only while it is, fewer pixels
 * should frames run slow. It fades in over the section's still render if it's seen before it's
 * ready; with reduced motion it's one still frame, drawn again when the size changes.
 */

/**
 * The view: standing out in the dunes behind the gate's crown, `eye` units over the sand at (x, z),
 * looking away towards the moon and the far ranges — `drop` units below eye level `reach` units off
 * (35 mm, as the hero's)
 */
const VIEW = { x: 0, z: -7, eye: 0.9, reach: 30, drop: 0.6, fov: 35.6 };

/**
 * Its life: a slow sway — `sway` units across and `bob` up, a round every `period` s — and the
 * mouse turning it up to `yaw`° either way and `pitch`° up and down, easing `follow` of the way a frame
 */
const DRIFT = { sway: 0.14, bob: 0.03, period: 22, yaw: 3, pitch: 1.5, follow: 0.03 };

/**
 * The crystals, framed for the call, a few steps ahead in the sand: where (x, z), how big, how many —
 * a cluster at the bottom left, the biggest rising behind the button, a small one at the bottom right
 */
const CLUSTERS = [
  { x: -1.8, z: -10.3, size: 0.95, count: 5 },
  { x: 0.35, z: -11.6, size: 1.5, count: 7 },
  { x: 1.85, z: -10.5, size: 0.85, count: 4 },
];

/**
 * The land it sees, from just behind where it stands out to the ranges: the near land finely (the
 * dunes it looks down on), the far land as the hero's — none of the rest of the hero's near land
 * is ever in view (the script's x, y; y is −z)
 */
const GRIDS = [
  { x: [-14, 14], y: [3, 16.5], count: { large: [240, 120], small: [140, 70] } },
  { x: [-170, 170], y: [15.5, 270], yPower: 1.5, count: { large: [180, 110], small: [110, 70] } },
];

/**
 * Its making: the dearer steps — the renderer, the crystals' reflections, the sky, its shaders, its
 * first frames — each wait for a frame where nothing moves for their long frames to stall: the page
 * resting (no scrolling for `rest` ms) and its backdrop not drawing (What we do's engine, cover.js)
 * — on Clients, say, or on the call itself while its still shows
 */
const BUILD = { rest: 300 };

/** Pixel ratio: capped, and lowered (to `min`) while frames run slower than `fps` */
const RESOLUTION = { max: 1.75, maxSmall: 1.5, min: 1, fps: 42, step: 0.25 };

/** Frames drawn before it shows (the first uploads its buffers and textures), then its fade in over the still, if it's on screen (s) */
const WARMUP = 2;
const FADE = 1.2;

const lerpFPS = (from, to, amount, frames) => from + (to - from) * (1 - Math.pow(1 - amount, frames));
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));

const _v = new Vector3();
const _forward = new Vector3();
const _right = new Vector3();
const _up = new Vector3(0, 1, 0);

class ClosingWorld {
  time = 0;
  visible = false;
  started = false;
  shown = false;
  redraw = true;
  warmup = 0;
  look = { yaw: 0, pitch: 0 };
  pointer = { x: 0, y: 0, inside: false };
  pixelRatio = 1;
  buffer = new Vector2(1, 1);
  frameTimes = [];

  constructor(host, { surface } = {}) {
    this.host = host;
    this.surface = surface ?? host;
    this.small = host.clientWidth < 768;
    this.abort = new AbortController();
    // Made as the page scrolls it near: the first step waits for the page to rest
    this.scrolledAt = performance.now();

    this.height = createHeight(5, { dunes: true });
    // Where it looks from and towards: over the sand where it stands (the land's y is −z)
    const ground = this.height(VIEW.x, -VIEW.z);
    this.eye = new Vector3(VIEW.x, ground + VIEW.eye, VIEW.z);
    this.target = new Vector3(VIEW.x, ground + VIEW.eye - VIEW.drop, VIEW.z - VIEW.reach);

    this.listen();
    this.build().catch((error) => {
      console.warn("The closing call's world could not start:", error);
      this.dispose();
    });
    // Looking at it from the console while building: window.__closingWorld
    if (process.env.NODE_ENV === "development") window.__closingWorld = this;
  }

  /**
   * It's made a step at a time, each dearer step on a frame where nothing moves (calm): the renderer and
   * its finish, the crystals' reflections, the crystals and the lights, the sky, the land (built a
   * slice at a time meanwhile), then its shaders — then it starts
   */
  async build() {
    if (!(await this.calm())) return;
    this.createRenderer();

    if (!(await this.calm())) return;
    this.wind = new TextureLoader().load(WIND_URL);
    this.wind.wrapS = this.wind.wrapT = RepeatWrapping;
    this.wind.colorSpace = SRGBColorSpace;
    this.environment = createCrystalEnvironment(this.renderer);

    if (!(await this.calm())) return;
    this.crystals = createCrystals({
      ground: this.height,
      clusters: CLUSTERS,
      light: { color: CRYSTALS.light },
      glass: { color: readHex(this.host, "--color-brand") ?? CRYSTALS.fallback, envMap: this.environment.texture },
    });
    this.crystals.lights.forEach((light) => (light.intensity = light.userData.strength));
    this.scene.add(this.crystals.mesh, ...this.crystals.lights);
    this.lights = createNightLights(this.scene);

    if (!(await this.calm())) return;
    this.universe = createUniverse({ small: this.small });

    const terrain = await createTerrain({
      height: this.height,
      grids: GRIDS,
      color: GROUND,
      dunes: true,
      wind: this.wind,
      small: this.small,
      signal: this.abort.signal,
    });
    if (!terrain || this.disposed) return terrain?.dispose();
    this.terrain = terrain;
    this.scene.add(...terrain.meshes);

    if (await this.calm()) this.start();
  }

  /** The renderer — throws without WebGL 2 (build() gives up) — its view, its scene and its finish */
  createRenderer() {
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    // See-through while it fades in
    this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NoToneMapping;
    // Its shaders' logs only read while building: reading one waits for it to compile
    this.renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
    this.host.append(canvas);

    this.camera = new PerspectiveCamera(VIEW.fov, 1, 0.1, 600);
    this.scene = new Scene();
    this.post = createPost(this.renderer, { small: this.small, host: this.host });
    this.resize();
  }

  /** Nothing moving for a long frame to stall: no scrolling for BUILD.rest ms, the backdrop resting */
  resting() {
    return performance.now() - this.scrolledAt >= BUILD.rest && !backdropDrawing();
  }

  /** The next frame where nothing moves (resting) — false if it's been taken down meanwhile */
  async calm() {
    do {
      await nextFrame();
      if (this.disposed) return false;
    } while (!this.resting());
    return true;
  }

  listen() {
    const { surface } = this;
    this.onScroll = () => {
      this.scrolledAt = performance.now();
    };
    window.addEventListener("scroll", this.onScroll, { passive: true });

    this.onPointerMove = (event) => {
      if (event.pointerType === "touch") return;
      const box = this.host.getBoundingClientRect();
      this.pointer.x = ((event.clientX - box.left) / box.width) * 2 - 1;
      this.pointer.y = -((event.clientY - box.top) / box.height) * 2 + 1;
      this.pointer.inside = true;
    };
    this.onPointerLeave = () => {
      this.pointer.inside = false;
    };
    surface.addEventListener("pointermove", this.onPointerMove);
    surface.addEventListener("pointerleave", this.onPointerLeave);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.host);
    this.intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        this.visible = entry.isIntersecting && entry.intersectionRatio > 0;
        this.redraw = true;
      },
      { threshold: [0, 0.001] },
    );
    this.intersectionObserver.observe(this.host);

    this.tick = this.tick.bind(this);
    this.motion = gsap.matchMedia();
    this.motion.add(
      { animate: "(prefers-reduced-motion: no-preference)", reduce: "(prefers-reduced-motion: reduce)" },
      ({ conditions }) => {
        this.still = conditions.reduce;
        this.redraw = true;
        gsap.ticker.add(this.tick);
        return () => gsap.ticker.remove(this.tick);
      },
    );
  }

  resize() {
    const width = Math.max(1, this.host.clientWidth);
    const height = Math.max(1, this.host.clientHeight);
    this.small = width < 768;
    if (!this.renderer) return;
    const cap = this.small ? RESOLUTION.maxSmall : RESOLUTION.max;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, this.pixelCap ?? cap);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(width, height, false);
    this.buffer.set(Math.round(width * this.pixelRatio), Math.round(height * this.pixelRatio));
    this.post.setSize(this.buffer.x, this.buffer.y);
    const aspect = width / height;
    this.camera.aspect = aspect;
    // Narrow screens see wider, so the crystals and the dunes still fit
    this.camera.zoom = Math.min(1, aspect * 1.25);
    this.camera.updateProjectionMatrix();
    this.redraw = true;
  }

  /**
   * The land's in: its shaders compiled ahead — the land's and the sky's as they'll be drawn, into
   * linear half-float targets, and the finish's passes — side by side where the browser can; then a
   * couple of frames, then it shows
   */
  start() {
    this.placeCamera(60);
    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
    this.renderer.setRenderTarget(target);
    const land = this.renderer.compileAsync(this.scene, this.camera);
    const sky = this.renderer.compileAsync(this.universe.scene, this.universe.camera);
    this.renderer.setRenderTarget(null);
    Promise.all([land, sky, this.post.compile()])
      .catch(() => {})
      .then(() => {
        target.dispose();
        if (this.disposed) return;
        this.started = true;
        this.warmup = WARMUP;
        this.redraw = true;
      });
  }

  /** The warm-up drawn: it fades in over the section's still render — at once, if it isn't on screen yet */
  show() {
    this.shown = true;
    const fade = this.visible && !this.still ? FADE : 0;
    gsap.to(this.post.uniforms.uFade, { value: 1, duration: fade, ease: "power2.inOut" });
  }

  /** The view for now: the sway, and the mouse's turn, eased */
  placeCamera(frames) {
    const t = (this.time / DRIFT.period) * Math.PI * 2;
    const position = _v.copy(this.eye);
    if (!this.still) position.x += Math.sin(t) * DRIFT.sway;
    if (!this.still) position.y += Math.sin(t * 2) * DRIFT.bob;
    const active = this.pointer.inside && !this.still;
    const aimYaw = active ? this.pointer.x * MathUtils.degToRad(DRIFT.yaw) : 0;
    const aimPitch = active ? this.pointer.y * MathUtils.degToRad(DRIFT.pitch) : 0;
    this.look.yaw = lerpFPS(this.look.yaw, aimYaw, DRIFT.follow, frames);
    this.look.pitch = lerpFPS(this.look.pitch, aimPitch, DRIFT.follow, frames);
    // Turned about where it looks from: the view swings, the ground stays put
    const forward = _forward.copy(this.target).sub(position);
    forward.applyAxisAngle(_up, -this.look.yaw);
    _right.crossVectors(forward, _up).normalize();
    forward.applyAxisAngle(_right, this.look.pitch);
    this.camera.position.copy(position);
    this.camera.lookAt(forward.add(position));
    this.camera.updateMatrixWorld();
  }

  /** Frames running slow: fewer pixels, a step at a time */
  adapt(deltaTime) {
    this.frameTimes.push(deltaTime);
    if (this.frameTimes.length < 90) return;
    const average = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
    this.frameTimes.length = 0;
    if (1000 / average < RESOLUTION.fps && this.pixelRatio > RESOLUTION.min) {
      this.pixelCap = Math.max(RESOLUTION.min, this.pixelRatio - RESOLUTION.step);
      this.resize();
    }
  }

  tick(_time, deltaTime) {
    if (!this.started) return;
    // Its first frames — the dearest — where nothing moves (resting), on screen or not; then drawn while on screen
    if (this.warmup > 0 ? !this.resting() : !this.visible) return;
    // With reduced motion: a still, drawn when something changes
    if (this.still && !this.redraw && this.warmup === 0 && this.shown) return;
    const seconds = Math.min(deltaTime, 100) / 1000;
    if (!this.still) this.time += seconds;
    const frames = this.still ? 60 : seconds * 60;
    this.redraw = false;

    this.placeCamera(frames);
    this.terrain.uniforms.uTime.value = this.time;
    this.crystals.uniforms.uTime.value = this.time;
    this.universe.update({
      camera: this.camera,
      time: this.time,
      pixelRatio: this.pixelRatio,
      width: this.buffer.x,
      height: this.buffer.y,
      opacity: 1,
    });
    this.post.uniforms.uTime.value = this.time;
    this.post.render({
      drawSky: () => this.renderer.render(this.universe.scene, this.universe.camera),
      drawScene: () => this.renderer.render(this.scene, this.camera),
    });

    if (this.warmup > 0) {
      this.warmup -= 1;
      this.redraw = true;
      if (this.warmup === 0) this.show();
    } else if (!this.still) {
      this.adapt(deltaTime);
    }
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.abort.abort();
    this.motion.revert();
    gsap.ticker.remove(this.tick);
    window.removeEventListener("scroll", this.onScroll);
    this.surface.removeEventListener("pointermove", this.onPointerMove);
    this.surface.removeEventListener("pointerleave", this.onPointerLeave);
    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();
    this.crystals?.dispose();
    this.environment?.dispose();
    this.terrain?.dispose();
    this.universe?.dispose();
    this.wind?.dispose();
    if (this.post) {
      gsap.killTweensOf(this.post.uniforms.uFade);
      this.post.dispose();
    }
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.forceContextLoss();
      this.renderer.domElement.remove();
    }
  }
}

/** Starts making the closing call's world in `host` (an element filling the section); without WebGL 2 it gives up, leaving the still */
export function createClosingWorld(host, options) {
  try {
    return new ClosingWorld(host, options);
  } catch (error) {
    console.warn("The closing call's world could not start:", error);
    return null;
  }
}
