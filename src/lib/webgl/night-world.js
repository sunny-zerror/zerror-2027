import {
  HalfFloatType,
  MathUtils,
  NoToneMapping,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { siteSound } from "@/lib/audio/site-sound";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { LAND_FILES } from "@/lib/land-files";
import { backdropDrawing, curtainDown, quietHeld } from "@/lib/webgl/cover";
import { lookSky, SKY_CLIMB } from "@/lib/page-sky";
import { readHex } from "@/lib/webgl/night-gradient";
import { createCrystals } from "@/lib/webgl/planet/crystals";
import { createLand, LAND_SCALE } from "@/lib/webgl/planet/land";
import { CRYSTALS, createNightLights, createWindNoise } from "@/lib/webgl/planet/night";
import { createPost } from "@/lib/webgl/planet/post";
import { createUniverse } from "@/lib/webgl/planet/universe";

/*
 * The planet at night, with no gate on it: Home's hero's world (brick-world.js) without its bricks,
 * the backdrop of the pages' calls — Home's closing call, About's Join us — and the contact page (the
 * user, 2026-12-11: "use the same background that my homepage hero has… the mountains… don't use the
 * bricks gate… make the background common"). The designer's regolith — the hero's land — under the
 * planet's night, dust drifting over it on the wind (planet/land.js, `WIND`); the hero's black
 * sky of twinkling stars wheeling slowly, shooting stars streaking past (planet/universe.js); the
 * hero's finish (planet/post.js). On the land, clusters of the brand's blue crystals — solid, cut and
 * polished (the user: "not translucent… solid, hard and shiny": crystals.js `solid`) — the middle
 * left open for the page's words. Nothing moves but what lives there and the view, turning a few
 * degrees after the mouse.
 *
 * Quick to come in (the user: "make it load very fast… don't show the image"): its section stays
 * black till it's ready, then it fades in. It loads the land's file first of all (a page that
 * opens on it has had it fetched with its HTML: NightWorld.jsx), makes the rest meanwhile — nothing
 * to bake, no environment for the crystals' reflections — and compiles its shaders side by
 * side, off the page's thread where the browser can. The dearer steps (the renderer, the sky, the
 * shaders, the first frames) wait for a moment where nothing moves (BUILD): behind Home's loading
 * curtain that's every moment (cover.js), so it's live long before anyone scrolls to it; with its
 * own section on screen and nothing of it shown yet, likewise. Drawn only while on screen, with fewer
 * pixels should frames run slow; with reduced motion it's one still frame, drawn again when the size
 * changes.
 *
 * `sky` (Home's call, the user 2026-12-15: one sky behind the whole page): no sky of its own — the
 * page's is behind it (page-sky.js), clear over the land (planet/post.js `skyBehind`); the mouse's
 * turn of the view turns that sky too, and its coming down out of the stars (RISE) is the sky's
 * climb coming down.
 */

/**
 * The view: the hero's rest view (brick-world.js VIEW) — from a little above, looking down across
 * the land, the ranges behind and the starry sky over them
 */
export const VIEW = { position: new Vector3(0.35, 2.5, 12), target: new Vector3(0, 1.6, 0), fov: 31 };

/**
 * The mouse turns the view about where it looks, up to `yaw`° either way and `pitch`° up and down,
 * easing `follow` of the way a frame — held where the mouse rests, back to the middle once it leaves
 * the section
 */
export const LOOK = { yaw: 4, pitch: 1.5, follow: 0.03 };

/**
 * `rise` (Home's and About's calls): as the section scrolls in it comes down out of the night — the
 * view starts looking up into the stars, `tilt`° above its rest and `lift` higher, and tilts down
 * onto the snow as the section's top runs from the screen's foot to its top, scrubbed by the scroll
 * (the user, 2026-12-11: "the camera angle changes from night view to surface view… on scrub
 * smoothly") — in step with it, no lag of its own (2026-12-15: in sync with the page's scrolling, as
 * About's call), eased in and out over the way — as far up as Home's sky climbs before it (page-sky.js
 * SKY_CLIMB). None with reduced motion: the rest view
 */
export const RISE = { tilt: SKY_CLIMB.tilt, lift: 1.2, start: "top bottom", end: "top top" };

/**
 * The crystals: where (x, z on the land), how big, how many — four clusters (the user, 2026-12-14:
 * "reduce the count… max to max 4… increase their size by 20%"): two on the plaza in front, left
 * and right, as the hero has them, two further back on the crown's far side. A portrait screen's
 * narrow view sees few of those: it gets four of its own, nearer the middle (`narrow`)
 */
const GROW = 1.2;
export const CLUSTERS = {
  wide: [
    { x: -4.1, z: 1.4, size: 1.4 * GROW, count: 6 },
    { x: 4.3, z: 0.9, size: 1.15 * GROW, count: 5 },
    { x: -2.6, z: -3.0, size: 0.9 * GROW, count: 4 },
    { x: 3.2, z: -3.6, size: 1.0 * GROW, count: 4 },
  ],
  narrow: [
    { x: -1.3, z: 3.0, size: 0.9 * GROW, count: 5 },
    { x: 1.5, z: 2.2, size: 0.8 * GROW, count: 4 },
    { x: 0.8, z: -2.4, size: 0.9 * GROW, count: 4 },
    { x: -1.8, z: -3.2, size: 0.9 * GROW, count: 3 },
  ],
};

/** The night's light on the land, this much of the hero's: a backdrop under the page's words */
export const LIGHT = 0.6;

/** Their bases a touch into the ground */
export const SUNK = 0.03;

/**
 * The wind over the land (the user, 2026-12-11: "add that wind movement"): this much of the planet's
 * dust drifting (planet/terrain.js WIND) — About's call has it too
 */
export const WIND = 0.5;

/**
 * Its making: the dearer steps wait for a moment where nothing moves — the page behind its curtain;
 * its own section on screen with nothing of it shown yet; or no scrolling for `rest` ms, the page's
 * backdrop resting (What we do's engine) and nothing holding the page quiet (the hero's intro)
 */
const BUILD = { rest: 300 };

/** Pixel ratio: capped, and lowered (to `min`) while frames run slower than `fps` — phones from `maxSmall`
 * (1.25 since 2026-12-17: from 1.5 they mostly stepped down mid-scroll, each step a visible jump)
 */
const RESOLUTION = { max: 1.75, maxSmall: 1.25, min: 1, fps: 42, step: 0.25 };

/** Frames drawn unseen before it shows (the first uploads its buffers and textures), then its fade in (s), if it's on screen */
const WARMUP = 2;
const FADE = 0.6;

const lerpFPS = (from, to, amount, frames) => from + (to - from) * (1 - Math.pow(1 - amount, frames));
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));

