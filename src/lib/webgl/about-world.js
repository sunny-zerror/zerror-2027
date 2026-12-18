import {
  BackSide,
  BoxGeometry,
  CatmullRomCurve3,
  Color,
  DirectionalLight,
  DoubleSide,
  HalfFloatType,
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
  WebGLRenderTarget,
} from "three";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import { walkStops } from "@/data/aboutWalk";
import { siteSound } from "@/lib/audio/site-sound";
import { gsap } from "@/lib/gsap";
import { createCall, REST_HEADING, REST_PITCH } from "@/lib/webgl/about-world/call";
import { createLake, ICONS, VIEWPOINT } from "@/lib/webgl/about-world/lake";
import { createLand, LAKE } from "@/lib/webgl/about-world/land";
import { createMirror, reflectInMaterial } from "@/lib/webgl/about-world/mirror";
import { createRoom } from "@/lib/webgl/about-world/room";
import { VIEW as CALL_VIEW } from "@/lib/webgl/night-world";
import { createPost } from "@/lib/webgl/planet/post";
import { createTerrain } from "@/lib/webgl/planet/terrain";
import { createUniverse } from "@/lib/webgl/planet/universe";

/*
 * About's world (docs/about-copy-deck.md, "The planet walk"; the designer's scenes in
 * assets/about/planet/): the whole page in one world, one camera, held on the screen behind every
 * section (the user, 2026-12-15: "make all the sections in a single three-JS part"). The walk starts
 * square to the studio's back wall and its glowing sign, glides in to the table, turns to the arched
 * door and goes out through it, down to the lake, where the four values stand in the water together —
 * the camera held still while the scroll lights each in turn (setHover) — then it rises over the water
 * and tilts up into the universe (the Home hero's: planet/universe.js).
 *
 * Past the walk it climbs on up into the stars till nothing of the land is left in the frame (setClimb,
 * CLIMB) and holds there, still, while the team scrolls over it; then, as the call comes up, it comes
 * down out of the stars onto the call's snow (setDescent): the planet at night that every page's call
 * stands on (about-world/call.js, night-world.js's land and crystals), drawn here in the same
 * renderer — the sky turned so the stars stay put as the view changes from the walk's to the call's.
 *
 * The walk is one smooth path through every shot (createPath): the camera never stops on the way —
 * it slows into each stop, drifting while the words show, and eases out of it. It moves straight with
 * the page's scroll — the page's own smoothing (Lenis) its only easing, the climb and the descent
 * likewise — so the camera and the sections start, glide and settle together (the user, 2026-12-15:
 * the camera's easing and the page's weren't in sync).
 *
 * The page drives it with setProgress(0–1, the walk's scroll); the stops' timing is the copy's
 * (src/data/aboutWalk.js `at`), so the camera holds where the words are. At the lake it reports where
 * the icons are on screen (onIcons). With reduced motion it's a still per stop, then the stars, then
 * the call, drawn when one changes.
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

/**
 * Past the walk — the team coming up — the camera climbs on up into the stars: on the walk's last
 * heading, its lens narrowing to the call's (night-world.js VIEW), only as far as it takes for the
 * frame to be the universe alone (the user, 2026-12-15: "my overall screen view just have my
 * universe", then: "minimal movement… don't make it too much high") — its foot `clear`° over the
 * land, which reaches up to `land`° over the level as the walk's last view sees it (from there on
 * the land isn't drawn) — and held there while the team scrolls over it. So it climbs higher on a
 * portrait screen, which sees taller. The walk's night grade eases out over `grade` of the way — the
 * land gone by then — so the call's land after it has the hero's finish
 */
const CLIMB = { clear: 2, grade: [0.35, 0.9], land: 20 };

/** Between the arch and the lake: in the doorway, over the threshold, gliding down the slope (frame 3b) */
const DOOR_PATH = [
  { position: [3.74, 9.3, 1.72], target: [3.9, 22, 0.6] },
  { position: [3.82, 11.2, 1.66], target: [4, 28, -0.9] },
  { position: [3.9, 13.8, 2], target: "bulb" },
];

/**
 * The camera follows the scroll with no easing of its own (the page's is enough) — except coming down
 * onto the call when its land is only just in, the page already there: then it eases down, the time
 * it takes to close most of the way (s)
 */
