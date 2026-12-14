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
import { SECTION_CUT } from "@/lib/ice-cut";
import { createIceCut } from "@/lib/webgl/ice-cut";
import { createLand, LAKE } from "@/lib/webgl/about-world/land";
import { createMirror, reflectInMaterial } from "@/lib/webgl/about-world/mirror";
import { createRoom } from "@/lib/webgl/about-world/room";
import { createPost } from "@/lib/webgl/planet/post";
import { createTerrain } from "@/lib/webgl/planet/terrain";
import { createUniverse } from "@/lib/webgl/planet/universe";

/*
 * About's world (docs/about-copy-deck.md, "The planet walk"; the designer's scenes in
 * assets/about/planet/): one camera walk on the planet, scrubbed by the scroll. It starts square
 * to the studio's back wall and its glowing sign, glides in to the table, turns to the arched door
 * and goes out through it, down to the lake, where the four values stand in the water together —
 * the camera held still while the scroll lights each in turn, or the pointer one (setHover) — then
 * it rises over the water and tilts up into the universe (the Home hero's: planet/universe.js), holding there while the page's team
 * scrolls over it.
 *
 * The walk is one smooth path through every shot (createPath): the camera never stops on the way —
 * it slows into each stop, drifting while the words show, and eases out of it — and it follows the
 * scroll a touch behind (FOLLOW), so an uneven scroll or frame never shows as a jolt.
 *
 * The page drives it with setProgress(0–1, the pinned walk's scroll); the stops' timing is the
 * copy's (src/data/aboutWalk.js `at`), so the camera holds where the words are. At the lake it
 * reports where the icons are on screen (onIcons). Leaving — the team coming up — it cuts away as
 * the IGLOO clone's scenes do (setCut: the ice cut, src/lib/ice-cut.js). With reduced motion it's a
 * still per stop, drawn when the stop changes.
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

/** The lake's camera (lake2.py: LK_CH 2.2 over the water, looking LK_TYO 4 m past the icon in front, LK_TH 1.5 up) */
const LAKE_VIEW = { height: 2.2, past: 4, look: 1.5, toward: 0.6, lens: 32 };

/**
 * The values' view: the lake's (lake2.py stop 4) drawn `back` m, aimed between the four so they all
 * stand in the frame together — held still while the scroll goes through them (the user, 2026-12-09)
 */
const VALUES_VIEW = { back: 0.6 };

/** A value's glow easing to the pointer: this much of the way a 60 fps frame */
const FOCUS = { follow: 0.15 };

/** The sky (render_sky.sh): closer over the water, looking up past the heart into the sky */
const SKY_VIEW = { from: [0.4, -2.5], height: 1.4, ahead: 10, up: 10, lens: 24 };

/** Between the arch and the lake: in the doorway, over the threshold, gliding down the slope (frame 3b) */
const DOOR_PATH = [
  { position: [3.74, 9.3, 1.72], target: [3.9, 22, 0.6] },
  { position: [3.82, 11.2, 1.66], target: [4, 28, -0.9] },
  { position: [3.9, 13.8, 2], target: "bulb" },
];

/**
 * The camera follows the scroll's progress this far behind (s): smooth however the scroll and the
 * frames come — the time it takes to close most of a jump
 */
const FOLLOW = { lag: 0.22 };

/**
 * Cutting into the team, the lens opens to this field of view (°) — Home's What we do's wide angle
 * (particle-volume LANDING.wide; the user, 2026-12-10: "that wide angle effect" here too)
 */
const WIDE = { fov: 75 };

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

/**
 * A smooth curve through `keys` ([x, y], x rising) that never turns back where they don't — a
 * monotone cubic (Fritsch–Carlson): its slope at each key the weighted harmonic mean of the slopes
 * either side (none where they disagree), level at both ends — so whatever moves by it speeds and
 * slows without a jolt and never stops between its keys
 */