const _offset = new Vector3();
const _right = new Vector3();
const _aim = new Vector3();
const _up = new Vector3(0, 1, 0);

class NightWorld {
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
  // Its wind sounding (the site's sound), while it's on screen
  sounding = false;

  // How far up into the night the view looks (RISE): 1 the stars, 0 the snow — eased after `to`
  rise = { now: 0, to: 0 };

  constructor(host, { surface, rise = false, sky = false } = {}) {
    this.host = host;
    this.surface = surface ?? host;
    this.rises = rise;
    this.sharesSky = sky;
    // The model the page's preload asked for (NightWorld.jsx): the same screens get the lighter one
    this.small = !window.matchMedia(LAND_FILES.wide).matches;
    this.abort = new AbortController();
    // Settles once it shows (true) — made, warmed up and faded in — or once it's given up or been
    // taken down (false): what a page waits on behind its curtain, and how it knows to stand in for it
    this.ready = new Promise((resolve) => (this.settle = resolve));
    this.scrolledAt = performance.now();

    this.listen();
    this.build().catch((error) => {
      console.warn("The night world could not start:", error);
      this.dispose();
    });
    // Looking at it from the console while building: window.__nightWorld
    if (process.env.NODE_ENV === "development") window.__nightWorld = this;
  }

  /**
   * The land's model is asked for first — it's the most to fetch — and the rest made while it comes:
   * the renderer and its finish, the sky; then the land and the crystals on it, its shaders compiled
   * ahead, and it starts
   */
  async build() {
    // No gate stands on it: no glow under one either
    const land = createLand({
      small: this.small,
      wind: { texture: createWindNoise(), strength: WIND },
      scale: LAND_SCALE,
      signal: this.abort.signal,
    }).catch((error) => ({ error }));

    if (!(await this.calm())) return;
    this.createRenderer();

    if (!(await this.calm())) return;
    // A black night of stars, no Milky Way's glow over the mountains (the user, 2026-12-11: "full
    // black… some stars… remove that gray dusk") — the page's own, where it has one
    if (!this.sharesSky) this.universe = createUniverse({ small: this.small, milkyWay: false });

    const loaded = await land;
    if (this.disposed) return loaded?.dispose?.();
    if (!loaded || loaded.error) throw loaded?.error ?? new Error("the land's model didn't load");
    this.land = loaded;
    this.scene.add(loaded.group);

    const brand = readHex(this.host, "--color-brand") ?? CRYSTALS.fallback;
    this.crystals = createCrystals({
      ground: (x, y) => loaded.heightAt(x, -y) - SUNK,
      clusters: this.host.clientWidth < this.host.clientHeight ? CLUSTERS.narrow : CLUSTERS.wide,
      solid: { color: brand },
      seed: 21,
    });
    this.scene.add(this.crystals.mesh);
    // Their blue on the snow round them
    loaded.setCrystals(
      this.crystals.clusters.map((cluster) => ({ position: cluster.light.position, size: cluster.size })),
      CRYSTALS.light,
    );

    if (await this.calm()) this.start();
  }