const ARRIVE = { lag: 0.8 };

/** The look around: up to `yaw`° either way and `pitch`° up and down, following the mouse */
const LOOK = { yaw: 2.6, pitch: 1.4, follow: 0.04 };

/**
 * The call's land is made once the walk is `from` of the way along (or the page opens past that), its
 * dearer steps — its shaders, its textures going up — in the reader's rests (no scrolling for `rest`
 * ms), unless it's wanted now
 */
const BUILD = { from: 0.3, rest: 300 };

/** The planet's wind (the site's sound) blows once the view is this far down onto the call's snow */
const WIND = { from: 0.02 };

/**
 * The room's and the lake's sky light (the script's world colour for `--amb` 6 and 24 — the lake's
 * a quarter of it, by eye against the designer's lake frame), the grade's exposure there, and how
 * strongly glossy things reflect the surroundings (`env`: the room's leather, metal and floor more,
 * by eye against the designer's night render of the room)
 */
const PLACES = {
  room: { sky: [0.024, 0.036, 0.12], ground: [0.006, 0.006, 0.008], exposure: 1.3, env: 0.7 },
  lake: { sky: [0.024, 0.036, 0.12], ground: [0.004, 0.005, 0.008], exposure: 1.7, env: 0.35 },
};

/**
 * The hero's moon, behind the far land to the right as seen from the room (portal_fall.py's MOON_DIR,
 * turned) — the lake's: none in the room, where it cast no shadow and glared off the polished floor
 * through the back wall (the room has its own, room.js), coming up as the camera goes out of the door
 */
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

/**
 * Pixel ratio: capped, and lowered a `step` at a time (to `min`) while frames run slower than `fps` —
 * phones from `maxSmall`, only under `fpsSmall` (the manager, 2026-12-18: the far views a bit blurry
 * on phones; 1.25 since 2026-12-17, when from 1.5 at 42 fps they mostly stepped down mid-scroll, each
 * step a visible jump — at 30 they hold it, and a slow phone still steps down)
 */
const RESOLUTION = { max: 1.75, maxSmall: 1.5, min: 1, fps: 42, fpsSmall: 30, step: 0.25 };

/** The floor's and the water's mirrors, this share of the frame's size — on phones `small` of that again */
const MIRRORS = { floor: 0.35, water: 0.5, small: 0.8 };

const smooth = (a, b, x) => MathUtils.smoothstep(x, a, b);
/** Eased in and out: a climb or a descent starting and settling gently */
const eased = (x) => x * x * (3 - 2 * x);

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
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));

const _v = new Vector3();
const _v2 = new Vector3();
const _icon = new Vector3();
const _iconTop = new Vector3();

let areaLightsReady = false;

/** A shot in three's terms */
function shot({ position, target, lens }) {
  return { position: at(position), target: at(target), fov: lens ? fovOf(lens) : null };
}

class AboutWorld {
  progress = 0;
  // Past the walk: up into the stars (setClimb), then down onto the call (setDescent) — each 0–1,
  // where the scroll has it (`to`) and where the camera is (`now`)
  climb = { now: 0, to: 0 };
  descent = { now: 0, to: 0 };
  // Coming down onto the call late (its land only just in, the page already there): eased (ARRIVE)
  arriving = false;
  shown = null;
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
  // The call's land (createCall), once made; whether it's ready to draw; whether the view is on it
  call = null;
  callReady = false;
  onCall = false;
  callPointer = { x: 0, y: 0, inside: false };
  // The sky as the call's view sees it, turned onto the walk's heading (createPath: skyTurn)
  skyCamera = { quaternion: new Quaternion(), fov: CALL_VIEW.fov, aspect: 1, zoom: 1 };
  // Its wind sounding (the site's sound)
  sounding = false;

