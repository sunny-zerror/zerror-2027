import {
  AmbientLight,
  DirectionalLight,
  MathUtils,
  NoToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  Quaternion,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { gsap } from "@/lib/gsap";
import { createBricks, STAGE, STORY } from "@/lib/webgl/brick-world/bricks";
import { createCrystals } from "@/lib/webgl/brick-world/crystals";
import { createPost } from "@/lib/webgl/brick-world/post";
import { createSky } from "@/lib/webgl/brick-world/sky";
import { createHeight, createTerrain } from "@/lib/webgl/brick-world/terrain";

/*
 * The Home hero's world (docs/home-r83-storyboard.md): a brick gate on a moonlit planet under the
 * Milky Way, with quartz glowing at its feet — the designer's Portal render (portal13.py), live.
 * On landing the camera comes down from the sky and settles on the gate; at rest every brick
 * breathes, the pointer lifts the bricks near it out as glowing white pieces, and the mouse turns
 * the view a little around the gate — Igloo's motion (the IGLOO clone's IglooScene / Igloo.js),
 * not its look. Scrolling plays the story: the view pulls back, the gate comes down brick by brick,
 * the bricks split — design glowing white to the left, development stone to the right — the planet
 * falls away into the dark, and the two halves gather and wrap into one sphere that turns slowly.
 *
 * Pages drive it with setProgress(0–1, the pinned hero's scroll) and hear back which half of the
 * sphere the pointer is over (onHover). With reduced motion it's three stills — the gate, the two
 * halves, the sphere — drawn when they change.
 */

/** The rest view: the script's camera (35 mm on a 36 mm sensor, so 35.6° tall on its 16:10 frame) */
const VIEW = {
  position: new Vector3(0.35, 0.6, 8.6),
  target: new Vector3(0, 1.95, 0),
  fov: 35.6,
};

/** On landing (storyboard 00a): from up in the sky, looking up into it, down onto the gate, ease-out */
const ARRIVE = { position: new Vector3(0.35, 3.6, 12.4), target: new Vector3(0, 6.4, 0), duration: 2.6 };

/** The look around (00d): up to `yaw`° either way and `pitch`° up and down, back to the centre `idle` s after the mouse stops */
const LOOK = { yaw: 9, pitch: 3, idle: 1.2, follow: 0.045 };

/**
 * The camera over the story, beat by beat (each eased in and out): pull back, follow the bricks
 * down out of the planet, frame the two halves, then the sphere
 */
const PATH = [
  { at: 0, position: [0.35, 0.6, 8.6], target: [0, 1.95, 0], fov: 35.6 },
  { at: 0.1, position: [0.3, 0.95, 10.8], target: [0, 1.7, 0], fov: 37 },
  { at: 0.25, position: [0.15, 1.0, 12.0], target: [0, 1.2, 0.8], fov: 38 },
  { at: 0.4, position: [0.05, -0.4, 11.6], target: [0, -1.1, 2.6], fov: 36 },
  { at: 0.55, position: [0, -1.2, 12.2], target: STAGE.center.toArray(), fov: 35.6 },
  { at: 0.72, position: [0, -1.3, 11.4], target: STAGE.center.toArray(), fov: 35.6 },
  { at: 1, position: [0, -1.35, STAGE.center.z + 7.8], target: STAGE.center.toArray(), fov: 35.6 },
].map((key) => ({ ...key, position: new Vector3(...key.position), target: new Vector3(...key.target) }));

/** The planet: on until `world[0]`, gone (fallen away, `sink` units down) by `world[1]` */
const WORLD = { fade: [0.2, 0.34], sink: 4 };

/** The moon behind the gate (top right, the script's MOON_DIR) and the lights of both places, in three's units */
const MOON = new Vector3(0.269, 0.218, -0.937).normalize();
const LIGHTS = {
  moon: { color: [0.78, 0.84, 1.0], intensity: 2.3 },
  skyFill: { color: [0.55, 0.65, 1.0], intensity: 0.34, from: [-5, 6, 9], to: [0, 1.4, 0] },
  slopeFill: { color: [0.6, 0.7, 1.0], intensity: 0.2, from: [-3.5, 1.2, 7.5], to: [0, -0.7, 2.6] },
  night: { color: [0.25, 0.35, 1.0], intensity: 0.07 },
  // The sphere's studio (zerror_brick.py, house_lights): cool key upper left, cool rim behind right, Electric under
  key: { color: [0.88, 0.91, 1.0], intensity: 1.9, from: [-3.5, 3.4, 3.2] },
  rim: { color: [0.7, 0.78, 1.0], intensity: 2.6, from: [2.8, 1.8, -3.2] },
  under: { color: [0.0, 0.03, 1.0], intensity: 0.55, from: [0, -3.4, 1.0] },
};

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
const _q = new Quaternion();

class BrickWorld {
  progress = 0;
  shown = 0;
  time = 0;
  visible = false;
  focusHalf = null;
  hoverHalf = null;
  pointer = { ndc: new Vector2(), inside: false, moved: -Infinity, touchUntil: 0 };
  look = { yaw: 0, pitch: 0 };
  arrival = 1;
  pixelRatio = 1;
  frameTimes = [];

  constructor(host, { surface, onReady, onHover }) {
    this.host = host;
    this.surface = surface ?? host;
    this.onReady = onReady;
    this.onHover = onHover;
    this.small = host.clientWidth < 768;
    this.abort = new AbortController();

    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    // Throws without WebGL 2 — createBrickWorld() catches it
    this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NoToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.autoClear = true;
    host.append(canvas);

    this.camera = new PerspectiveCamera(VIEW.fov, 1, 0.1, 600);
    this.restCamera = new PerspectiveCamera(VIEW.fov, 1, 0.1, 600);
    this.scene = new Scene();
    this.post = createPost(this.renderer, { small: this.small, host });

    this.height = createHeight();
    this.bricks = createBricks({ small: this.small });
    this.scene.add(this.bricks.mesh);
    this.crystals = createCrystals({ ground: this.height });
    this.scene.add(this.crystals.mesh, ...this.crystals.lights);
    this.createLights();

    // Ready once the sky and the land are in
    let waiting = 2;
    const loaded = () => {
      waiting -= 1;
      if (waiting === 0 && !this.disposed) this.start();
    };
    this.sky = createSky({ onLoad: loaded });
    createTerrain({ height: this.height, small: this.small, signal: this.abort.signal }).then((terrain) => {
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
    const light = (kind, { color, intensity }) => {
      const it = kind === "ambient" ? new AmbientLight() : new DirectionalLight();
      it.color.setRGB(...color);
      it.userData.strength = intensity;
      this.scene.add(it);
      if (it.target) this.scene.add(it.target);
      return it;
    };
    const lights = {};
    lights.moon = light("directional", LIGHTS.moon);
    lights.moon.position
      .copy(MOON)
      .multiplyScalar(14)
      .add(_v.set(0, 1.5, 0));
    lights.moon.target.position.set(0, 1.5, 0);
    lights.moon.castShadow = true;
    const shadow = lights.moon.shadow;
    shadow.mapSize.setScalar(this.small ? 1024 : 2048);
    Object.assign(shadow.camera, { left: -3.6, right: 3.6, top: 3.2, bottom: -3.2, near: 4, far: 26 });
    shadow.bias = -0.0004;
    shadow.normalBias = 0.015;
    shadow.radius = 3;

    for (const name of ["skyFill", "slopeFill"]) {
      lights[name] = light("directional", LIGHTS[name]);
      lights[name].position.set(...LIGHTS[name].from);
      lights[name].target.position.set(...LIGHTS[name].to);
    }
    lights.night = light("ambient", LIGHTS.night);
    for (const name of ["key", "rim", "under"]) {
      lights[name] = light("directional", LIGHTS[name]);
      lights[name].position.copy(STAGE.center).add(_v.set(...LIGHTS[name].from));
      lights[name].target.position.copy(STAGE.center);
    }
    this.lights = lights;
  }

  listen() {
    const { surface } = this;
    this.onPointerMove = (event) => {
      if (event.pointerType === "touch") return;
      this.setPointer(event);
      this.pointer.inside = true;
      this.pointer.moved = this.time;
    };
    this.onPointerLeave = () => {
      this.pointer.inside = false;
    };
    // Touch: no look around; a tap gives one short hover (storyboard)
    this.onPointerDown = (event) => {
      if (event.pointerType !== "touch") return;
      this.setPointer(event);
      this.pointer.touchUntil = this.time + 0.6;
    };
    surface.addEventListener("pointermove", this.onPointerMove);
    surface.addEventListener("pointerleave", this.onPointerLeave);
    surface.addEventListener("pointerdown", this.onPointerDown);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.host);
    // Only with some of it on screen (a box touching the screen's edge counts as intersecting)
    this.intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        this.visible = entry.isIntersecting && entry.intersectionRatio > 0;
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
        if (this.started) this.redraw = true;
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

  resize() {
    const width = Math.max(1, this.host.clientWidth);
    const height = Math.max(1, this.host.clientHeight);
    this.small = width < 768;
    const cap = this.small ? RESOLUTION.maxSmall : RESOLUTION.max;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, this.pixelCap ?? cap);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(width, height, false);
    this.post.setSize(Math.round(width * this.pixelRatio), Math.round(height * this.pixelRatio));
    const aspect = width / height;
    // Igloo's framing on narrow screens: wider, so the gate still fits
    const zoom = Math.min(1, aspect * 1.25);
    for (const camera of [this.camera, this.restCamera]) {
      camera.aspect = aspect;
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
    }
    this.aspect = aspect;
    this.redraw = true;
  }

  /** Everything's in: fade up and come down from the sky — unless the page opened further down */
  start() {
    this.started = true;
    const atTop = this.progress < 0.01;
    this.arrival = this.still || !atTop ? 1 : 0;
    this.redraw = true;
    gsap.to(this.post.uniforms.uFade, { value: 1, duration: this.still ? 0 : 1.2, ease: "power2.out" });
    if (this.arrival === 0) {
      gsap.to(this, { arrival: 1, duration: ARRIVE.duration, ease: "power3.out", delay: 0.1 });
    }
    this.onReady?.();
  }

  setProgress(progress) {
    this.progress = MathUtils.clamp(progress, 0, 1);
    this.redraw = true;
  }

  /** Keyboard focus on one of the sphere's halves shows it as the pointer would */
  setFocusHalf(half) {
    this.focusHalf = half;
    this.redraw = true;
  }

  /** The camera for a point of the story: the path, the arrival, the look around */
  placeCamera(progress, frames) {
    let i = 0;
    while (i < PATH.length - 2 && progress > PATH[i + 1].at) i++;
    const a = PATH[i];
    const b = PATH[i + 1];
    const t = smooth(0, 1, (progress - a.at) / (b.at - a.at));
    const position = _v.lerpVectors(a.position, b.position, t);
    const target = _v2.lerpVectors(a.target, b.target, t);
    let fov = MathUtils.lerp(a.fov, b.fov, t);

    // Arriving: from up in the sky onto the gate
    if (this.arrival < 1) {
      const e = this.arrival;
      position.lerpVectors(ARRIVE.position, position.clone(), e);
      target.lerpVectors(ARRIVE.target, target.clone(), e);
      fov += (1 - e) * 4;
    }

    // The look around, on the gate only: the mouse turns the view; it settles back when the mouse rests
    const rest = this.still ? 0 : 1 - smooth(0.01, 0.08, progress);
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

    this.restCamera.position.copy(VIEW.position);
    this.restCamera.lookAt(VIEW.target);
    this.restCamera.updateMatrixWorld();
  }

  /** The gate's hover: where the pointer meets the gate's plane, and how strongly it lifts */
  gatePointer() {
    const { pointer } = this;
    const touching = this.time < pointer.touchUntil;
    if ((!pointer.inside && !touching) || this.still) return null;
    this.raycaster.setFromCamera(pointer.ndc, this.camera);
    const hit = this.raycaster.ray.intersectPlane(this.gatePlane, _v);
    if (!hit) return null;
    return { x: hit.x, y: hit.y, strength: touching ? smooth(0, 0.2, pointer.touchUntil - this.time) : 1 };
  }

  /** The sphere's hover, once it's whole: which half the pointer is over (or keyboard focus) */
  updateHover() {
    let half = null;
    if (this.shown >= STORY.one && this.pointer.inside) {
      this.raycaster.setFromCamera(this.pointer.ndc, this.camera);
      half = this.bricks.pickHalf(this.raycaster.ray);
    }
    half = half ?? (this.shown >= STORY.one ? this.focusHalf : null);
    if (half !== this.hoverHalf) {
      this.hoverHalf = half;
      this.onHover?.(half);
    }
  }

  /** Lights, fog and the post for how much of the planet is still there */
  updateWorld(progress) {
    const world = 1 - smooth(WORLD.fade[0], WORLD.fade[1], progress);
    const sink = -WORLD.sink * smooth(WORLD.fade[0] - 0.02, WORLD.fade[1], progress) ** 1.5;
    if (this.terrain) {
      this.terrain.uniforms.uWorld.value = world;
      this.terrain.meshes.forEach((mesh) => {
        mesh.position.y = sink;
        mesh.visible = world > 0.001;
      });
      this.terrain.material.depthWrite = world > 0.99;
    }
    this.crystals.uniforms.uWorld.value = world;
    this.crystals.uniforms.uTime.value = this.time;
    this.crystals.mesh.position.y = sink;
    this.crystals.mesh.visible = world > 0.001;
    this.crystals.lights.forEach((light) => (light.intensity = light.userData.strength * world));

    const { lights } = this;
    for (const name of ["moon", "skyFill", "slopeFill", "night"])
      lights[name].intensity = lights[name].userData.strength * world;
    for (const name of ["key", "rim", "under"]) lights[name].intensity = lights[name].userData.strength * (1 - world);
    this.bricks.uniforms.uStudio.value = 1 - world;

    this.post.uniforms.uWorld.value = world;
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
    if (!this.started || !this.visible) return;
    const seconds = Math.min(deltaTime, 100) / 1000;
    this.time += seconds;
    const frames = seconds * 60;

    // With reduced motion: a still for each part of the story, drawn when it changes
    let progress = this.progress;
    if (this.still) {
      progress = STILLS.find((still) => this.progress < still.below).progress;
      if (!this.redraw && progress === this.shown) return;
    }
    this.shown = progress;
    this.redraw = false;

    this.placeCamera(progress, this.still ? 60 : frames);
    this.updateWorld(progress);
    this.updateHover();
    this.bricks.update({
      progress,
      time: this.time,
      frames: this.still ? 60 : frames,
      pointer: this.gatePointer(),
      hoverHalf: this.hoverHalf,
      still: this.still,
      // On narrow screens the two clusters come in, so both stay in view
      spread: MathUtils.clamp(this.aspect / 1.25, 0.45, 1),
    });

    const tan = (camera) => {
      const y = Math.tan(MathUtils.degToRad(camera.fov) / 2) / camera.zoom;
      return new Vector2(y * camera.aspect, y);
    };
    this.sky.update({
      quaternion: this.camera.getWorldQuaternion(_q),
      restQuaternion: this.restCamera.getWorldQuaternion(new Quaternion()),
      tan: tan(this.camera),
      restTan: tan(this.restCamera),
      pixelRatio: this.pixelRatio,
      time: this.time,
      opacity: this.world,
    });
    this.post.uniforms.uTime.value = this.time;
    this.post.render({
      drawSky: () => this.renderer.render(this.sky.scene, this.sky.camera),
      drawScene: () => this.renderer.render(this.scene, this.camera),
    });
    if (!this.still) this.adapt(deltaTime);
  }

  dispose() {
    this.disposed = true;
    this.abort.abort();
    this.motion.revert();
    gsap.ticker.remove(this.tick);
    gsap.killTweensOf([this, this.post.uniforms.uFade]);
    this.surface.removeEventListener("pointermove", this.onPointerMove);
    this.surface.removeEventListener("pointerleave", this.onPointerLeave);
    this.surface.removeEventListener("pointerdown", this.onPointerDown);
    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();
    this.bricks.dispose();
    this.crystals.dispose();
    this.terrain?.dispose();
    this.sky.dispose();
    this.post.dispose();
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