  /** The renderer — throws without WebGL 2 (build() gives up) — its view, its scene and its finish */
  createRenderer() {
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    // See-through while it fades in, the section's black behind it
    this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NoToneMapping;
    // Its shaders' logs only read while building: reading one waits for it to compile
    this.renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
    this.host.append(canvas);

    this.camera = new PerspectiveCamera(VIEW.fov, 1, 0.1, 600);
    this.scene = new Scene();
    // The planet's night on the land (planet/night.js) — no gate stands on it, so no shadows
    this.lights = createNightLights(this.scene, { strength: LIGHT });
    // The hero's finish as it is — over the page's sky, where it has one
    this.post = createPost(this.renderer, { small: this.small, host: this.host, skyBehind: this.sharesSky });
    this.resize();
  }

  /**
   * Nothing moving for a long frame to stall (BUILD): the page behind its curtain; its own section on
   * screen with nothing of it to see yet; or no scrolling for BUILD.rest ms, the backdrop resting and
   * nothing holding the page quiet
   */
  resting() {
    if (curtainDown()) return true;
    if (this.visible && !this.shown) return true;
    return performance.now() - this.scrolledAt >= BUILD.rest && !backdropDrawing() && !quietHeld();
  }

  /**
   * The next moment where nothing moves (resting) — false if it's been taken down meanwhile. Behind
   * the curtain no frame is seen: on straight away, after a turn of the page's own loading
   */
  async calm() {
    if (curtainDown()) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      return !this.disposed;
    }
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
        if (!this.visible) this.setSound(false);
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
        // Coming down out of the night as its section scrolls in (RISE)
        const trigger =
          this.rises &&
          !this.still &&
          ScrollTrigger.create({
            trigger: this.surface,
            start: RISE.start,
            end: RISE.end,
            onUpdate: ({ progress }) => (this.rise.to = 1 - progress),
            onRefresh: ({ progress }) => (this.rise.to = 1 - progress),
          });
        return () => {
          gsap.ticker.remove(this.tick);
          // false where it doesn't rise, not null: ?. would still call kill on it
          if (trigger) trigger.kill();
          this.rise.to = 0;
        };
      },
    );
  }

  resize() {
    const width = Math.max(1, this.host.clientWidth);
    const height = Math.max(1, this.host.clientHeight);
    if (!this.renderer) return;
    const cap = width < 768 ? RESOLUTION.maxSmall : RESOLUTION.max;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, this.pixelCap ?? cap);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(width, height, false);
    this.buffer.set(Math.round(width * this.pixelRatio), Math.round(height * this.pixelRatio));
    this.post.setSize(this.buffer.x, this.buffer.y);
    // The hero's framing on narrow screens: wider, so the land still reaches the sides
    const aspect = width / height;
    this.camera.aspect = aspect;
    this.camera.zoom = Math.min(1, aspect * 1.25);
    this.camera.updateProjectionMatrix();
    this.redraw = true;
  }

  /**
   * Everything's in: its shaders compiled ahead — the scene's and the sky's as they'll be drawn, into
   * linear half-float targets, and the finish's passes — side by side where the browser can, the
   * land's textures going up meanwhile (else the first frame does it all); then a couple of frames,
   * then it shows
   */
  start() {
    this.placeCamera(60);
    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
    this.renderer.setRenderTarget(target);
    const scene = this.renderer.compileAsync(this.scene, this.camera);
    const sky = this.universe && this.renderer.compileAsync(this.universe.scene, this.universe.camera);
    this.renderer.setRenderTarget(null);
    const textures = new Set();
    this.scene.traverse(({ material }) => {
      for (const { value } of Object.values(material?.uniforms ?? {})) if (value?.isTexture) textures.add(value);
    });
    textures.forEach((texture) => this.renderer.initTexture(texture));
    Promise.all([scene, sky, this.post.compile()])
      .catch(() => {})
      .then(() => {
        target.dispose();
        if (this.disposed) return;
        this.started = true;
        this.warmup = WARMUP;
        this.redraw = true;
      });
  }

  /** The warm-up drawn: it fades in out of its section's black — at once, if it isn't on screen yet */
  show() {
    this.shown = true;
    const fade = this.visible && !this.still ? FADE : 0;
    gsap.to(this.post.uniforms.uFade, { value: 1, duration: fade, ease: "power2.out" });
    this.settle(true);
  }

  /** The view for now: the mouse's turn, eased, about where it looks */
  placeCamera(frames) {
    const active = this.pointer.inside && !this.still;
    const aimYaw = active ? this.pointer.x * MathUtils.degToRad(LOOK.yaw) : 0;
    const aimPitch = active ? this.pointer.y * MathUtils.degToRad(LOOK.pitch) : 0;
    this.look.yaw = lerpFPS(this.look.yaw, aimYaw, LOOK.follow, frames);
    this.look.pitch = lerpFPS(this.look.pitch, aimPitch, LOOK.follow, frames);
    const offset = _offset.copy(VIEW.position).sub(VIEW.target).applyAxisAngle(_up, this.look.yaw);
    _right.crossVectors(offset, _up).normalize();
    offset.applyAxisAngle(_right, -this.look.pitch);
    this.camera.position.copy(VIEW.target).add(offset);

    // Looking up into the night, a little higher (RISE), tilting down onto the snow as it scrolls in —
    // with the scroll itself, no lag of its own (the page's smooth scroll is the ease, as About's call:
    // the user, 2026-12-15), eased in and out over the way
    this.rise.now = this.rise.to;
    const rise = MathUtils.smoothstep(this.rise.now, 0, 1);
    const aim = _aim.copy(VIEW.target).sub(this.camera.position);
    this.camera.position.y += rise * RISE.lift;
    if (rise > 1e-4) aim.applyAxisAngle(_right, -MathUtils.degToRad(RISE.tilt) * rise);
    if (rise > 1e-4 || Math.abs(this.rise.to - rise) > 1e-4) this.redraw = true;
    this.camera.lookAt(aim.add(this.camera.position));
    this.camera.updateMatrixWorld();
    // The page's sky turns with the mouse's turn
    if (this.sharesSky) lookSky(this.look.yaw, this.look.pitch);
  }

  /** The planet's wind (the site's sound) while it's on screen — the hero's land, the hero's wind */
  setSound(on) {
    if (on === this.sounding) return;
    this.sounding = on;
    siteSound.setLevel("wind", on ? 1 : 0);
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
    this.land.update({ time: this.time });
    this.crystals.uniforms.uTime.value = this.time;
    this.crystals.uniforms.uShine.value = this.still ? 0 : 1;
    this.universe?.update({
      camera: this.camera,
      time: this.time,
      pixelRatio: this.pixelRatio,
      width: this.buffer.x,
      height: this.buffer.y,
      opacity: 1,
    });
    this.post.uniforms.uTime.value = this.time;
    this.post.render({
      // (none with the page's sky behind: post.js skips it)
      drawSky: () => this.renderer.render(this.universe.scene, this.universe.camera),
      drawScene: () => this.renderer.render(this.scene, this.camera),
    });

    if (this.warmup > 0) {
      this.warmup -= 1;
      this.redraw = true;
      if (this.warmup === 0) this.show();
    } else {
      this.setSound(this.visible);
      if (!this.still) this.adapt(deltaTime);
    }
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.settle(false);
    this.abort.abort();
    this.motion.revert();
    gsap.ticker.remove(this.tick);
    window.removeEventListener("scroll", this.onScroll);
    this.surface.removeEventListener("pointermove", this.onPointerMove);
    this.surface.removeEventListener("pointerleave", this.onPointerLeave);
    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();
    this.setSound(false);
    if (this.sharesSky) lookSky(0, 0);
    this.crystals?.dispose();
    this.land?.dispose();
    this.universe?.dispose();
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

/**
 * Starts making the night world in `host` (an element filling its section; pointer moves on
 * `surface`, the section, turn the view) — behind the page's curtain if it's down (BUILD); its
 * `ready` settles once it shows (true), or gives up (false). Null without a window to draw in
 */
export function createNightWorld(host, options) {
  try {
    return new NightWorld(host, options);
  } catch (error) {
    console.warn("The night world could not start:", error);
    return null;
  }
}
