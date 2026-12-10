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
import { backdropDrawing, curtainDown, quietHeld } from "@/lib/webgl/cover";
import { SECTION_CUT } from "@/lib/ice-cut";
import { createIceCut } from "@/lib/webgl/ice-cut";
import { createCrystals } from "@/lib/webgl/planet/crystals";
import { createNightLights, WIND_URL } from "@/lib/webgl/planet/night";
import { createPost } from "@/lib/webgl/planet/post";
import { createHeight, createTerrain } from "@/lib/webgl/planet/terrain";
import { createUniverse } from "@/lib/webgl/planet/universe";

/*
 * Home's closing call, live: the designer's render of it (assets/home/06-closing/planet —
 * render_closing.sh: portal_fall.py --closing, the About Join us land and crystals from a new angle;
 * its still is the section's planet.jpg), the user's own picture of it (2026-12-09: "make the surface
 * according to my image"). From the far edge of the gate's crown, low over the ground, it looks back
 * across the valley: dark moonlit regolith, mounds and ridges pitted with craters, falling away to
 * the far ranges under a plain starfield, the moon behind them off the frame lighting their rims;
 * in the foreground three clusters of clear quartz, each glowing blue from the light inside it, the
 * middle open for the call's words. The planet's own pieces (planet/terrain.js — the script's land,
 * not the hero's dunes — crystals.js, universe.js, post.js, and the night's lights, planet/night.js);
 * nothing moves but what lives there — a faint drift of dust, the glints, the twinkling and the
 * shooting stars — and the view, swaying a little on its own and turning a few degrees after the mouse.
 *
 * Kept light: made ahead a step at a time, the dearer steps where nothing moves (BUILD) — behind
 * Home's loading curtain, so it's live before anyone scrolls to it, or else on frames where the page
 * rests, so none of their long frames lands mid-scroll — only the land it sees, no shadows (nothing here
 * casts one), the crystals' lights worked out only within their reach (terrain.js), its shaders
 * compiled and its first frames drawn before it's on screen, drawn only while it is, fewer pixels
 * should frames run slow. It fades in over the section's still render if it's seen before it's
 * ready; with reduced motion it's one still frame, drawn again when the size changes.
 *
 * Its section comes in out of Clients as the IGLOO clone's scenes come in out of each other: the ice
 * cut (setCut, src/lib/ice-cut.js) — the world shown only below the crack, smeared ahead of it.
 */

/**
 * The view, the designer's (--camx 1.6 -1.2 0.55 -6 14 3.0, its 26 mm lens on a 36 mm frame): `eye`
 * units over the ground at the script's (x, y), looking towards (tx, ty), `lift` units above eye
 * level there — framed as the still is on the page (`frame`: its aspect, covering the section and
 * held at its foot), so the live world sits where the picture does at any size
 */
const VIEW = { x: 1.6, y: -1.2, eye: 0.55, tx: -6, ty: 14, lift: 3.0, lens: 26, frame: 2880 / 1800 };

/** The lens's field of view up the still's frame (degrees): 36 mm across its width */
const FRAME_FOV = (2 * Math.atan(18 / VIEW.lens / VIEW.frame) * 180) / Math.PI;

/**
 * Its life: a slow sway — `sway` units across and `bob` up, a round every `period` s — and the
 * mouse turning it up to `yaw`° either way and `pitch`° up and down, easing `follow` of the way a frame
 */
const DRIFT = { sway: 0.14, bob: 0.03, period: 22, yaw: 3, pitch: 1.5, follow: 0.03 };

/** How far up it can be looking (setTilt 1), in degrees — into the sky, for a page coming down to it from there (About's call) */
const TILT = { up: 55 };

/**
 * The crystals, the designer's (CL_CLUSTERS): where (the script's x, y as x, −z), how big, how many —
 * the biggest rising behind the button (its tallest just left of the middle, `lead`, as in the still),
 * one cluster at the left, a small one further off — spread as
 * the Join us land's (`spread`); clear quartz (the script's), each lit from inside by a pinpoint lifted
 * into it (`light`: its GLOWK lamps at 0.22 of a cluster's size — as About's lake has them)
 */
const CLUSTERS = [
  { x: 0.17, z: -1.66, size: 1.15, count: 7, lead: [-0.12, 0] },
  { x: -2.38, z: -1.84, size: 0.8, count: 5 },
  { x: -3.6, z: -5.2, size: 0.6, count: 4 },
];
const CLUSTER_LOOK = { clear: true, spread: 2.2, light: { intensity: 0.6, distance: 1.6, lift: 0.22 } };

/**
 * The night's lights on this darker ground, as the render balances them (the hero's tuned to its own):
 * the moon a little under (its rims on the ridges, the ground mostly in the sky's blue), the fill from
 * the sky behind the eye a little over, the night's
 * own blue fill more (the render's world light, π × its 0.12 blue, is about five times the hero's
 * ambient) — gains on night.js's LIGHTS
 */
