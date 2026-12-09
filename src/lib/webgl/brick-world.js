import {
  HalfFloatType,
  MathUtils,
  NoToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  Raycaster,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { siteSound } from "@/lib/audio/site-sound";
import { gsap } from "@/lib/gsap";
import { ideasAt, storyAt } from "@/lib/hero-story";
import { createBricks, HALVES, MARK, STAGE, STORY } from "@/lib/webgl/brick-world/bricks";
import { createIntro } from "@/lib/webgl/brick-world/intro";
import { holdQuiet, liftCurtain, setCovering } from "@/lib/webgl/cover";
import { createIceCut } from "@/lib/webgl/ice-cut";
import { readHex } from "@/lib/webgl/night-gradient";
import { createCrystalEnvironment, createCrystals } from "@/lib/webgl/planet/crystals";
import { CRYSTALS, createNightLights, GROUND, WIND_URL } from "@/lib/webgl/planet/night";
import { BLOOM, createPost } from "@/lib/webgl/planet/post";
import { createHeight, createTerrain } from "@/lib/webgl/planet/terrain";
import { createUniverse } from "@/lib/webgl/planet/universe";

/*
 * The Home hero's world (docs/home-r83-storyboard.md): a brick gate on a moonlit planet in deep
 * space — the designer's Portal (portal13.py), live — built of the IGLOO clone's own ice bricks,
 * at the igloo's size, with polished crystals of the brand's blue at its feet, standing on a crown
 * of rock in a field of sand dunes, the wind drifting sand over them (planet/terrain.js). Over it a
 * black sky of twinkling stars wheels slowly, shooting stars streaking past (planet/universe.js).
 *
 * On landing it plays the IGLOO clone's intro (brick-world/intro.js): out of the dark the gate's
 * outline draws itself inside a spreading lattice of flickering lines, the bricks come in behind a
 * front of blue light, a ring of blue triangles races out over the ground and the land comes in
 * behind it, and the camera comes down from high over the gate to the rest view, the hero's words
 * following. At rest every brick
 * breathes out and back and the pointer pushes the bricks near it out, their seams lit blue —
 * the igloo's motion, numbers and easing (the IGLOO clone's Igloo.js), its plexus of lines and
 * readouts linking the pushed bricks (brick-world/plexus.js) — and the mouse turns the view a little
 * around the gate. With the site's sound on (src/lib/audio/site-sound.js, the clone's own sounds)
 * the planet has its wind and the pushed bricks the igloo's hum. Scrolling plays the story, a touch behind the scroll so
 * each move eases: the view pulls back, the gate comes down brick by brick, the bricks split —
 * the gate breathes out and comes apart from the keystone down, every one of its bricks gliding to
 * its place in two halves of a sphere in front of it — design white to the left, development faded
 * blue to the right — as the planet falls away into the dark; the halves hang apart, their ideas
 * coming up beside them a pair at a time, then glide together and lock into one sphere that turns
 * slowly, and that the pointer (or a finger, sideways) can take hold of and spin.
 *
 * Leaving, it cuts into What we do as the IGLOO clone's scenes cut into each other (setCut: the ice
 * cut, src/lib/ice-cut.js) — its last frame held, cut a little further each frame.
 *
 * Pages drive it with setProgress(0–1, the pinned hero's scroll) and hear back when it's in
 * (onReady), when its words should come in (onIntro), which ideas show and where (onIdeas) and
 * which half of the sphere the pointer is over (onHover). With reduced motion it's three stills —
 * the gate, the two halves, the sphere — drawn when they change, and no intro.
 */

/** The rest view: the script's camera (35 mm on a 36 mm sensor, so 35.6° tall on its 16:10 frame) */
const VIEW = {
  position: new Vector3(0.35, 0.6, 8.6),
  target: new Vector3(0, 1.95, 0),
  fov: 35.6,
};

/**
 * The intro's view, the camera comes down from it: a little over the rest view's spot — 3 units
 * up, looking down at the gate at about 13° — aimed a little lower than the rest view (the user,
 * 2026-12-09: the clone's own start, as high above the gate as across from it, looking down at 46°,
 * was too high; a short way down instead)
 */
const INTRO_VIEW = {
  position: new Vector3(0.35, 3.6, 8.6),
  target: new Vector3(0, 1.62, 0),
};

/** The look around (00d): up to `yaw`° either way and `pitch`° up and down, back to the centre `idle` s after the mouse stops */
const LOOK = { yaw: 9, pitch: 3, idle: 1.6, follow: 0.028 };

/**
 * The ideas (HeroIdeas states them beside their bricks, held in the story while the halves hang
 * apart — hero-story.js): all of them as the hold starts, one after another in their order,
 * `stagger` s apart (the user, 2026-12-09: in one scroll, staggered), each with the clone's short
 * blip (site-sound.js), staying till the hold is over. Beside the halves a half's ideas begin
 * `clear` × the sphere's radius out from the half's centre, clear of it, and zigzag out from there
 * (the user, 2026-12-09: not straight one under another): each `zigzag` × the radius further out,
 * in its half's order — the first close to the half, the second furthest, the third between
 */
const IDEAS = { stagger: 0.25, clear: 1.12, zigzag: [0, 0.45, 0.22] };

/**
 * The view while the halves hang apart: in the middle of the screen (the user, 2026-12-09), looked
 * at from `rise` above, and made to fit their ideas (HeroIdeas). From md up the ideas stand beside
 * the halves — each half's column `column` rem wide (its w-60), `gap` rem past its line's end,
 * inside the page's gutter, and its ideas, a band apart (MARK.bands), at least `row` rem apart (a
 * tag and two lines of text-body) — so the camera stands `distance` away, but further back if the
 * columns need the room, or nearer if the ideas do (the columns come first). On phones there's no
 * room beside them: the ideas are listed under the halves.
 */
const APART = { distance: 8.8, rise: 0.275, column: 15, gap: 0.75, row: 5.25 };

/** The story follows the scroll this much of the way a frame (at 60 fps), so every move eases in and out */
const FOLLOW = 0.085;

/**
 * Dragging the whole sphere: it turns `gain` times as fast as its face would follow the pointer
 * (so a drag across it turns it a good way round) and tips up or down `tilt` radians at most; a
 * press that moves more than `slop` px is a drag rather than a tap
 */
const DRAG = { gain: 1.25, tilt: 0.5, slop: 6 };

/**
 * Once the halves have locked, the camera looks this far (world units) below the stage's centre, so
 * the sphere rises above the screen's middle and the statement fits under it (Why Zerror slider).
 * From the end's 7.8 units away the view is 5 units tall: 0.225 is 4.5% of it — globals.css's
 * --spacing-sphere-top, where the sphere's halves' buttons sit.
 */
const SPHERE_LIFT = 0.225;
const STAGE_VIEW = STAGE.center
  .clone()
  .setY(STAGE.center.y - SPHERE_LIFT)
  .toArray();

/**
 * The camera over the story, beat by beat (each eased in and out, holding between): one long
 * glide back and up from the gate as it comes apart, level with the two halves as they form in
 * front of it, in the middle of the screen (`apart`: where APART puts it, for their ideas); held
 * on them while they hang apart; in a little as they close, the sphere still in the middle as they
 * lock; then up the screen, making room for the statement under it (HeroStage); held on it
 */
const { x: SX, y: SY, z: SZ } = STAGE.center;
const PATH = [
  { at: 0, position: [0.35, 0.6, 8.6], target: [0, 1.95, 0], fov: 35.6 },
  { at: 0.4, apart: true, fov: 35.6 },
  { at: 0.55, apart: true, fov: 35.6 },
  { at: 0.8, position: [SX, SY + APART.rise, SZ + 7.8], target: [SX, SY, SZ], fov: 35.6 },
  { at: 0.87, position: [SX, SY - SPHERE_LIFT + APART.rise, SZ + 7.8], target: STAGE_VIEW, fov: 35.6 },
  { at: 1, position: [SX, SY - SPHERE_LIFT + APART.rise, SZ + 7.8], target: STAGE_VIEW, fov: 35.6 },
].map((key) => ({
  ...key,
  position: new Vector3(...(key.position ?? [0, 0, 0])),
  target: new Vector3(...(key.target ?? [0, 0, 0])),
}));

/** The planet: on until `world[0]`, gone (fallen away, `sink` units down) by `world[1]` */
const WORLD = { fade: [0.2, 0.34], sink: 4 };

/**
 * The crystals' light on the bricks near them (the planet's night: planet/night.js — the moon, the
 * lights, the sand, the crystals' blue): how strongly it reaches them, in the bricks' shader's own
 * stand-in for it
 */
const CRYSTALS_ON_BRICKS = 0.28;

/**
 * Frames drawn before the intro starts: the first compiles every shader — a long frame the intro's
 * timeline would run on through unseen (GSAP's lag smoothing is off, for Lenis), eating its start
 */
const WARMUP = 2;

/** Pixel ratio: capped, and lowered (to `min`) while frames run slower than `fps` */
const RESOLUTION = { max: 1.75, maxSmall: 1.5, min: 1, fps: 42, step: 0.25 };

/** Reduced motion: the story as three stills — the gate, the two halves, the sphere */
const STILLS = [
  { below: 0.36, progress: 0 },
  { below: 0.76, progress: 0.47 },
  { below: Infinity, progress: 1 },
];

const smooth = (a, b, x) => MathUtils.smoothstep(x, a, b);
const lerpFPS = (from, to, amount, frames) => from + (to - from) * (1 - Math.pow(1 - amount, frames));

const _v = new Vector3();
const _v2 = new Vector3();
const _right = new Vector3();
const _up = new Vector3();
const _centre = new Vector3();

class BrickWorld {
  progress = 0;
  shown = 0;
  time = 0;
  visible = false;
  focusHalf = null;
  hoverHalf = null;
  pointer = { ndc: new Vector2(), inside: false, moved: -Infinity, touchUntil: 0 };
  // The sphere in hand: the pointer holding it, where it was, the turn not yet drawn, the tip
  drag = null;
  // The last press dragged the sphere — so it wasn't a tap (HeroStage ignores the tap)
  dragged = false;
  // The last press on the sphere: the half it landed on, and when
  press = { half: null, at: -Infinity };
  look = { yaw: 0, pitch: 0 };
  warmup = 0;
  world = 1;
  // The story as drawn (the scroll, eased, `shown`, then held — hero-story.js)
  story = 0;
  // The ideas: whether they're up, when each shows from, whether each shows, where their bricks are
  ideasOn = false;
  anchors = null;
  // How far apart the halves hang (narrow screens bring them in), and the view that fits their ideas (APART)
  spread = 1;
  apart = { beside: false, distance: APART.distance };
  pixelRatio = 1;
  buffer = new Vector2(1, 1);
  frameTimes = [];

  constructor(host, { surface, ideas = [], onReady, onIntro, onHover, onIdeas }) {
    this.host = host;
    this.surface = surface ?? host;
    this.onReady = onReady;
    this.onHover = onHover;
    this.onIdeas = onIdeas;
    this.ideas = ideas;
    this.ideasAt = ideas.map(() => Infinity);
    this.ideasShown = ideas.map(() => false);
    this.screenIdeas = ideas.map(() => ({ x: 0, y: 0, edge: 0, shown: false }));
    // Each idea's place among its half's (its step of the zigzag)
    this.ideaRanks = ideas.map(
      (idea, index) => ideas.slice(0, index).filter((other) => other.half === idea.half).length,
    );
    this.small = host.clientWidth < 768;
    this.abort = new AbortController();

    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    // Throws without WebGL 2 — createBrickWorld() catches it
    // See-through: once the planet falls away, Home's fixed backdrop is the night behind the sphere (post.js)
    this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NoToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.autoClear = true;
    host.append(canvas);

    this.camera = new PerspectiveCamera(VIEW.fov, 1, 0.1, 600);
    this.scene = new Scene();
    // Its side of the ice cut into What we do (setCut)
    this.iceCut = createIceCut(this.renderer);
    this.post = createPost(this.renderer, { small: this.small, host, seeThrough: true, cut: this.iceCut });

    // The wind's noise: the sand drifting over the land
    this.wind = new TextureLoader().load(WIND_URL);
    this.wind.wrapS = this.wind.wrapT = RepeatWrapping;
    this.wind.colorSpace = SRGBColorSpace;

    this.height = createHeight(5, { dunes: true });
    this.bricks = createBricks({
      anisotropy: Math.min(8, this.renderer.capabilities.getMaxAnisotropy()),
      points: ideas,
    });
    this.scene.add(this.bricks.group);

    // The intro: its lattice, readouts and the gate's outline, and what it moves everywhere else —
    // played without multisampling (setMultisample), which comes back once it's over
    this.intro = createIntro({
      onUi: onIntro,
      onEnd: () => {
        this.post.setMultisample(true);
        holdQuiet(this, false);
      },
    });
    this.scene.add(this.intro.group);

    this.environment = createCrystalEnvironment(this.renderer);
    this.crystals = createCrystals({
      ground: this.height,
      light: { color: CRYSTALS.light },
      glass: { color: readHex(host, "--color-brand") ?? CRYSTALS.fallback, envMap: this.environment.texture },
    });
    this.scene.add(this.crystals.mesh, ...this.crystals.lights);
    // The crystals' blue on the bricks near them, in the bricks' own shader
    this.crystals.clusters.forEach((cluster, index) => {
      const { position } = cluster.light;
      this.bricks.uniforms.uCrystals.value[index].set(
        position.x,
        position.y,
        position.z,
        CRYSTALS_ON_BRICKS * cluster.size,
      );
    });
    this.bricks.uniforms.uCrystalColor.value.set(...CRYSTALS.light);

    this.universe = createUniverse({ small: this.small });
    this.createLights();

    // Ready once the land, the bricks and the intro are in
    let waiting = 3;
    const loaded = () => {
      waiting -= 1;
      if (waiting === 0 && !this.disposed) this.start();
    };
    this.bricks.ready.then(() => {
      this.intro.setOutline(this.bricks.gateEdges());
      loaded();
    });
    this.intro.ready.then(loaded);
    createTerrain({
      height: this.height,
      color: GROUND,
      dunes: true,
      wind: this.wind,
      // Read as the land's shader compiles, on the first frame — after the intro has loaded them
      intro: this.intro.textures,
      small: this.small,
      signal: this.abort.signal,
    }).then((terrain) => {
      if (!terrain || this.disposed) return terrain?.dispose();
      this.terrain = terrain;
      this.scene.add(...terrain.meshes);
      loaded();
    });

    this.raycaster = new Raycaster();
    this.gatePlane = new Plane(new Vector3(0, 0, 1), 0);
    this.listen();
    this.resize();
    // Looking at it from the console while building: window.__brickWorld
    if (process.env.NODE_ENV === "development") window.__brickWorld = this;
  }

  createLights() {
    this.lights = createNightLights(this.scene, { shadow: { size: this.small ? 1024 : 2048 } });
  }

  listen() {
    const { surface } = this;
    this.onPointerMove = (event) => {
      if (this.drag?.id === event.pointerId) this.dragTo(event);
      if (event.pointerType === "touch") return;
      this.setPointer(event);
      this.pointer.inside = true;
      this.pointer.moved = this.time;
    };
    this.onPointerLeave = () => {
      this.pointer.inside = false;
    };
    // The whole sphere can be taken hold of; otherwise, on touch, no look around — a tap gives the
    // gate one short push (storyboard)
    this.onPointerDown = (event) => {
      this.dragged = false;
      if (this.grab(event) || event.pointerType !== "touch") return;
      this.setPointer(event);
      this.pointer.touchUntil = this.time + 0.6;
    };
    this.onPointerUp = (event) => {
      if (this.drag?.id === event.pointerId) this.letGo();
    };
    surface.addEventListener("pointermove", this.onPointerMove);
    surface.addEventListener("pointerleave", this.onPointerLeave);
    surface.addEventListener("pointerdown", this.onPointerDown);
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      surface.addEventListener(type, this.onPointerUp);
    }

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.host);
    // Only with some of it on screen (a box touching the screen's edge counts as intersecting); and
    // whether all of it is — its stage pinned — or it's leaving (tick holds its last frame then)
    this.intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        this.visible = entry.isIntersecting && entry.intersectionRatio > 0;
        this.inFull = entry.intersectionRatio >= 0.99;
        if (!this.visible) this.quiet();
      },
      { threshold: [0, 0.001, 0.99] },
    );
    this.intersectionObserver.observe(this.host);

    this.tick = this.tick.bind(this);
    this.motion = gsap.matchMedia();
    this.motion.add(
      { animate: "(prefers-reduced-motion: no-preference)", reduce: "(prefers-reduced-motion: reduce)" },
      ({ conditions }) => {
        this.still = conditions.reduce;
        if (this.started) this.redraw = true;
        if (this.started && this.still) this.intro.skip();
        gsap.ticker.add(this.tick);
        return () => gsap.ticker.remove(this.tick);
      },
    );
  }

  setPointer(event) {
    const box = this.renderer.domElement.getBoundingClientRect();
    this.pointer.ndc.set(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      -((event.clientY - box.top) / box.height) * 2 + 1,
    );
  }

  /** A press on the whole sphere takes hold of it (the main button, a finger or a pen) — true if it did */
  grab(event) {
    if (this.story < STORY.one || (event.pointerType === "mouse" && event.button !== 0)) return false;
    this.setPointer(event);
    this.raycaster.setFromCamera(this.pointer.ndc, this.camera);
    const half = this.bricks.pickHalf(this.raycaster.ray);
    if (!half) return false;
    this.press = { half, at: performance.now() };
    this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: 0, yaw: 0, pitch: 0 };
    this.surface.setPointerCapture?.(event.pointerId);
    this.surface.toggleAttribute("data-dragging", true);
    // No text selected, nothing dragged out with the mouse
    if (event.pointerType === "mouse") event.preventDefault();
    this.redraw = true;
    return true;
  }

  /** The sphere in hand follows the pointer: across turns it, up and down tips it */
  dragTo(event) {
    const { drag } = this;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag.x = event.clientX;
    drag.y = event.clientY;
    drag.moved += Math.hypot(dx, dy);
    if (drag.moved > DRAG.slop) this.dragged = true;
    const perPixel = this.turnPerPixel();
    drag.yaw += dx * perPixel;
    drag.pitch = MathUtils.clamp(drag.pitch + dy * perPixel, -DRAG.tilt, DRAG.tilt);
    this.redraw = true;
  }

  /** Let go: the sphere coasts on into its own turn and rights itself (bricks.update) */
  letGo() {
    this.drag = null;
    this.surface.toggleAttribute("data-dragging", false);
    this.redraw = true;
  }

  /**
   * The half a tap just now landed on — what a tap shows, as the sphere turns and its halves don't
   * stay under their buttons — or null (a drag, or a click with no press, from a keyboard or a screen reader)
   */
  tappedHalf() {
    return !this.dragged && performance.now() - this.press.at < 1000 ? this.press.half : null;
  }

  /** The turn for a pixel of drag: as fast as the sphere's face would keep up with the pointer, × DRAG.gain */
  turnPerPixel() {
    const distance = this.camera.position.distanceTo(STAGE.center);
    const tall = (2 * distance * Math.tan(MathUtils.degToRad(this.camera.fov / 2))) / this.camera.zoom;
    const radius = (this.bricks.sphereRadius / tall) * this.host.clientHeight;
    return DRAG.gain / Math.max(1, radius);
  }

  resize() {
    const width = Math.max(1, this.host.clientWidth);
    const height = Math.max(1, this.host.clientHeight);
    this.small = width < 768;
    const cap = this.small ? RESOLUTION.maxSmall : RESOLUTION.max;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, this.pixelCap ?? cap);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(width, height, false);
    this.buffer.set(Math.round(width * this.pixelRatio), Math.round(height * this.pixelRatio));
    this.post.setSize(this.buffer.x, this.buffer.y);
    const aspect = width / height;
    // Igloo's framing on narrow screens: wider, so the gate still fits
    this.camera.aspect = aspect;
    this.camera.zoom = Math.min(1, aspect * 1.25);
    this.camera.updateProjectionMatrix();
    this.aspect = aspect;
    this.iceCut.set(this.iceCut.progress, { aspect: width / window.innerHeight, tall: height / window.innerHeight });
    this.spread = MathUtils.clamp(aspect / 1.25, 0.45, 1);
    this.apart = this.fitApart(width, height);
    this.redraw = true;
  }

  /**
   * The view while the halves hang apart (APART): whether their ideas stand beside them (from md
   * up) — and how far away the camera stands for them
   */
  fitApart(width, height) {
    const style = getComputedStyle(document.documentElement);
    // The site's rem is fluid from md up (fonts.css): read it, never assume 16px
    const rem = parseFloat(style.fontSize) || 16;
    if (width < 48 * rem) return { beside: false, distance: APART.distance };
    const gutter = (parseFloat(style.getPropertyValue("--spacing-gutter")) || 0) * rem;
    // From `distance` away, a world unit at the halves is height / 2 / (distance × tan) px
    const tan = Math.tan(MathUtils.degToRad(VIEW.fov / 2)) / this.camera.zoom;
    const radius = this.bricks.sphereRadius;
    // The columns' start, this far from the middle, must leave room for a column inside the gutter:
    // no nearer than `near`…
    const reach = HALVES.gap * this.spread + radius * (IDEAS.clear + Math.max(...IDEAS.zigzag));
    const room = Math.max(1, width / 2 - gutter - (APART.column + APART.gap) * rem);
    const near = (reach * height) / 2 / (tan * room);
    // …and the ideas, a band apart, must stay a row apart: no further than `far`
    const band = Math.min(...MARK.bands.slice(1).map((below, index) => MARK.bands[index] - below));
    const far = (band * radius * height) / 2 / (tan * APART.row * rem);
    return { beside: true, distance: Math.max(near, Math.min(APART.distance, far)) };
  }

  /**
   * Everything's in: the intro plays — unless the page opened further down, or with reduced motion.
   * Unseen under the hero's black (HeroStage), it waits for the scene's shaders, compiled ahead —
   * side by side, off the page's thread, where the browser can (KHR_parallel_shader_compile) — and
   * then for a couple of frames (WARMUP)
   */
  start() {
    const atTop = this.progress < 0.01;
    this.bricks.uniforms.tTriangles.value = this.intro.textures.triangles;
    const run = () => {
      this.started = true;
      this.shown = this.progress;
      this.redraw = true;
    };
    if (this.still || !atTop) {
      liftCurtain(0);
      run();
      this.intro.skip();
      this.onReady?.();
      this.post.compileCut().catch(() => {});
      return;
    }
    // Compiled as they'll be drawn: into a linear half-float target (the finish's), not the canvas —
    // else they're compiled again, on the spot, for it. Meanwhile the page's other worlds finish
    // warming up behind the cover (What we do's engine: cover.js), so none of it stalls the intro.
    // The cut into What we do too, long before anyone scrolls to it
    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
    this.renderer.setRenderTarget(target);
    const compiled = Promise.all([
      this.renderer.compileAsync(this.scene, this.camera),
      this.renderer.compileAsync(this.universe.scene, this.universe.camera),
      this.post.compileCut(),
    ]);
    this.renderer.setRenderTarget(null);
    Promise.all([compiled, liftCurtain()])
      .catch(() => {})
      .then(() => {
        target.dispose();
        if (this.disposed) return;
        run();
        // The intro plays without multisampling (back once it's over: onEnd) — the warm-up sets it up
        this.post.setMultisample(false);
        this.warmup = WARMUP;
      });
  }

  /**
   * The warm-up drawn: the intro starts (or, the page scrolled meanwhile, jumps to its end) and the
   * black lifts. While it plays, nothing else on the page may make a long frame (cover.js holdQuiet —
   * the closing call finishing its world waits for its end)
   */
  begin() {
    if (this.progress > 0.01) this.intro.skip();
    else {
      holdQuiet(this, true);
      this.intro.play();
    }
    this.onReady?.();
  }

  setProgress(progress) {
    this.progress = MathUtils.clamp(progress, 0, 1);
    this.redraw = true;
    // Scrolled into the story while the intro plays: it plays out quickly
    if (this.started && this.progress > 0.01) this.intro.hurry();
  }

  /**
   * The ice cut into What we do, `progress` of the way (src/lib/ice-cut.js), the stage moved `lift`
   * of its height up the screen by then (HeroStage moves it). Once it's begun the world holds its
   * frame and only the cut moves on (tick) — all of it cut away at the end; the first frame of it,
   * and the first back out of it, are drawn whole
   */
  setCut(progress, lift = 0) {
    const was = this.iceCut.progress > 0;
    this.iceCut.set(progress, { top: -lift });
    const now = this.iceCut.progress > 0;
    if (now !== was) this.redraw = true;
    this.cutMoved = true;
  }

  /** Keyboard focus on one of the sphere's halves shows it as the pointer would */
  setFocusHalf(half) {
    this.focusHalf = half;
    this.redraw = true;
  }

  /** A key of the camera's path — the halves apart, in the middle, at the distance for their ideas (APART) */
  pathKey(key) {
    if (!key.apart) return key;
    key.target.set(SX, SY, SZ);
    key.position.set(SX, SY + APART.rise, SZ + this.apart.distance);
    return key;
  }

  /** The camera for a point of the story: the path, the intro, the look around */
  placeCamera(progress, frames) {
    let i = 0;
    while (i < PATH.length - 2 && progress > PATH[i + 1].at) i++;
    const a = this.pathKey(PATH[i]);
    const b = this.pathKey(PATH[i + 1]);
    const t = smooth(0, 1, (progress - a.at) / (b.at - a.at));
    const position = _v.lerpVectors(a.position, b.position, t);
    const target = _v2.lerpVectors(a.target, b.target, t);
    const fov = MathUtils.lerp(a.fov, b.fov, t);

    // The intro: from high over the gate down to the view (IglooScene's introWeight)
    const { weight, touch } = this.intro.state;
    if (weight < 1) {
      position.lerpVectors(INTRO_VIEW.position, position.clone(), weight);
      target.lerpVectors(INTRO_VIEW.target, target.clone(), weight);
    }

    // The look around, on the gate only — let in by the intro (the clone's touchAmount): the mouse
    // turns the view; it settles back when the mouse rests
    const rest = this.still ? 0 : (1 - smooth(0.01, 0.08, progress)) * touch;
    const active = this.pointer.inside && this.time - this.pointer.moved < LOOK.idle && rest > 0;
    const aimYaw = active ? this.pointer.ndc.x * MathUtils.degToRad(LOOK.yaw) : 0;
    const aimPitch = active ? this.pointer.ndc.y * MathUtils.degToRad(LOOK.pitch) : 0;
    this.look.yaw = lerpFPS(this.look.yaw, aimYaw * rest, LOOK.follow, frames);
    this.look.pitch = lerpFPS(this.look.pitch, aimPitch * rest, LOOK.follow, frames);
    const offset = position.clone().sub(target);
    offset.applyAxisAngle(_v.set(0, 1, 0), this.look.yaw);
    const right = new Vector3().crossVectors(offset, _v.set(0, 1, 0)).normalize();
    offset.applyAxisAngle(right, -this.look.pitch);

    this.camera.position.copy(target).add(offset);
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(target);
    this.camera.updateMatrixWorld();
  }

  /** The gate's hover: where the pointer meets the gate's plane, and how strongly it pushes */
  gatePointer() {
    const { pointer } = this;
    const touching = this.time < pointer.touchUntil;
    if ((!pointer.inside && !touching) || this.still) return null;
    this.raycaster.setFromCamera(pointer.ndc, this.camera);
    const hit = this.raycaster.ray.intersectPlane(this.gatePlane, _v);
    if (!hit) return null;
    return { x: hit.x, y: hit.y, strength: touching ? smooth(0, 0.2, pointer.touchUntil - this.time) : 1 };
  }

  /** The sphere's hover, once it's whole and not in hand: which half the pointer is over (or keyboard focus) */
  updateHover() {
    let half = null;
    const whole = this.story >= STORY.one && !this.drag;
    if (whole && this.pointer.inside) {
      this.raycaster.setFromCamera(this.pointer.ndc, this.camera);
      half = this.bricks.pickHalf(this.raycaster.ray);
    }
    half = half ?? (whole ? this.focusHalf : null);
    if (half !== this.hoverHalf) {
      this.hoverHalf = half;
      this.onHover?.(half);
    }
  }

  /** Lights, fog and the post for how much of the planet is still there — and how far the intro's got */
  updateWorld(progress) {
    const intro = this.intro.state;
    const world = 1 - smooth(WORLD.fade[0], WORLD.fade[1], progress);
    const sink = -WORLD.sink * smooth(WORLD.fade[0] - 0.02, WORLD.fade[1], progress) ** 1.5;
    if (this.terrain) {
      const { uniforms } = this.terrain;
      uniforms.uWorld.value = world;
      uniforms.uTime.value = this.time;
      uniforms.uIntro.value = intro.wave;
      uniforms.uIntro2.value = intro.wave2;
      uniforms.uIntroNear.value = intro.near;
      uniforms.uIntroFar.value = intro.far;
      this.terrain.meshes.forEach((mesh) => {
        mesh.position.y = sink;
        mesh.visible = world > 0.001;
      });
      this.terrain.material.depthWrite = world > 0.99;
    }
    // The crystals stand on the gate's ground: they come in with it (drawn all along, unseen till
    // then — so their glass isn't first compiled mid-intro, a hitch)
    const ground = world * intro.near;
    this.crystals.uniforms.uWorld.value = ground;
    this.crystals.uniforms.uTime.value = this.time;
    this.crystals.mesh.position.y = sink;
    this.crystals.mesh.visible = world > 0.001;
    // Their light on the land dies away as the gate comes apart (low in the crystals, it's a hot
    // spot on the ground that only they hide — and the camera rises above them)
    const glow = ground * (1 - smooth(STORY.lift[0], STORY.lift[0] + 0.12, progress));
    this.crystals.lights.forEach((light) => (light.intensity = light.userData.strength * glow));

    const { lights } = this;
    for (const name of ["moon", "skyFill", "slopeFill", "night"])
      lights[name].intensity = lights[name].userData.strength * world;
    this.bricks.uniforms.uWorld.value = world;
    this.bricks.uniforms.uStudio.value = 1 - world;
    this.bricks.uniforms.uIntroMaterialize.value = intro.materialize;

    this.post.uniforms.uWorld.value = world;
    this.post.uniforms.uFade.value = intro.fade;
    this.post.uniforms.uBloom.value = BLOOM.intensity * intro.bloom;
    this.world = world;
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
    // While the planet fills the screen — or the hero's black, till it's in — the page's backdrop
    // behind it rests (cover.js)
    setCovering(this, this.visible && (!this.started || this.world >= 0.999));
    if (!this.started || !this.visible) return;
    // Its stage leaving the screen (it only does once the story's told), What we do coming up under
    // it: its last frame held — little in it moves by then, and the engine coming in needs the GPU —
    // unless the sphere's in hand or something asks for a frame. Back in full, it carries on. Cut
    // into What we do (setCut), the same — only the cut moves on over the frame held: each frame, its
    // noise with it (with reduced motion, as the scroll moves it)
    const cutting = this.iceCut.progress > 0;
    if ((!this.inFull || cutting) && !this.drag && !this.redraw) {
      if (cutting && (this.cutMoved || !this.still)) {
        this.cutMoved = false;
        if (!this.still) this.iceCut.jitter();
        this.post.renderCut();
      }
      return;
    }
    const seconds = Math.min(deltaTime, 100) / 1000;
    this.time += seconds;
    const frames = seconds * 60;

    // The story eases after the scroll — holding still a while, the halves apart, as their ideas
    // come up (hero-story.js). With reduced motion: a still for each part of the story, drawn when
    // it changes (the ideas come and go all the same)
    let scroll = this.progress;
    if (!this.still && Math.abs(scroll - this.shown) > 1e-4) scroll = lerpFPS(this.shown, scroll, FOLLOW, frames);
    this.shown = scroll;
    let { story, held } = storyAt(scroll);
    const ideasChanged = this.updateIdeas(held);
    if (this.still) {
      story = STILLS.find((still) => story < still.below).progress;
      if (!this.redraw && story === this.story) {
        if (ideasChanged) this.reportIdeas();
        return;
      }
    }
    this.story = story;
    this.redraw = false;
    const progress = story;

    this.placeCamera(progress, this.still ? 60 : frames);
    this.updateWorld(progress);
    this.updateHover();
    // The sphere in hand: the turn since the last frame (taken), and the tip
    const drag = this.drag && { yaw: this.drag.yaw, pitch: this.drag.pitch };
    if (this.drag) this.drag.yaw = 0;
    const { active: pushing, anchors } = this.bricks.update({
      progress,
      time: this.time,
      frames: this.still ? 60 : frames,
      pointer: this.gatePointer(),
      hoverHalf: this.hoverHalf,
      drag,
      still: this.still,
      // On narrow screens the two clusters come in, so both stay in view
      spread: this.spread,
      intro: this.intro.state.breath,
      lit: this.ideasShown,
      camera: this.camera,
      viewport: this.buffer,
      pixelRatio: this.pixelRatio,
    });
    this.anchors = anchors;
    // While the story holds (and as an idea comes or goes), where the ideas' bricks are for the page
    if (ideasChanged || (held > 0 && held < 1)) this.reportIdeas();
    this.intro.update({ time: this.time, height: this.buffer.y });
    // The planet's sound: its wind while it's there, the bricks' hum while the pointer pushes them
    siteSound.setLevel("wind", this.world);
    siteSound.setLevel("hum", pushing ? this.world : 0);
    this.universe.update({
      camera: this.camera,
      time: this.time,
      pixelRatio: this.pixelRatio,
      width: this.buffer.x,
      height: this.buffer.y,
      // The stars fade up with the intro (the clone's sky, from its flat colour)
      opacity: this.world * this.intro.state.sky,
    });

    this.post.uniforms.uTime.value = this.time;
    if (cutting && !this.still) this.iceCut.jitter();
    this.cutMoved = false;
    // The first warm-up frame, unseen under the black, goes through the cut into What we do as well:
    // its passes have run once (the driver's own first-draw work done) long before anyone scrolls there
    const rehearse = this.warmup === WARMUP && !cutting;
    if (rehearse) this.iceCut.set(0.5);
    this.post.render({
      drawSky: () => this.renderer.render(this.universe.scene, this.universe.camera),
      drawScene: () => this.renderer.render(this.scene, this.camera),
    });
    if (rehearse) this.iceCut.set(0);
    // Warming up, the frames' times don't count towards the pixel ratio (the long one would lower it)
    if (this.warmup > 0) {
      this.warmup -= 1;
      if (this.warmup === 0) this.begin();
    } else if (!this.still) {
      this.adapt(deltaTime);
    }
  }

  /**
   * The ideas for `held` (0–1 through the story's hold): as they come in, all of them, one after
   * another (IDEAS); as they go, all at once. Each blips as it comes. True if any came or went.
   */
  updateIdeas(held) {
    const { ideas } = this;
    if (!ideas.length) return false;
    const on = ideasAt(held);
    if (on !== this.ideasOn) {
      this.ideasOn = on;
      ideas.forEach((_, index) => {
        this.ideasAt[index] = on ? this.time + (this.still ? 0 : index * IDEAS.stagger) : Infinity;
      });
    }
    let changed = false;
    ideas.forEach((_, index) => {
      const shown = this.time >= this.ideasAt[index];
      if (shown === this.ideasShown[index]) return;
      this.ideasShown[index] = shown;
      changed = true;
      if (shown) siteSound.play("point");
    });
    return changed;
  }

  /**
   * To the page: where the ideas' bricks are on the stage (css px: their outer faces), where each
   * half's column begins beside it (`edge`: clear of its side of the sphere) and which show — and how
   * they're laid out: `beside` the halves, or under them (`below`: the halves' lowest point, px)
   */
  reportIdeas() {
    if (!this.onIdeas || !this.anchors) return;
    const width = this.host.clientWidth;
    const height = this.host.clientHeight;
    const radius = this.bricks.sphereRadius;
    const toScreen = (v) => v.project(this.camera).set(((v.x + 1) / 2) * width, ((1 - v.y) / 2) * height, 0);
    _right.setFromMatrixColumn(this.camera.matrixWorld, 0);
    _up.setFromMatrixColumn(this.camera.matrixWorld, 1);
    const edges = {};
    let below = 0;
    for (const [name, side] of [
      ["design", -1],
      ["development", 1],
    ]) {
      this.bricks.halfCentre(name, _centre);
      const centre = toScreen(_v.copy(_centre)).x;
      const across = Math.abs(toScreen(_v.copy(_centre).addScaledVector(_right, radius)).x - centre);
      edges[name] = { centre, side, across };
      below = Math.max(below, toScreen(_v.copy(_centre).addScaledVector(_up, -radius)).y);
    }
    this.ideas.forEach((idea, index) => {
      const at = this.screenIdeas[index];
      toScreen(_v.copy(this.anchors[index]));
      at.x = _v.x;
      at.y = _v.y;
      // Its half's column, zigzagging out
      const { centre, side, across } = edges[idea.half];
      at.edge = centre + side * across * (IDEAS.clear + (IDEAS.zigzag[this.ideaRanks[index]] ?? 0));
      at.shown = this.ideasShown[index];
    });
    this.onIdeas(this.screenIdeas, { beside: this.apart.beside, below });
  }

  /** Off screen or gone: the planet's wind and the bricks' hum fall silent */
  quiet() {
    siteSound.setLevel("wind", 0);
    siteSound.setLevel("hum", 0);
    setCovering(this, false);
  }

  dispose() {
    this.disposed = true;
    holdQuiet(this, false);
    this.abort.abort();
    this.motion.revert();
    gsap.ticker.remove(this.tick);
    this.intro.dispose();
    this.surface.removeEventListener("pointermove", this.onPointerMove);
    this.surface.removeEventListener("pointerleave", this.onPointerLeave);
    this.surface.removeEventListener("pointerdown", this.onPointerDown);
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      this.surface.removeEventListener(type, this.onPointerUp);
    }
    this.surface.removeAttribute("data-dragging");
    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();
    this.quiet();
    this.bricks.dispose();
    this.crystals.dispose();
    this.environment.dispose();
    this.terrain?.dispose();
    this.universe.dispose();
    this.wind.dispose();
    this.post.dispose();
    this.iceCut.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}

/** Starts the hero's world in `host` (an element that fills the pinned stage) — null without WebGL 2 */
export function createBrickWorld(host, options) {
  try {
    return new BrickWorld(host, options);
  } catch (error) {
    console.warn("The hero's world could not start:", error);
    return null;
  }
}