function monotone(keys) {
  const xs = keys.map(([x]) => x);
  const ys = keys.map(([, y]) => y);
  const n = keys.length;
  const secants = xs.slice(1).map((x, i) => (ys[i + 1] - ys[i]) / Math.max(1e-9, x - xs[i]));
  const slopes = xs.map((x, i) => {
    if (i === 0 || i === n - 1) return 0;
    const [before, after] = [secants[i - 1], secants[i]];
    if (before * after <= 0) return 0;
    const [h0, h1] = [x - xs[i - 1], xs[i + 1] - x];
    const [w0, w1] = [2 * h1 + h0, h1 + 2 * h0];
    return (w0 + w1) / (w0 / before + w1 / after);
  });
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    const t = (x - xs[i]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * ys[i] +
      (t3 - 2 * t2 + t) * h * slopes[i] +
      (-2 * t3 + 3 * t2) * ys[i + 1] +
      (t3 - t2) * h * slopes[i + 1]
    );
  };
}

/** A curve's length up to each of its `count` points (a Catmull-Rom curve passes its points at even steps of its own parameter) */
function lengthsAtPoints(curve, count) {
  const steps = 48 * (count - 1);
  const lengths = curve.getLengths(steps);
  return Array.from({ length: count }, (_, i) => lengths[i * 48]);
}
const lerpFPS = (from, to, amount, frames) => from + (to - from) * (1 - Math.pow(1 - amount, frames));
const at = ([x, y, h]) => new Vector3(x, h, -y);

const _v = new Vector3();
const _v2 = new Vector3();
const _toward = new Vector3();
const _icon = new Vector3();
const _iconTop = new Vector3();

let areaLightsReady = false;

/** A shot in three's terms */
function shot({ position, target, lens }) {
  return { position: at(position), target: at(target), fov: lens ? fovOf(lens) : null };
}

class AboutWorld {
  progress = 0;
  // The progress the camera is at: easing after the scroll's (FOLLOW)
  eased = 0;
  shown = -1;
  time = 0;
  visible = false;
  pointer = { ndc: new Vector2(), inside: false };
  look = { yaw: 0, pitch: 0 };
  pixelRatio = 1;
  pixels = [1, 1];
  size = { width: 1, height: 1 };
  frameTimes = [];
  active = true;
  hovered = null;
  focus = ICONS.map(() => 0);