const LIGHT_GAIN = { moon: 0.6, skyFill: 1.5, night: 5 };

/**
 * Its sky (the render's): the plain starfield, thinned and dimmed — no spikes — over the night's glow,
 * deep navy at the horizon, near-black by `rise` (measured off the still: sRGB 1,6,23 low, 0,3,12 high)
 */
const SKY = {
  starfield: { count: 0.4, spikes: 0, brightness: 0.6 },
  glow: { horizon: [0.0003, 0.0018, 0.0087], zenith: [0, 0.0009, 0.0037], rise: 0.35 },
};

/**
 * The finish, the render's: AgX's "Medium High Contrast" look and no more (closing_post.py: no hero
 * grade — no lift in exposure, no vignette — "it made the land too dark")
 */
const LOOK = { exposure: 1, vignette: 0, contrast: 1.2 };

/**
 * The render's valley haze (its Atmosphere and ValleyHaze volumes, lit by the moon): from `range[0]`
 * units out, up to `amount` of the land is the haze's navy by `range[1]` (scene-linear) — what makes
 * its far valley read navy and smooth
 */
const VEIL = { color: [0.0035, 0.0075, 0.026], range: [4, 40], amount: 0.55 };

/** The ground: the Join us land's dark regolith (About's, tuned to the same moon) */
const DUST = [0.018, 0.019, 0.024];

/**
 * The land it sees, from just behind where it stands out to the ranges: the near land finely (the
 * crown's edge it stands on, the valley it looks across), the far land as the hero's (the script's
 * x, y; y is −z)
 */
const GRIDS = [
  { x: [-17, 17], y: [-4, 16.5], count: { large: [300, 200], small: [170, 112] } },
  { x: [-170, 170], y: [15.5, 270], yPower: 1.5, count: { large: [180, 110], small: [110, 70] } },
];