  constructor(host, { surface, logo, covered = false, onReady, onShown, onIcons }) {
    this.host = host;
    this.surface = surface ?? host;
    this.covered = covered;
    this.onReady = onReady;
    this.onShown = onShown;
    this.onIcons = onIcons;
    this.small = host.clientWidth < 768;
    this.abort = new AbortController();
    this.scrolledAt = performance.now();
    // When each part came in (ms, the page's clock) — how long the first view takes, read in development
    this.timings = { created: performance.now() };

    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    // Throws without WebGL 2 — createAboutWorld() catches it
    this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NoToneMapping;
    // Its shaders' logs only read while building: reading one waits for it to compile
    this.renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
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
    // Up in the stars, drawn in the scene's stead: its target is multisampled, and only a draw clears
    // what's shown of it (the resolve) — skipping the draw would leave the last frame's land there
    this.nothing = new Scene();
    this.post = createPost(this.renderer, { small: this.small, host, grade: true });

    this.land = createLand();
    const mirrors = this.small ? MIRRORS.small : 1;
    this.floorMirror = createMirror({ height: 0, scale: MIRRORS.floor * mirrors });
    this.waterMirror = createMirror({ height: this.land.water, scale: MIRRORS.water * mirrors });

    this.room = createRoom({ logo, small: this.small });
    this.scene.add(this.room.group);
    // The polished floor: what it mirrors smeared up in streaks, as the designer's render has it
    this.floorReflection = reflectInMaterial(this.room.floor.material, this.floorMirror, {
      strength: 1.2,
      blur: 0.007,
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
      if (waiting > 0 || this.disposed) return;
      this.compile().then(() => {
        this.timings.compiled = performance.now();
        if (!this.disposed) this.start();
      });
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
      this.timings.land = performance.now();
      loaded();
    });
    this.room.ready
      .then(() => {
        if (this.disposed) return;
        this.renderer.shadowMap.needsUpdate = true;
        this.timings.room = performance.now();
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
    this.moonLight = moon;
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
    this.scene.environmentIntensity = PLACES.room.env;
  }

  /**
   * The walk as one path: through each stop's two shots — the camera drifting from the first to the
   * second while the words show (the copy's `at`) — and the doorway's between the arch and the lake,
   * smooth curves of where it stands and where it looks (Catmull-Rom). The scroll's progress goes
   * onto each curve by a monotone cubic through the shots' own places along it (spaced by length on
   * the doorway), so it slows into every stop and eases out again, never stopping in between. Then
   * where it climbs to past the walk (CLIMB), and how the sky turns to stay put as the view changes
   * to the call's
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

    // The walk's last heading, which the climb keeps (aimTop); the sky turned from the call's heading
    // onto it, so the stars stay put as the view changes over
    this.heading = targets.getPointAt(1).sub(positions.getPointAt(1)).setY(0).normalize();
    this.skyTurn = new Quaternion().setFromUnitVectors(REST_HEADING, this.heading);
    this.top = new Quaternion();
  }

  /**
   * The climb's top for a screen of this `zoom` (CLIMB): on the walk's last heading, just high enough
   * that the frame's foot clears the land at the call's lens — and the call's view comes down from as
   * far up (its tilt from its rest view)
   */
  aimTop(zoom) {
    const half = Math.atan(Math.tan(MathUtils.degToRad(CALL_VIEW.fov) / 2) / zoom);
    const pitch = MathUtils.degToRad(CLIMB.land + CLIMB.clear) + half;
    const probe = new PerspectiveCamera();
    probe.lookAt(this.heading.clone().multiplyScalar(Math.cos(pitch)).setY(Math.sin(pitch)));
    this.top.copy(probe.quaternion);
    this.callTilt = pitch - REST_PITCH;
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
    // The call's land is made in the reader's rests (BUILD)
    this.onScroll = () => {
      this.scrolledAt = performance.now();
    };
    window.addEventListener("scroll", this.onScroll, { passive: true });

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.host);
    // Only with some of it on screen (a box touching the screen's edge counts as intersecting)
    this.intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        this.visible = entry.isIntersecting && entry.intersectionRatio > 0;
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
    this.zoom = Math.min(1, aspect * 1.25);
    this.camera.aspect = aspect;
    this.camera.zoom = this.zoom;
    this.camera.updateProjectionMatrix();
    this.aimTop(this.zoom);
    this.call?.resize(aspect, this.zoom);
    this.redraw = true;
  }

  /**
   * Every shader compiled ahead — the scene's and the sky's as they're drawn, into linear half-float
   * targets (post.js's scene, the mirrors), and the finish's passes — side by side, off the page's
   * thread where the browser can. Drawn without it, the first frame compiled them all there and
   * then, and held the page still for seconds (≈15 s measured on a cold load, Iris Xe / ANGLE D3D11)
   */
  async compile() {
    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
    this.placeCamera(this.progress, 0, 60);
    this.renderer.setRenderTarget(target);
    const scene = this.renderer.compileAsync(this.scene, this.camera);
    const sky = this.renderer.compileAsync(this.universe.scene, this.universe.camera);
    this.renderer.setRenderTarget(null);
    await Promise.all([scene, sky, this.post.compile()]).catch(() => {});
    target.dispose();
  }

  /** Everything's in: fade up — at once if the page covers it with a picture of its first frame (`covered`) */
  start() {
    this.started = true;
    this.redraw = true;
    const fade = this.still || this.covered ? 0 : 1.4;
    gsap.to(this.post.uniforms.uFade, { value: 1, duration: fade, ease: "power2.out" });
    this.onReady?.();
  }

  /**
   * The call's land (about-world/call.js): its model fetched, then a step at a time, each in a moment
   * where nothing moves (calm) — the crystals stood on it, its shaders compiled, its textures sent up,
   * a first frame drawn unseen at its rest view — so it's ready to come down onto without a stall
   */
  async buildCall() {
    if (this.callBuilding) return;
    this.callBuilding = true;
    try {
      const call = await createCall({ host: this.host, signal: this.abort.signal });
      if (!call) return;
      if (this.disposed) {
        call.dispose();
        return;
      }
      this.call = call;
      call.resize(this.camera.aspect, this.zoom);
      if (!(await this.calm())) return;
      call.standCrystals();
      if (!(await this.calm())) return;
      await call.compile(this.renderer);
      let unsent = true;
      while (unsent) {
        if (!(await this.calm())) return;
        unsent = call.upload(this.renderer);
      }
      if (!(await this.calm())) return;
      call.place({ up: 0, tilt: this.callTilt, pointer: this.callPointer, frames: 60 });
      call.update({ time: this.time, still: this.still, width: this.pixels[0], height: this.pixels[1] });
      call.warm(this.renderer);
      this.callReady = true;
      // The page already at the call: down onto it in its own time
      this.arriving = this.descent.to > 0.05;
      this.redraw = true;
    } catch (error) {
      console.warn("About's call could not load:", error);
    }
  }

  /**
   * The next moment where nothing moves — no scrolling for BUILD.rest ms — or the view's up in the
   * stars over the team (only the sky to draw: room to spare), or at once if the call is wanted now
   * (its section's coming up); false if it's been taken down meanwhile
   */
  async calm() {
    const ready = () => this.descent.to > 0 || this.skyOnly || performance.now() - this.scrolledAt >= BUILD.rest;
    do {
      await nextFrame();
      if (this.disposed) return false;
    } while (!ready());
    return true;
  }

  /** The walk's progress (0–1) — far enough along, the call's land is made (BUILD) */
  setProgress(progress) {
    this.progress = MathUtils.clamp(progress, 0, 1);
    this.redraw = true;
    if (this.progress >= BUILD.from) this.buildCall();
  }

  /** Past the walk, `progress` (0–1) of the way up into the stars (CLIMB): the team coming up the screen */
  setClimb(progress) {
    this.climb.to = MathUtils.clamp(progress, 0, 1);
    this.redraw = true;
    if (this.climb.to > 0) this.buildCall();
  }

  /**
   * `progress` (0–1) of the way down out of the stars onto the call's snow: the call coming up the
   * screen — its land made at once if it isn't yet
   */
  setDescent(progress) {
    this.descent.to = MathUtils.clamp(progress, 0, 1);
    this.redraw = true;
    if (this.descent.to > 0) this.buildCall();
  }

  /** The value the scroll's on (an ICONS key), or none: it glows */
  setHover(key) {
    this.hovered = key;
    this.redraw = true;
  }

  /** Whether it's drawn while on screen: the page holds it once something covers it */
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

  /**
   * The camera at a point of the walk (createPath), `up` (0–1) of the way on up into the stars past
   * it (CLIMB), and the look around
   */
  placeCamera(progress, up, frames) {
    const { path } = this;
    const position = path.positions.getPointAt(MathUtils.clamp(path.where(progress), 0, 1), _v);
    const target = path.targets.getPointAt(MathUtils.clamp(path.look(progress), 0, 1), _v2);
    const fov = path.fov(progress);

    // The mouse turns the view a touch, settling back when it leaves — and as the view climbs into
    // the stars, which hold still over the team
    const active = this.pointer.inside && !this.still && up === 0;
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
    // Past the walk, turned on up into the stars, the lens narrowing to the call's
    if (up > 0) camera.quaternion.slerp(this.top, up);
    camera.rotateOnWorldAxis(_v.set(0, 1, 0), this.look.yaw * (1 - up));
    camera.rotateX(this.look.pitch * (1 - up));
    camera.fov = MathUtils.lerp(fov, CALL_VIEW.fov, up);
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
    this.scene.environmentIntensity = MathUtils.lerp(room.env, lake.env, outside);
    // The room's moon, strong through the fins, as it was out at the lake — and the land out there lit by
    // it as from the lake, whatever its strength: its dust that much darker (seen through the fins and
    // the door, dark as the designer's night render has it)
    const { moon } = this.room;
    moon.intensity = MathUtils.lerp(moon.userData.inside, moon.userData.outside, outside);
    this.moonLight.intensity = MOONLIGHT.intensity * outside;
    this.terrain?.material?.color.setRGB(...DUST).multiplyScalar(moon.userData.outside / moon.intensity);
    this.outside = outside;

    // The values: the one the scroll's on glows (setHover), the others wait, dim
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

  /**
   * Whether the view reaches down below `elevation` (rad over the level): by default, the horizon —
   * the water can only show then (not up in the sky)
   */
  seesDown(elevation = 0.02) {
    const { camera } = this;
    const pitch = Math.asin(MathUtils.clamp(camera.getWorldDirection(_icon).y, -1, 1));
    const half = Math.atan(Math.tan(MathUtils.degToRad(camera.fov) / 2) / camera.zoom);
    return pitch - half < elevation;
  }

  /** The two mirrors: the floor's while the camera is in the room, the water's once the lake can be seen */
  drawMirrors() {
    const { renderer, universe } = this;
    // Each mirror without its own surface — the floor's without the sign too, as the designer's render has it
    const draw = (mirror, hidden) => {
      if (!mirror.update(this.camera)) return false;
      this.aimUniverse(mirror.camera, 1.6);
      hidden.forEach((object) => (object.visible = false));
      renderer.setRenderTarget(mirror.target);
      renderer.setClearColor(0x000000, 1);
      renderer.clear();
      renderer.render(universe.scene, universe.camera);
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(this.scene, mirror.camera);
      renderer.autoClear = true;
      hidden.forEach((object) => (object.visible = true));
      return true;
    };
    const inside = -this.camera.position.z < 10;
    const lakeInView = this.progress > walkStops[1].at[1] && this.seesDown();
    this.floorReflection.uMirror.value =
      inside && draw(this.floorMirror, [this.room.floor, ...this.room.unmirrored]) ? 1 : 0;
    this.lake.uniforms.uMirror.value = lakeInView && draw(this.waterMirror, [this.lake.water]) ? 1 : 0;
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

  /**
   * A frame of the walk, `up` (0–1) of the way on up into the stars past it — up there, once nothing
   * of the land can be in the frame (CLIMB.land), the sky alone
   */
  drawWalk(progress, up, frames) {
    this.onCall = false;
    this.placeCamera(progress, up, frames);
    const land = up === 0 || this.seesDown(MathUtils.degToRad(CLIMB.land));
    this.skyOnly = !land;
    if (land) {
      this.updatePlace(progress, frames);
      this.reportIcons(progress);
      this.lake.update(this.still ? 0 : this.time);
      this.drawMirrors();
    }
    // The walk's night grade easing out as the view climbs (CLIMB.grade)
    this.post.uniforms.uGrade.value = 1 - smooth(CLIMB.grade[0], CLIMB.grade[1], up);
    this.aimUniverse(this.camera);
    this.post.uniforms.uTime.value = this.time;
    this.post.render({
      drawSky: () => this.renderer.render(this.universe.scene, this.universe.camera),
      drawScene: () => this.renderer.render(land ? this.scene : this.nothing, this.camera),
    });
  }

  /**
   * A frame of the call, `down` (0–1) of the way down out of the stars onto its snow: its view, its
   * land and its crystals, the sky turned onto the walk's heading (skyTurn) so the stars the walk
   * climbed into are where it left them — and the hero's finish as it is, no night grade
   */
  drawCall(down, frames) {
    const { call } = this;
    // Coming in from the stars, the mouse's turn starts afresh
    if (!this.onCall) call.reset();
    this.onCall = true;
    this.skyOnly = false;
    const pointer = this.callPointer;
    pointer.x = this.pointer.ndc.x;
    pointer.y = this.pointer.ndc.y;
    pointer.inside = this.pointer.inside && !this.still;
    call.place({ up: 1 - down, tilt: this.callTilt, pointer, frames });
    call.update({ time: this.still ? 0 : this.time, still: this.still, width: this.pixels[0], height: this.pixels[1] });

    const sky = this.skyCamera;
    sky.quaternion.copy(this.skyTurn).multiply(call.camera.quaternion);
    sky.fov = call.camera.fov;
    sky.aspect = call.camera.aspect;
    sky.zoom = call.camera.zoom;
    this.aimUniverse(sky);
    this.post.uniforms.uGrade.value = 0;
    this.post.uniforms.uTime.value = this.time;
    this.post.render({
      drawSky: () => this.renderer.render(this.universe.scene, this.universe.camera),
      drawScene: () => this.renderer.render(call.scene, call.camera),
    });
  }

  /** The planet's wind (the site's sound) while the view's on the call's snow */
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
    if (1000 / average < (this.small ? RESOLUTION.fpsSmall : RESOLUTION.fps) && this.pixelRatio > RESOLUTION.min) {
      this.pixelCap = Math.max(RESOLUTION.min, this.pixelRatio - RESOLUTION.step);
      this.resize();
    }
  }

  tick(_time, deltaTime) {
    if (!this.started || !this.visible || !this.active) return;
    const seconds = Math.min(deltaTime, 100) / 1000;
    this.time += seconds;
    const frames = this.still ? 60 : seconds * 60;

    // Where the scroll has the camera — down onto the call only once its land is in (eased down if
    // that's late: ARRIVE). With reduced motion, a still for each stop, then the stars, then the call:
    // drawn when the one to show changes
    let progress;
    let climb;
    let descent;
    if (this.still) {
      progress = this.stillProgress();
      climb = this.climb.to >= 0.5 ? 1 : 0;
      descent = this.callReady && this.descent.to >= 0.5 ? 1 : 0;
      const shown = `${progress} ${climb} ${descent}`;
      if (!this.redraw && shown === this.shown) return;
      this.shown = shown;
    } else {
      this.climb.now = this.climb.to;
      if (this.callReady) {
        const gap = this.descent.to - this.descent.now;
        this.descent.now = this.arriving
          ? this.descent.now + gap * (1 - Math.exp(-seconds / ARRIVE.lag))
          : this.descent.to;
        if (Math.abs(gap) < 0.01) this.arriving = false;
      }
      progress = this.progress;
      climb = this.climb.now;
      descent = this.descent.now;
    }
    this.redraw = false;

    if (descent > 0) this.drawCall(eased(descent), frames);
    else this.drawWalk(progress, eased(climb), frames);
    this.setSound(descent > WIND.from);
    if (!this.still) this.adapt(deltaTime);
    // Its first frame drawn: the page can take its picture of it away (onShown)
    if (!this.drawnOnce) {
      this.drawnOnce = true;
      this.timings.shown = performance.now();
      this.onShown?.();
    }
  }

  dispose() {
    this.disposed = true;
    this.abort.abort();
    this.motion.revert();
    gsap.ticker.remove(this.tick);
    gsap.killTweensOf(this.post.uniforms.uFade);
    this.surface.removeEventListener("pointermove", this.onPointerMove);
    this.surface.removeEventListener("pointerleave", this.onPointerLeave);
    window.removeEventListener("scroll", this.onScroll);
    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();
    this.setSound(false);
    this.room.dispose();
    this.lake.dispose();
    this.terrain?.dispose();
    this.call?.dispose();
    this.universe.dispose();
    this.post.dispose();
    this.floorMirror.dispose();
    this.waterMirror.dispose();
    this.environment.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}

/**
 * Starts About's world in `host` (an element held on the screen behind the whole page; pointer moves
 * on `surface` turn the view) — null without WebGL 2
 */
export function createAboutWorld(host, options) {
  try {
    return new AboutWorld(host, options);
  } catch (error) {
    console.warn("About's world could not start:", error);
    return null;
  }
}