  constructor(host, { surface, logo, onReady, onIcons }) {
    this.host = host;
    this.surface = surface ?? host;
    this.onReady = onReady;
    this.onIcons = onIcons;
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
    this.scene = new Scene();
    // Its side of the ice cut into the team (setCut)
    this.iceCut = createIceCut(this.renderer, SECTION_CUT);
    this.post = createPost(this.renderer, { small: this.small, host, grade: true, cut: this.iceCut });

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

    // Ready once the land and the room's models are in
    let waiting = 2;
    const loaded = () => {
      waiting -= 1;
      if (waiting === 0 && !this.disposed) this.start();
    };
    // A pure black sky like the Home hero's: stars and shooting stars only, no Milky Way haze (the user, 2026-12-14)
    this.universe = createUniverse({ small: this.small, milkyWay: false });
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

  /**
   * The walk as one path: through each stop's two shots — the camera drifting from the first to the
   * second while the words show (the copy's `at`) — and the doorway's between the arch and the lake,
   * smooth curves of where it stands and where it looks (Catmull-Rom). The scroll's progress goes
   * onto each curve by a monotone cubic through the shots' own places along it (spaced by length on
   * the doorway), so it slows into every stop and eases out again, never stopping in between
   */
  createPath() {
    const { water, height } = this.land;
    const [cx, cy] = LAKE.center;
    const ground = (x, y) => Math.max(height(x, y), water);
    const middle = ICONS.reduce((sum, icon) => sum + icon.x / ICONS.length, 0);
    const bulb = ICONS.find((icon) => icon.key === "bulb");
    const valuesShot = () => {
      const x = cx + VIEWPOINT[0] + middle * 0.12;
      const y = cy + VIEWPOINT[1] - VALUES_VIEW.back;
      return {
        position: [x, y, ground(x, y) + LAKE_VIEW.height],
        target: [cx + middle * LAKE_VIEW.toward, cy + bulb.y + LAKE_VIEW.past, water + LAKE_VIEW.look],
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
      // One shot: the camera holds it from the stop's start to its end
      values: [valuesShot()],
      sky: [skyShot(0), skyShot(1.2)],
    };

    const doorway = DOOR_PATH.map((point) => {
      if (point.target !== "bulb") return point;
      const [x, y] = point.position;
      return {
        position: [x, y, Math.max(ground(x, y), 0) + point.position[2]],
        target: [cx + bulb.x, cy + bulb.y, water + 0.2],
      };
    });

    // Every shot in order, each stop's at its `at`, the doorway's to be spaced along its move; a stop
    // with one shot holds it (`hold`: until its end) — one point on the curves, so they never loop on it
    const points = [];
    walkStops.forEach((stop) => {
      if (stop.id === "values") doorway.forEach((point) => points.push({ ...shot(point), at: null }));
      const [a, b] = shots[stop.id].map(shot);
      if (b) points.push({ ...a, at: stop.at[0] }, { ...b, at: stop.at[1] });
      else points.push({ ...a, at: stop.at[0], hold: stop.at[1] });
    });
    const positions = new CatmullRomCurve3(
      points.map((point) => point.position),
      false,
      "centripetal",
    );
    const targets = new CatmullRomCurve3(
      points.map((point) => point.target),
      false,
      "centripetal",
    );
    const along = lengthsAtPoints(positions, points.length);
    const aimed = lengthsAtPoints(targets, points.length);
    // The doorway's shots, as far along the move between the arch and the lake as they are along its way
    points.forEach((point, i) => {
      if (point.at !== null) return;
      const before = points.findLastIndex((other, j) => j < i && other.at !== null);
      const after = points.findIndex((other, j) => j > i && other.at !== null);
      const share = (along[i] - along[before]) / Math.max(1e-6, along[after] - along[before]);
      point.at = points[before].at + share * (points[after].at - points[before].at);
    });
    // Their lenses likewise: the doorway's between the arch's and the lake's
    points.forEach((point, i) => {
      if (point.fov !== null) return;
      const before = points.findLastIndex((other, j) => j < i && other.fov !== null);
      const after = points.findIndex((other, j) => j > i && other.fov !== null);
      const share = (point.at - points[before].at) / Math.max(1e-6, points[after].at - points[before].at);
      point.fov = MathUtils.lerp(points[before].fov, points[after].fov, share);
    });
    const length = along[along.length - 1];
    const aim = aimed[aimed.length - 1];
    // Each point's key — twice for a held one, at its start and its end, so the camera stays put between
    const keys = (value) =>
      points.flatMap((point, i) =>
        point.hold === undefined
          ? [[point.at, value(point, i)]]
          : [
              [point.at, value(point, i)],
              [point.hold, value(point, i)],
            ],
      );
    this.path = {
      positions,
      targets,
      where: monotone(keys((point, i) => along[i] / length)),
      look: monotone(keys((point, i) => aimed[i] / aim)),
      fov: monotone(keys((point) => point.fov)),
    };
    this.values = walkStops.find((stop) => stop.id === "values");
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
    this.pixels = pixels;
    this.size = { width, height };
    this.post.setSize(...pixels);
    this.floorMirror.setSize(...pixels);
    this.waterMirror.setSize(...pixels);
    // Narrow screens see wider, so each stop still holds what it frames
    const aspect = width / height;
    this.iceCut.set(this.iceCut.progress, { aspect: width / window.innerHeight, tall: height / window.innerHeight });
    this.zoom = Math.min(1, aspect * 1.25);
    this.camera.aspect = aspect;
    this.camera.zoom = this.zoom;
    this.camera.updateProjectionMatrix();
    this.redraw = true;
  }

  /** Everything's in: fade up */
  start() {
    this.started = true;
    this.redraw = true;
    // From where the page is, not flying in from the start; the cut's passes compiled before it's needed
    this.eased = this.progress;
    this.post.compileCut().catch(() => {});
    gsap.to(this.post.uniforms.uFade, { value: 1, duration: this.still ? 0 : 1.4, ease: "power2.out" });
    this.onReady?.();
  }

  setProgress(progress) {
    this.progress = MathUtils.clamp(progress, 0, 1);
    this.redraw = true;
  }

  /**
   * The ice cut into the team, `progress` of the way (src/lib/ice-cut.js), the stage moved `lift` of
   * its height up the screen by then: above the crack only, smeared behind it — the lens opening
   * `wide` (0–1) of the way to WIDE as it goes
   */
  setCut(progress, lift = 0, wide = 0) {
    this.iceCut.set(progress, { top: -lift });
    this.wide = MathUtils.clamp(wide, 0, 1);
    this.redraw = true;
  }

  /** The value the pointer's on (an ICONS key), or none: it glows */
  setHover(key) {
    this.hovered = key;
    this.redraw = true;
  }

  /** Whether it's drawn while on screen: the page holds it once something covers it (About's call) */
  setActive(active) {
    this.active = active;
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

  /** The camera at a point of the walk (createPath), and the look around */
  placeCamera(progress, frames) {
    const { path } = this;
    const position = path.positions.getPointAt(MathUtils.clamp(path.where(progress), 0, 1), _v);
    const target = path.targets.getPointAt(MathUtils.clamp(path.look(progress), 0, 1), _v2);
    const fov = path.fov(progress);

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

    // Cutting into the team, the lens opening wide (setCut) as What we do's does on Home — the camera
    // closing in on what it looks at as it does, so that keeps its size and the world round it stretches
    const widen = this.wide ?? 0;
    const lens = MathUtils.lerp(fov, WIDE.fov, widen);
    if (widen > 0) {
      const near = Math.tan(MathUtils.degToRad(fov / 2)) / Math.tan(MathUtils.degToRad(lens / 2));
      position.addScaledVector(_toward.copy(target).sub(position), 1 - near);
    }

    const { camera } = this;
    camera.position.copy(position);
    camera.lookAt(target);
    camera.rotateOnWorldAxis(_v.set(0, 1, 0), this.look.yaw);
    camera.rotateX(this.look.pitch);
    camera.fov = lens;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  /** How far out of the room the camera is (0 inside, 1 past the door), and what that changes */
  updatePlace(progress, frames) {
    const outside = smooth(9.2, 12.5, -this.camera.position.z);
    const { room, lake } = PLACES;
    this.skyLight.color.setRGB(...room.sky.map((v, i) => MathUtils.lerp(v, lake.sky[i], outside) * Math.PI));
    this.skyLight.groundColor.setRGB(
      ...room.ground.map((v, i) => MathUtils.lerp(v, lake.ground[i], outside) * Math.PI),
    );
    this.post.uniforms.uGradeExposure.value = MathUtils.lerp(room.exposure, lake.exposure, outside);
    this.outside = outside;

    // The values: the one the pointer's on glows (setHover), the others wait, dim
    const follow = 1 - Math.pow(1 - FOCUS.follow, frames);
    ICONS.forEach((icon, i) => {
      const aim = icon.key === this.hovered ? 1 : 0;
      this.focus[i] += (aim - this.focus[i]) * follow;
    });
    this.lake.setFocus(this.focus);
  }

  /**
   * Where the values' icons are on screen (onIcons), while the lake's stop is near: each one's centre
   * and height in CSS px from the canvas's top left — the page's hover targets and names go over
   * them — and null once it's past
   */
  reportIcons(progress) {
    const [from, to] = this.values?.at ?? [2, 2];
    if (progress < from - 0.06 || progress > to + 0.06) {
      if (this.iconsShown) this.onIcons?.(null);
      this.iconsShown = false;
      return;
    }
    this.iconsShown = true;
    const { width, height } = this.size;
    const { water } = this.land;
    const icons = this.lake.icons.map((icon) => {
      const [x, y] = icon.foot;
      _icon.set(x, (water + icon.top) / 2, -y).project(this.camera);
      _iconTop.set(x, icon.top, -y).project(this.camera);
      const centre = { x: ((_icon.x + 1) / 2) * width, y: ((1 - _icon.y) / 2) * height };
      const top = ((1 - _iconTop.y) / 2) * height;
      return { key: icon.key, ...centre, size: Math.max(0, (centre.y - top) * 2), front: _icon.z < 1 };
    });
    this.onIcons?.(icons);
  }

  /** Whether any of the view reaches below the horizon — the water can only show then (not up in the sky) */
  seesDown() {
    const { camera } = this;
    const pitch = Math.asin(MathUtils.clamp(camera.getWorldDirection(_icon).y, -1, 1));
    const half = Math.atan(Math.tan(MathUtils.degToRad(camera.fov) / 2) / camera.zoom);
    return pitch - half < 0.02;
  }

  /** The two mirrors: the floor's while the camera is in the room, the water's once the lake can be seen */
  drawMirrors() {
    const { renderer, universe } = this;
    const draw = (mirror, hidden) => {
      if (!mirror.update(this.camera)) return false;
      this.aimUniverse(mirror.camera, 1.6);
      hidden.visible = false;
      renderer.setRenderTarget(mirror.target);
      renderer.setClearColor(0x000000, 1);
      renderer.clear();
      renderer.render(universe.scene, universe.camera);
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(this.scene, mirror.camera);
      renderer.autoClear = true;
      hidden.visible = true;
      return true;
    };
    const inside = -this.camera.position.z < 10;
    const lakeInView = this.progress > walkStops[1].at[1] && this.seesDown();
    this.floorReflection.uMirror.value = inside && draw(this.floorMirror, this.room.floor) ? 1 : 0;
    this.lake.uniforms.uMirror.value = lakeInView && draw(this.waterMirror, this.lake.water) ? 1 : 0;
  }

  /** The universe as `camera` sees it: the stars wheeling, now and then a shooting star */
  aimUniverse(camera, opacity = 1) {
    this.universe.update({
      camera,
      time: this.time,
      pixelRatio: this.pixelRatio,
      width: this.pixels[0],
      height: this.pixels[1],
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
    if (!this.started || !this.visible || !this.active) return;
    const seconds = Math.min(deltaTime, 100) / 1000;
    this.time += seconds;
    const frames = seconds * 60;

    // The camera easing after the scroll (FOLLOW) — with reduced motion, a still for each stop,
    // drawn when it changes. Cutting into the team, every frame (its noise moves on)
    let progress = this.progress;
    if (this.still) {
      progress = this.stillProgress();
      if (!this.redraw && progress === this.shown) return;
    } else {
      const gap = this.progress - this.eased;
      this.eased = Math.abs(gap) < 1e-5 ? this.progress : this.eased + gap * (1 - Math.exp(-seconds / FOLLOW.lag));
      progress = this.eased;
      if (this.iceCut.active) this.iceCut.jitter();
    }
    this.shown = progress;
    this.redraw = false;

    this.placeCamera(progress, this.still ? 60 : frames);
    this.updatePlace(progress, this.still ? 60 : frames);
    this.reportIcons(progress);
    this.lake.update(this.still ? 0 : this.time);

    this.drawMirrors();
    this.aimUniverse(this.camera);
    this.post.uniforms.uTime.value = this.time;
    this.post.render({
      drawSky: () => this.renderer.render(this.universe.scene, this.universe.camera),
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
    this.universe.dispose();
    this.post.dispose();
    this.iceCut.dispose();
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
