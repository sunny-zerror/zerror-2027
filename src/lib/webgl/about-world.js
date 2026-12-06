import {
  BackSide,
  BoxGeometry,
  CatmullRomCurve3,
  Color,
  DirectionalLight,
  DoubleSide,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  NoToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import { walkStops } from "@/data/aboutWalk";
import { gsap } from "@/lib/gsap";
import { createLake, ICONS, VIEWPOINT } from "@/lib/webgl/about-world/lake";
import { createLand, LAKE } from "@/lib/webgl/about-world/land";
import { createMirror, reflectInMaterial } from "@/lib/webgl/about-world/mirror";
import { createRoom } from "@/lib/webgl/about-world/room";
import { createPost } from "@/lib/webgl/planet/post";
import { createSky } from "@/lib/webgl/planet/sky";
import { createTerrain } from "@/lib/webgl/planet/terrain";

/*
 * About's world (docs/about-copy-deck.md, "The planet walk"; the designer's scenes in
 * assets/about/planet/): one camera walk on the planet, scrubbed by the scroll. It starts square
 * to the studio's back wall and its glowing sign, glides in to the table, turns to the arched door
 * and goes out through it, down to the lake, where the four values stand in the water and come
 * into focus one by one; then it rises over the water and tilts up into the Milky Way.
 *
 * The page drives it with setProgress(0–1, the pinned walk's scroll); the stops' timing is the
 * copy's (src/data/aboutWalk.js `at`), so the camera holds where the words are. With reduced
 * motion it's a still per stop, drawn when the stop changes.
 */

/** The renders' 36 mm sensor on a 16:10 frame: a lens's vertical field of view */
const fovOf = (lens) => MathUtils.radToDeg(2 * Math.atan(11.25 / lens));

/**
 * The camera at each stop — where the words hold — as the designer's renders frame them (room_v5.py
 * r1_camera, frames 1–3; lake2.py stop 4 and the sky), in the room's frame: [x, y ahead, height].
 * Each holds from its first shot to its second, drifting a little; the lake's come from its layout.
 */
const SHOTS = {
  room: [
    { position: [-0.6, 1.6, 1.6], target: [-0.6, 12.4, 1.2], lens: 26 },
    { position: [-0.5, 2.5, 1.52], target: [-0.55, 12.4, 1.16], lens: 26 },
  ],
  table: [
    { position: [-0.8, 5.3, 1.12], target: [0.05, 9, 0.55], lens: 30 },
    { position: [-0.62, 5.72, 1.04], target: [0.12, 9, 0.56], lens: 30 },
  ],
  arch: [
    { position: [4, 3.2, 2.2], target: [3.4, 15.8, 1.4], lens: 35 },
    { position: [3.94, 4.3, 2.08], target: [3.4, 15.8, 1.34], lens: 35 },
  ],
};

/** The lake's camera (lake2.py: LK_CH 2.2 over the water, looking LK_TYO 4 m past the icon in focus, LK_TH 1.5 up) */
const LAKE_VIEW = { height: 2.2, past: 4, look: 1.5, toward: 0.6, lens: 32, step: 0.9, drift: 0.55 };

/** The sky (render_sky.sh): closer over the water, looking up past the heart into the Milky Way */
const SKY_VIEW = { from: [0.4, -2.5], height: 1.4, ahead: 10, up: 10, lens: 24 };

/** Between the arch and the lake: in the doorway, over the threshold, gliding down the slope (frame 3b) */
const DOOR_PATH = [
  { position: [3.74, 9.3, 1.72], target: [3.9, 22, 0.6] },
  { position: [3.82, 11.2, 1.66], target: [4, 28, -0.9] },
  { position: [3.9, 13.8, 2], target: "bulb" },
];

/** The look around: up to `yaw`° either way and `pitch`° up and down, following the mouse */
const LOOK = { yaw: 2.6, pitch: 1.4, follow: 0.04 };

/**
 * The room's and the lake's sky light (the script's world colour for `--amb` 6 and 24 — the lake's
 * a quarter of it, by eye against the designer's lake frame) and the grade's exposure there
 */
const PLACES = {
  room: { sky: [0.024, 0.036, 0.12], ground: [0.006, 0.006, 0.008], exposure: 1.3 },
  lake: { sky: [0.024, 0.036, 0.12], ground: [0.004, 0.005, 0.008], exposure: 1.7 },
};

/** The hero's moon, behind the far land to the right as seen from the room (portal_fall.py's MOON_DIR, turned) */
const MOON = new Vector3(0.6604, 0.2182, -0.7186).normalize();
const MOONLIGHT = { color: [0.78, 0.84, 1.0], intensity: 1.2 };

/** The land: the lake's surroundings in detail, the far land out to the ranges, and where it fades into the sky */
const GRIDS = [
  {
    x: [-60, 60],
    y: [-14, 96],
    xFocus: [-12, 22],
    yFocus: [8, 60],
    share: 0.62,
    count: { large: [340, 380], small: [200, 220] },
  },
  { x: [-220, 220], y: [92, 320], yPower: 1.5, count: { large: [200, 110], small: [120, 70] } },
];
const FOG = [45, 210];

/** The dust, as dark as the lake scripts' (the hero's land is lit for its own moon, about three times lighter) */
const DUST = [0.018, 0.019, 0.024];

/** Pixel ratio: capped, and lowered (to `min`) while frames run slower than `fps` */
const RESOLUTION = { max: 1.75, maxSmall: 1.5, min: 1, fps: 42, step: 0.25 };

const smooth = (a, b, x) => MathUtils.smoothstep(x, a, b);
const lerpFPS = (from, to, amount, frames) => from + (to - from) * (1 - Math.pow(1 - amount, frames));
const at = ([x, y, h]) => new Vector3(x, h, -y);

const _v = new Vector3();
const _v2 = new Vector3();
const _q = new Quaternion();
const _q2 = new Quaternion();

let areaLightsReady = false;

/** A shot in three's terms */
function shot({ position, target, lens }) {
  return { position: at(position), target: at(target), fov: lens ? fovOf(lens) : null };
}

class AboutWorld {
  progress = 0;
  shown = -1;
  time = 0;
  visible = false;
  pointer = { ndc: new Vector2(), inside: false };
  look = { yaw: 0, pitch: 0 };
  pixelRatio = 1;
  frameTimes = [];

  constructor(host, { surface, logo, onReady }) {
    this.host = host;
    this.surface = surface ?? host;
    this.onReady = onReady;
    this.small = host.clientWidth < 768;
    this.abort = new AbortController();

    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    // Throws without WebGL 2 — createAboutWorld() catches it
    this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NoToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    // Nothing that casts a shadow moves: the maps are drawn once, when the room is in
    this.renderer.shadowMap.autoUpdate = false;
    host.append(canvas);
    // The area lights' lookup tables, made once for the page
    if (!areaLightsReady) {
      RectAreaLightUniformsLib.init();
      areaLightsReady = true;
    }

    this.camera = new PerspectiveCamera(fovOf(32), 1, 0.05, 900);
    this.skyCamera = new PerspectiveCamera(fovOf(SKY_VIEW.lens), 1, 0.05, 900);
    this.scene = new Scene();
    this.post = createPost(this.renderer, { small: this.small, host, grade: true });

    this.land = createLand();
    this.floorMirror = createMirror({ height: 0, scale: 0.35 });
    this.waterMirror = createMirror({ height: this.land.water, scale: 0.5 });

    this.room = createRoom({ logo, small: this.small });
    this.scene.add(this.room.group);
    this.floorReflection = reflectInMaterial(this.room.floor.material, this.floorMirror, {
      strength: 0.8,
      blur: 0.004,
    });
    this.lake = createLake({ land: this.land, mirror: this.waterMirror, moon: MOON });
    this.scene.add(...this.lake.meshes);
    this.createLights();
    this.createEnvironment();
    this.createPath();

    // Ready once the sky, the land and the room's models are in
    let waiting = 3;
    const loaded = () => {
      waiting -= 1;
      if (waiting === 0 && !this.disposed) this.start();
    };
    this.sky = createSky({ onLoad: loaded, parallax: { turn: 1, zoom: 1 } });
    createTerrain({
      height: this.land.height,
      grids: GRIDS,
      fog: FOG,
      color: DUST,
      small: this.small,
      signal: this.abort.signal,
    }).then((terrain) => {
      if (!terrain || this.disposed) return terrain?.dispose();
      this.terrain = terrain;
      this.scene.add(...terrain.meshes);
      loaded();
    });
    this.room.ready
      .then(() => {
        if (this.disposed) return;
        this.renderer.shadowMap.needsUpdate = true;
        loaded();
      })
      .catch((error) => {
        // Without its models the room still stands: walls, fins, the set's pouf
        console.warn("The About room's models could not load:", error);
        loaded();
      });

    this.listen();
    this.resize();
    // Looking at it from the console while building: window.__aboutWorld
    if (process.env.NODE_ENV === "development") window.__aboutWorld = this;
  }

  createLights() {
    const moon = new DirectionalLight();
    moon.color.setRGB(...MOONLIGHT.color);
    moon.intensity = MOONLIGHT.intensity;
    moon.target.position.copy(at([...LAKE.center, this.land.water]));
    moon.position.copy(moon.target.position).addScaledVector(MOON, 60);
    this.skyLight = new HemisphereLight();
    this.scene.add(moon, moon.target, this.skyLight);
  }

  /** A dim stand-in for the room's surroundings, for what glossy and metal things reflect */
  createEnvironment() {
    const scene = new Scene();
    const parts = [];
    const add = (mesh) => {
      parts.push(mesh);
      scene.add(mesh);
      return mesh;
    };
    add(
      new Mesh(
        new BoxGeometry(40, 20, 40),
        new MeshBasicMaterial({ color: new Color(0.006, 0.008, 0.018), side: BackSide }),
      ),
    );
    const panel = (width, height, color, position) => {
      const mesh = add(
        new Mesh(
          new PlaneGeometry(width, height),
          new MeshBasicMaterial({ color: new Color(...color), side: DoubleSide }),
        ),
      );
      mesh.position.set(...position);
      mesh.lookAt(0, 1.2, -6);
    };
    panel(12, 6, [0.32, 0.36, 0.5], [-9, 3, -4]); // the fins, moonlit
    panel(2.6, 0.55, [2.4, 2.45, 2.6], [-0.5, 2.55, -9.7]); // the sign
    panel(1.9, 3.4, [0.12, 0.15, 0.26], [3.7, 1.8, -10]); // the door
    panel(10, 4, [0.18, 0.19, 0.24], [-1, 4.5, 4]); // the open front
    const pmrem = new PMREMGenerator(this.renderer);
    this.environment = pmrem.fromScene(scene, 0.04, 0.1, 100);
    pmrem.dispose();
    parts.forEach((mesh) => {
      mesh.geometry.dispose();
      mesh.material.dispose();
    });
    this.scene.environment = this.environment.texture;
    this.scene.environmentIntensity = 0.35;
  }

  /** The walk: a hold at each stop (the copy's `at`), and the moves between them */
  createPath() {
    const { water, height } = this.land;
    const [cx, cy] = LAKE.center;
    const ground = (x, y) => Math.max(height(x, y), water);
    const lakeShot = (icon, index, drift) => {
      const x = cx + VIEWPOINT[0] + icon.x * 0.12;
      const y = cy + VIEWPOINT[1] + index * LAKE_VIEW.step + drift;
      return {
        position: [x, y, ground(x, y) + LAKE_VIEW.height],
        target: [cx + icon.x * LAKE_VIEW.toward, cy + icon.y + LAKE_VIEW.past, water + LAKE_VIEW.look],
        lens: LAKE_VIEW.lens,
      };
    };
    const heart = ICONS.find((icon) => icon.key === "heart");
    const skyFrom = [cx + SKY_VIEW.from[0], cy + SKY_VIEW.from[1]];
    const skyShot = (rise) => ({
      position: [skyFrom[0], skyFrom[1] - rise * 0.6, ground(...skyFrom) + SKY_VIEW.height + rise * 0.15],
      target: [cx + heart.x * LAKE_VIEW.toward, cy + heart.y + SKY_VIEW.ahead, water + SKY_VIEW.up + rise],
      lens: SKY_VIEW.lens,
    });
    const shots = {
      ...SHOTS,
      ...Object.fromEntries(
        ICONS.map((icon, i) => [icon.key, [lakeShot(icon, i, 0), lakeShot(icon, i, LAKE_VIEW.drift)]]),
      ),
      sky: [skyShot(0), skyShot(1.2)],
    };

    // The rest view the sky is laid out on: the last stop, looking up into it
    const restSky = shot(skyShot(0.6));
    this.skyCamera.position.copy(restSky.position);
    this.skyCamera.lookAt(restSky.target);
    this.skyCamera.updateMatrixWorld();

    const bulb = ICONS.find((icon) => icon.key === "bulb");
    const doorway = DOOR_PATH.map((point) => {
      if (point.target !== "bulb") return point;
      const [x, y] = point.position;
      return {
        position: [x, y, Math.max(ground(x, y), 0) + point.position[2]],
        target: [cx + bulb.x, cy + bulb.y, water + 0.2],
      };
    });

    const legs = [];
    walkStops.forEach((stop, index) => {
      const [a, b] = shots[stop.id].map(shot);
      if (index > 0) {
        const last = legs[legs.length - 1];
        const via = stop.id === "bulb" ? doorway.map(shot) : [];
        const points = [last.b, ...via, a];
        legs.push({
          from: last.to,
          to: stop.at[0],
          a: last.b,
          b: a,
          positions: new CatmullRomCurve3(
            points.map((p) => p.position),
            false,
            "centripetal",
          ),
          targets: new CatmullRomCurve3(
            points.map((p) => p.target),
            false,
            "centripetal",
          ),
        });
      }
      legs.push({ from: stop.at[0], to: stop.at[1], a, b });
    });
    this.legs = legs;
    this.iconStops = ICONS.map((icon) => walkStops.findIndex((stop) => stop.id === icon.key));
  }

  listen() {
    const { surface } = this;
    this.onPointerMove = (event) => {
      if (event.pointerType === "touch") return;
      const box = this.renderer.domElement.getBoundingClientRect();
      this.pointer.ndc.set(
        ((event.clientX - box.left) / box.width) * 2 - 1,
        -((event.clientY - box.top) / box.height) * 2 + 1,
      );
      this.pointer.inside = true;
    };
    this.onPointerLeave = () => {
      this.pointer.inside = false;
    };
    surface.addEventListener("pointermove", this.onPointerMove);
    surface.addEventListener("pointerleave", this.onPointerLeave);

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
    const cap = this.small ? RESOLUTION.maxSmall : RESOLUTION.max;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, this.pixelCap ?? cap);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(width, height, false);
    const pixels = [Math.round(width * this.pixelRatio), Math.round(height * this.pixelRatio)];
    this.post.setSize(...pixels);
    this.floorMirror.setSize(...pixels);
    this.waterMirror.setSize(...pixels);
    // Narrow screens see wider, so each stop still holds what it frames
    const aspect = width / height;
    this.zoom = Math.min(1, aspect * 1.25);
    for (const camera of [this.camera, this.skyCamera]) {
      camera.aspect = aspect;
      camera.zoom = this.zoom;
      camera.updateProjectionMatrix();
    }
    this.redraw = true;
  }

  /** Everything's in: fade up */
  start() {
    this.started = true;
    this.redraw = true;
    gsap.to(this.post.uniforms.uFade, { value: 1, duration: this.still ? 0 : 1.4, ease: "power2.out" });
    this.onReady?.();
  }

  setProgress(progress) {
    this.progress = MathUtils.clamp(progress, 0, 1);
    this.redraw = true;
  }

  /** With reduced motion: the stop the walk is at (or last passed), held at its middle */
  stillProgress() {
    let index = 0;
    walkStops.forEach((stop, i) => {
      if (this.progress >= stop.at[0] - 0.02) index = i;
    });
    const [from, to] = walkStops[index].at;
    return (from + to) / 2;
  }

  /** The camera at a point of the walk, and the look around */
  placeCamera(progress, frames) {
    const { legs } = this;
    let leg = legs[0];
    for (const candidate of legs) if (progress >= candidate.from) leg = candidate;
    const t = smooth(0, 1, (progress - leg.from) / Math.max(1e-6, leg.to - leg.from));
    const position = leg.positions
      ? leg.positions.getPointAt(t, _v)
      : _v.lerpVectors(leg.a.position, leg.b.position, t);
    const target = leg.targets ? leg.targets.getPointAt(t, _v2) : _v2.lerpVectors(leg.a.target, leg.b.target, t);
    const fov = MathUtils.lerp(leg.a.fov, leg.b.fov, t);

    // The mouse turns the view a touch, settling back when it leaves
    const active = this.pointer.inside && !this.still;
    this.look.yaw = lerpFPS(
      this.look.yaw,
      active ? -this.pointer.ndc.x * MathUtils.degToRad(LOOK.yaw) : 0,
      LOOK.follow,
      frames,
    );
    this.look.pitch = lerpFPS(
      this.look.pitch,
      active ? this.pointer.ndc.y * MathUtils.degToRad(LOOK.pitch) : 0,
      LOOK.follow,
      frames,
    );

    const { camera } = this;
    camera.position.copy(position);
    camera.lookAt(target);
    camera.rotateOnWorldAxis(_v.set(0, 1, 0), this.look.yaw);
    camera.rotateX(this.look.pitch);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  /** How far out of the room the camera is (0 inside, 1 past the door), and what that changes */
  updatePlace(progress) {
    const outside = smooth(9.2, 12.5, -this.camera.position.z);
    const { room, lake } = PLACES;
    this.skyLight.color.setRGB(...room.sky.map((v, i) => MathUtils.lerp(v, lake.sky[i], outside) * Math.PI));
    this.skyLight.groundColor.setRGB(
      ...room.ground.map((v, i) => MathUtils.lerp(v, lake.ground[i], outside) * Math.PI),
    );
    this.post.uniforms.uGradeExposure.value = MathUtils.lerp(room.exposure, lake.exposure, outside);
    this.outside = outside;

    // The icons: each in focus while its words hold, handing over as the camera turns to the next
    const weights = this.iconStops.map((index) => {
      const stop = walkStops[index];
      if (!stop) return 0;
      const previous = walkStops[index - 1];
      const next = walkStops[index + 1];
      const rise = previous ? smooth(previous.at[1], stop.at[0], progress) : 1;
      const fall = next && next.id !== "sky" ? 1 - smooth(stop.at[1], next.at[0], progress) : 1;
      return index === this.iconStops[0] ? Math.min(1, fall) : rise * fall;
    });
    this.lake.setFocus(weights);
  }

  /** The two mirrors: the floor's while the camera is in the room, the water's once the lake can be seen */
  drawMirrors() {
    const { renderer, sky } = this;
    const draw = (mirror, hidden) => {
      if (!mirror.update(this.camera)) return false;
      this.aimSky(mirror.camera, 1.6);
      hidden.visible = false;
      renderer.setRenderTarget(mirror.target);
      renderer.setClearColor(0x000000, 1);
      renderer.clear();
      renderer.render(sky.scene, sky.camera);
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(this.scene, mirror.camera);
      renderer.autoClear = true;
      hidden.visible = true;
      return true;
    };
    const inside = -this.camera.position.z < 10;
    const lakeInView = this.progress > walkStops[1].at[1];
    this.floorReflection.uMirror.value = inside && draw(this.floorMirror, this.room.floor) ? 1 : 0;
    this.lake.uniforms.uMirror.value = lakeInView && draw(this.waterMirror, this.lake.water) ? 1 : 0;
  }

  /** Points the sky's backplate for a camera: fixed in the world, laid out on the last stop's view */
  aimSky(camera, opacity = 1) {
    const tan = (c) => {
      const y = Math.tan(MathUtils.degToRad(c.fov) / 2) / c.zoom;
      return new Vector2(y * c.aspect, y);
    };
    this.sky.update({
      quaternion: camera.getWorldQuaternion(_q),
      restQuaternion: this.skyCamera.getWorldQuaternion(_q2),
      tan: tan(this.camera),
      restTan: tan(this.skyCamera),
      pixelRatio: this.pixelRatio,
      time: this.time,
      opacity,
    });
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

    // With reduced motion: a still for each stop, drawn when it changes
    let progress = this.progress;
    if (this.still) {
      progress = this.stillProgress();
      if (!this.redraw && progress === this.shown) return;
    }
    this.shown = progress;
    this.redraw = false;

    this.placeCamera(progress, this.still ? 60 : frames);
    this.updatePlace(progress);
    this.lake.update(this.still ? 0 : this.time);

    this.drawMirrors();
    this.aimSky(this.camera);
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
    gsap.killTweensOf(this.post.uniforms.uFade);
    this.surface.removeEventListener("pointermove", this.onPointerMove);
    this.surface.removeEventListener("pointerleave", this.onPointerLeave);
    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();
    this.room.dispose();
    this.lake.dispose();
    this.terrain?.dispose();
    this.sky.dispose();
    this.post.dispose();
    this.floorMirror.dispose();
    this.waterMirror.dispose();
    this.environment.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}

/** Starts About's world in `host` (an element that fills the pinned walk) — null without WebGL 2 */
export function createAboutWorld(host, options) {
  try {
    return new AboutWorld(host, options);
  } catch (error) {
    console.warn("About's world could not start:", error);
    return null;
  }
}