/**
 * Its making: the dearer steps — the renderer, the crystals' reflections, the sky, its shaders, its
 * first frames — each wait for a moment where nothing moves for their long frames to stall. Behind
 * the page's curtain (cover.js — Home's hero loading) that's every moment, so they go one straight
 * after another and the whole of it is made there, live long before anyone scrolls to it; with its
 * own section on screen showing only its still, likewise. Otherwise a frame where the page rests
 * (no scrolling for `rest` ms), its backdrop isn't drawing (What we do's engine) and nothing holds
 * the page quiet (the hero's intro playing).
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
  tilt = 0;
  active = true;
  // The ice cut in (setCut), kept for the renderer made later: how far, and the section's top on the screen (screens)
  cut = { progress: 0, top: 0 };

  constructor(host, { surface } = {}) {
    this.host = host;
    this.surface = surface ?? host;
    this.small = host.clientWidth < 768;
    this.abort = new AbortController();
    // Settles once it shows — made, warmed up and faded in — or is taken down: what a page waits on behind its curtain
    this.ready = new Promise((resolve) => (this.settle = resolve));
    // Made as the page scrolls it near: the first step waits for the page to rest
    this.scrolledAt = performance.now();

    // The script's land — mounds, ridges and craters — not the hero's dunes
    this.height = createHeight(5, { fine: false });
    // Where it looks from and towards: over the ground where it stands (the land's y is −z)
    const ground = this.height(VIEW.x, VIEW.y) + VIEW.eye;
    this.eye = new Vector3(VIEW.x, ground, -VIEW.y);
    this.target = new Vector3(VIEW.tx, ground + VIEW.lift, -VIEW.ty);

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

    if (!(await this.calm())) return;
    // Their bases a touch into the ground, as the script sets them
    this.crystals = createCrystals({
      ground: (x, y) => this.height(x, y) - 0.03,
      clusters: CLUSTERS,
      ...CLUSTER_LOOK,
    });
    this.crystals.lights.forEach((light) => (light.intensity = light.userData.strength));
    this.scene.add(this.crystals.mesh, ...this.crystals.lights);
    this.lights = createNightLights(this.scene);
    for (const [name, gain] of Object.entries(LIGHT_GAIN)) {
      const light = this.lights[name];
      light.userData.strength *= gain;
      light.intensity = light.userData.strength;
    }

    if (!(await this.calm())) return;
    // The plain starfield of the Join us land: no Milky Way
    this.universe = createUniverse({ small: this.small, milkyWay: false, ...SKY });

    const terrain = await createTerrain({
      height: this.height,
      grids: GRIDS,
      color: DUST,
      // Its fine grain softer than the hero's: the render's regolith reads smooth from here
      bump: 0.3,
      veil: VEIL,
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

    this.camera = new PerspectiveCamera(FRAME_FOV, VIEW.frame, 0.1, 600);
    this.scene = new Scene();
    // Its side of the ice cut in out of Clients (setCut): the second scene's, below the crack
    this.iceCut = createIceCut(this.renderer, SECTION_CUT);
    this.iceCut.set(0, { second: true });
    this.post = createPost(this.renderer, { small: this.small, host: this.host, cut: this.iceCut, look: LOOK });
    this.resize();
    this.setCut(this.cut.progress, this.cut.top);
  }

  /**
   * Nothing moving for a long frame to stall (BUILD): the page behind its curtain; its own section on
   * screen with only its still to see; or no scrolling for BUILD.rest ms, the backdrop resting and
   * nothing holding the page quiet
   */
  resting() {
    if (curtainDown()) return true;
    if (this.visible && this.active && !this.shown) return true;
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
    // As the still covers the section: its frame across the width (wider screens, the top cropped) or
    // up the height (narrower, the sides cropped evenly), held at its foot
    const aspect = width / height;
    const full = aspect > VIEW.frame ? [width, width / VIEW.frame] : [height * VIEW.frame, height];
    this.camera.setViewOffset(full[0], full[1], (full[0] - width) / 2, full[1] - height, width, height);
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
    Promise.all([land, sky, this.post.compile(), this.post.compileCut()])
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
    const fade = this.visible && this.active && !this.still ? FADE : 0;
    gsap.to(this.post.uniforms.uFade, { value: 1, duration: fade, ease: "power2.inOut" });
    this.settle();
  }

  /**
   * How far up it looks from its view, 0–1 (to TILT.up): a page bringing it down from the sky as it
   * scrolls in. With reduced motion it keeps to its view
   */
  setTilt(tilt) {
    this.tilt = MathUtils.clamp(tilt, 0, 1);
    this.redraw = true;
  }

  /**
   * The ice cut in out of Clients, `progress` of the way (src/lib/ice-cut.js), the section's top `top`
   * of a screen down it by then (as the page has it): while it's under way, the world shows only
   * below the crack, sampled lower where its blocks haven't jolted yet and smeared ahead of the crack
   */
  setCut(progress, top = 0) {
    this.cut = { progress, top };
    const screen = window.innerHeight;
    this.iceCut?.set(progress, {
      aspect: document.documentElement.clientWidth / screen,
      top,
      tall: this.host.clientHeight / screen,
    });
    this.redraw = true;
  }

  /** Whether it's drawn while on screen: a page holds it while something covers it (About's sky, before its call) */
  setActive(active) {
    this.active = active;
    this.redraw = true;
  }

  /** The view for now: the sway, the mouse's turn, eased, and the page's tilt */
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
    const tilt = this.still ? 0 : this.tilt * MathUtils.degToRad(TILT.up);
    forward.applyAxisAngle(_right, this.look.pitch + tilt);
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
    // Its first frames — the dearest — where nothing moves (resting), on screen or not; then drawn while on screen (and not held)
    if (this.warmup > 0 ? !this.resting() : !this.visible || !this.active) return;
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
    // The first warm-up frame, unseen, goes through the cut too: its passes have run once (the
    // driver's first-draw work done) before anyone scrolls there. Under way, its noise moves on
    const rehearse = this.warmup === WARMUP && !this.iceCut.active;
    if (rehearse) this.iceCut.set(0.5);
    else if (this.iceCut.active && !this.still) this.iceCut.jitter();
    this.post.render({
      drawSky: () => this.renderer.render(this.universe.scene, this.universe.camera),
      drawScene: () => this.renderer.render(this.scene, this.camera),
    });
    if (rehearse) this.iceCut.set(this.cut.progress);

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
    this.settle();
    this.abort.abort();
    this.motion.revert();
    gsap.ticker.remove(this.tick);
    window.removeEventListener("scroll", this.onScroll);
    this.surface.removeEventListener("pointermove", this.onPointerMove);
    this.surface.removeEventListener("pointerleave", this.onPointerLeave);
    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();
    this.crystals?.dispose();
    this.terrain?.dispose();
    this.universe?.dispose();
    this.wind?.dispose();
    if (this.post) {
      gsap.killTweensOf(this.post.uniforms.uFade);
      this.post.dispose();
    }
    this.iceCut?.dispose();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.forceContextLoss();
      this.renderer.domElement.remove();
    }
  }
}

/**
 * Starts making the closing call's world in `host` (an element filling the section) — behind the
 * page's curtain if it's down (BUILD); its `ready` settles once it shows. Without WebGL 2 it gives
 * up, leaving the still
 */
export function createClosingWorld(host, options) {
  try {
    return new ClosingWorld(host, options);
  } catch (error) {
    console.warn("The closing call's world could not start:", error);
    return null;
  }
}
