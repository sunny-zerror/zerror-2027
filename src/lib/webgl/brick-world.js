import {
  HalfFloatType,
  MathUtils,
  NoToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { siteSound } from "@/lib/audio/site-sound";
import { gsap } from "@/lib/gsap";
import { keyPoints } from "@/data/heroStory";
import { BEATS, KEY_POINTS, storyAt } from "@/lib/hero-story";
import { createBricks, FOOTPRINT, GROW, HALVES, STAGE, STORY } from "@/lib/webgl/brick-world/bricks";
import { createIntro } from "@/lib/webgl/brick-world/intro";
import { holdQuiet, liftCurtain } from "@/lib/webgl/cover";
import { whenEntered } from "@/utils/entry";
import { SECTION_CUT } from "@/lib/ice-cut";
import { createIceCut } from "@/lib/webgl/ice-cut";
import { aimSky, holdSky, releaseSky } from "@/lib/page-sky";
import { readHex } from "@/lib/webgl/night-gradient";
import { createCrystals } from "@/lib/webgl/planet/crystals";
import { createIglooLand } from "@/lib/webgl/planet/igloo-land";
import { CRYSTALS, createNightLights, GROUND } from "@/lib/webgl/planet/night";
import { BLOOM, createPost } from "@/lib/webgl/planet/post";
import { createHeight, createTerrain } from "@/lib/webgl/planet/terrain";

/*
 * The Home hero's world (docs/home-r83-storyboard.md): a brick gate on a moonlit planet in deep
 * space — the designer's Portal (portal13.py), live — built of the IGLOO clone's own ice bricks,
 * shaped and laid as real bricks are (brick-world/bricks.js), with three big solid crystals of the
 * brand's blue, cut and polished as the pages' calls' are (HERO_CRYSTALS), standing on the IGLOO clone's own planet surface — the snow the igloo
 * stood on and the mountains round it, its wind blowing streaks of snow over it, at night
 * (planet/igloo-land.js). Over it a pure black sky of twinkling stars (no Milky Way) wheels slowly,
 * shooting stars streaking past — the page's one sky (page-sky.js, the user 2026-12-15), drawn behind
 * the hero by the page's backdrop and seen as the hero's camera sees it: the canvas is clear wherever
 * the land and the gate aren't (planet/post.js `skyBehind`).
 *
 * On landing it plays the IGLOO clone's intro (brick-world/intro.js): out of the dark the gate's
 * outline draws itself inside a spreading lattice of flickering lines, the bricks come in behind a
 * front of blue light, a ring of blue triangles races out over the ground and the land comes in
 * behind it, and the camera comes down from high over the gate to the rest view, the hero's words
 * following. At rest the gate stands still: only the pointer moves it, pushing the bricks near it
 * out, their seams lit blue — the igloo's motion, numbers and easing (the IGLOO clone's Igloo.js),
 * its plexus of lines and readouts linking the pushed bricks (brick-world/plexus.js) — and the
 * mouse turns the view a little around the gate. With the site's sound on
 * (src/lib/audio/site-sound.js, the clone's own sounds) the planet has its wind and the pushed
 * bricks the igloo's hum. Scrolling plays the story (hero-story.js BEATS), a touch behind the
 * scroll so each move eases: the view pulls back to a wide angle, far off; the planet falls away
 * into the dark, the gate left standing whole among the stars; then the gate breathes out and comes
 * apart from the keystone down, every one of its bricks gliding to its place in two halves of a
 * sphere in front of it; the halves hang wide apart, each half's key points beside it under the
 * pointer, then glide together and lock into one sphere — still while the last caption reads (the
 * page's), then turning slowly — that the pointer (or a finger, sideways) can take hold of and spin.
 *
 * Leaving, it cuts into What we do as the IGLOO clone's scenes cut into each other (setCut: the ice
 * cut, src/lib/ice-cut.js) — its last frame held, cut a little further each frame.
 *
 * Pages drive it with setProgress(0–1, the pinned hero's scroll) and hear back when it's in
 * (onReady), when its words should come in (onIntro), where the halves hang apart (onApart) and
 * which half the pointer is over — of the sphere, or hanging apart (onHover). With reduced motion it's three stills —
 * the gate, the two halves, the sphere — drawn when they change, and no intro.
 */

/** The story's lens: the script's camera (35 mm on a 36 mm sensor, so 35.6° tall on its 16:10 frame) */
const LENS = 35.6;

/**
 * The rest view: the gate on the IGLOO clone's snow, seen as igloo.inc sees its igloo — from a
 * little above, looking down across the ground at its texture and its wind, the mountains behind
 * and the starry sky over them (the user, 2026-12-11: "the camera angle can be changed according to
 * my theme"; it used to stand at the script's eye height, 0.6, looking up at the gate, the snow
 * only glimpsed at a graze) — through a longer lens than the story's, so the snow's grain reads as
 * fine as igloo.inc's does from its further-off camera. Grown with the gate (bricks.js GROW: igloo
 * blocks since 2026-12-11), so it frames it as it did — as far off and as high as igloo.inc's own
 */
const VIEW = {
  position: new Vector3(0.35, 2.5, 12).multiplyScalar(GROW),
  target: new Vector3(0, 1.6, 0).multiplyScalar(GROW),
  fov: 31,
};

/**
 * The wide view, the story's first move (the user, 2026-12-14: "first make my 3D get wide angle,
 * make it far from my screen view"): the camera pulls back and a little up, the lens opening wider,
 * the gate whole and smaller on the screen — held there while the land fades away (WORLD), the gate
 * left standing alone among the stars, before it comes apart. Halved twice (the user, 2026-12-14
 * and again 2026-12-15: "don't make it too much wide… reduce by 50% more"): a quarter of the way
 * from the rest view (VIEW) to the old wide one (0.35, 3.2, 17 → 0, 1.5, 0 at 40°)
 */
const WIDE = {
  position: new Vector3(0.35, 2.675, 13.25).multiplyScalar(GROW),
  target: new Vector3(0, 1.575, 0).multiplyScalar(GROW),
  fov: 33.25,
};

/**
 * The intro's view, the camera comes down from it: a little over the rest view's spot — 2.1 units
 * up, looking down at the gate at about 15° — aimed a little lower than the rest view (the user,
 * 2026-12-09: the clone's own start, as high above the gate as across from it, looking down at 46°,
 * was too high; a short way down instead)
 */
const INTRO_VIEW = {
  position: new Vector3(0.35, 4.6, 12).multiplyScalar(GROW),
  target: new Vector3(0, 1.3, 0).multiplyScalar(GROW),
};

/**
 * The look around (00d): up to `yaw`° either way and `pitch`° up and down with the mouse — held
 * where it leaves it when the mouse rests (the user, 2026-12-10: nothing moves unless the mouse
 * does; it used to drift back to the centre 1.6 s after), back to the centre once it leaves the hero
 */
const LOOK = { yaw: 9, pitch: 3, follow: 0.028 };

/**
 * The view while the halves hang apart: in the middle of the screen (the user, 2026-12-09), looked
 * at from `rise` above, and made to fit, split wide, the key points beside them (HeroIdeas, under
 * the pointer while the halves hang apart). From md up each half's points stand in a column as wide
 * as globals.css's --spacing-idea-column, `gap` rem past a line `clear` × the sphere's radius out
 * from the half's centre (clear of it), inside the page's gutter — so the camera stands `distance`
 * away, or further back if the columns need the room. On phones there's no room beside them: the
 * points aren't shown. A half's hollow and teeth reach `inner` × the radius in past its centre,
 * towards the other (design's teeth further — measured on the screen): the edge of its hover.
 * Distances grown with the sphere (GROW).
 */
const APART = {
  distance: 8.8 * GROW,
  rise: 0.275 * GROW,
  clear: 1.7,
  gap: 0.75,
  inner: { design: 0.72, development: 0.36 },
};

/** The story follows the scroll this much of the way a frame (at 60 fps), so every move eases in and out */
const FOLLOW = 0.085;

/**
 * Dragging the whole sphere: it turns `gain` times as fast as its face would follow the pointer
 * (so a drag across it turns it a good way round) and tips up or down `tilt` radians at most; a
 * press that moves more than `slop` px is a drag rather than a tap
 */
const DRAG = { gain: 1.25, tilt: 0.5, slop: 6 };

/**
 * The locked sphere's view: `distance` units in front of it — as far as shows it as large as 7.8
 * did when it was 1.25 across (bricks.js SPHERE: 1.567 since its bricks grew, 2026-12-10) — in the
 * middle of the screen (globals.css's --spacing-sphere-top, where the sphere's halves' buttons sit;
 * the statement has its own section under the hero since 2026-12-14) — grown with it (GROW)
 */
const LOCKED = { distance: 9.78 * GROW };

/**
 * The camera over the story, beat by beat (each eased in and out, holding between): back to the
 * wide view (WIDE), held there while the land fades away; then, as the gate comes apart, one long
 * glide down level with the two halves as they form in front of it, in the middle of the screen
 * (`apart`: where APART puts it, for the paragraphs beside them); held on them while they hang
 * apart; to the sphere as their bricks wind into it, in the middle as it locks; held on it as it turns
 */
const { x: SX, y: SY, z: SZ } = STAGE.center;
const PATH = [
  { at: 0, position: VIEW.position.toArray(), target: VIEW.target.toArray(), fov: VIEW.fov },
  { at: BEATS.wide, position: WIDE.position.toArray(), target: WIDE.target.toArray(), fov: WIDE.fov },
  { at: BEATS.detach, position: WIDE.position.toArray(), target: WIDE.target.toArray(), fov: WIDE.fov },
  { at: STORY.apart, apart: true, fov: LENS },
  { at: STORY.close[0], apart: true, fov: LENS },
  { at: STORY.close[1], position: [SX, SY + APART.rise, SZ + LOCKED.distance], target: [SX, SY, SZ], fov: LENS },
  { at: 1, position: [SX, SY + APART.rise, SZ + LOCKED.distance], target: [SX, SY, SZ], fov: LENS },
].map((key) => ({
  ...key,
  position: new Vector3(...(key.position ?? [0, 0, 0])),
  target: new Vector3(...(key.target ?? [0, 0, 0])),
}));

/** While the camera's on the halves apart (PATH's `apart` keys): the page hears where they are */
const APART_HELD = [PATH.find((key) => key.apart).at, PATH.findLast((key) => key.apart).at];

/**
 * The planet: on until `fade[0]`, faded out by `fade[1]` — as the halves merge into the sphere, gone
 * before it's whole (hero-story.js BEATS.land; the user, 2026-12-16: it stays while the gate comes
 * apart — it used to go before). It fades where it lies (`sink` 0 — the user, 2026-12-15:
 * falling away down the screen it left the gate looking afloat in the air). The piers' shade on its
 * snow goes over `stands`, as the gate comes apart and its bricks leave (else, the land now still
 * there, it lay under the halves where the piers had stood)
 */
const WORLD = { fade: BEATS.land, sink: 0, stands: [BEATS.detach, (BEATS.detach + BEATS.apart) / 2] };

/**
 * The crystals' light on the bricks near them (the planet's night: planet/night.js — the moon, the
 * lights, the sand, the crystals' blue): how strongly it reaches them, in the bricks' shader's own
 * stand-in for it — a touch on the bricks beside them only (the user, 2026-12-11: no blue bricks)
 */
const CRYSTALS_ON_BRICKS = 0.02;

/** The piers' half-depth the crystal clusters were placed in front of (the first, smaller bricks') */
const CLUSTERS_PIER_DEPTH = 0.275;

/**
 * The crystals' blue lying on the snow under the arch, between the piers: one more of their lights,
 * at the gate's middle, as big as a cluster of `size` 1. Until 2026-12-11 it was there by accident
 * (the land's one unset light defaulted to just this); kept, as the hero has always shown it
 */
/**
 * The clone's mountains the hero keeps behind the gate (the user, 2026-12-11: "in the background
 * mountains are too much in count, reduce the number"): the big one behind it, the one to its right
 * and the low one on the left — without it the land ends short there and a band of empty sky shows
 * between the near ground and the far mountains (mountain4 left out; mountain5 lies out of view) —
 * and lower, `height` of their own (later that day: "not too much in high altitude"); and the planet
 * going on under them to the horizon (`horizon`, igloo-land.js: lowered, they no longer hid where the
 * land runs out — the user saw a mountain end in mid-air as the mouse turned the view); and only
 * `fog` of the clone's haze on them (lowered, they sank into it and looked plain — the user wanted their
 * texture back); and `hills`: rings of bigger copies of the land's own ground right round the back to
 * the horizon (the user, 2026-12-11: the flat plain out there "still have that mud type thing… make some
 * mountain type hills there") — `radius`, `scale` and `y` per ring, across `arc` radians either side
 * of straight behind the gate (none near the camera, which they would hide; the farthest reaching wider)
 */
const HERO_MOUNTAINS = {
  keep: ["mountain1", "mountain2", "mountain3"],
  height: 0.5,
  horizon: { color: [0.03, 0.034, 0.045], y: -2.5 },
  fog: 0.35,
  ground: [
    { position: [-8, -0.8, -20], turn: 0.6, scale: 1.5 },
    { position: [-22, -0.8, -28], turn: 1.9, scale: 1.6 },
    { position: [-6, -0.9, -36], turn: 3.1, scale: 1.6 },
    { position: [-30, -0.7, -10], turn: 4.2, scale: 1.5 },
    { position: [10, -0.7, -30], turn: 5.3, scale: 1.6 },
  ],
  peaks: [
    { piece: "mountain3", turn: 0.5, scale: 1.5 },
    { piece: "mountain3", turn: -0.75, scale: 1.6 },
  ],
};

/**
 * The wind's streaks of snow over the land (the user, 2026-12-11: "increase the density of fog type
 * movement in all the places… it will also move in back side as well"): `strength` times the
 * clone's, and `spread` of the way from its hollows-only mask to every slope and the far ground
 */
const LAND_WIND = { strength: 2.2, spread: 0.7 };

const UNDER_ARCH = { position: new Vector3(0, 0, 0), size: 1 };

/**
 * The crystals (the user, 2026-12-14: "reduce my number of crystals… maximum 2 or 3, make it larger…
 * shiny as done in my CTA… crystal glassy reflective"): clusters of a few crystals each — where
 * (x, z), how big, how many (`front`: placed from the piers' faces). Since 2026-12-16 only two (the
 * user: "just place only 2 crystals… far from my gate… when I hover on the gate bricks are
 * overlapping it… increase their size with 20% more"): the two that stood at the piers' feet, 1.2×
 * their size, out on the land well clear of the gate either side. Solid and polished as the night
 * world's (crystals.js `solid`), the shine sweeping up through them now and then; each pools its
 * blue on the snow, the first LIT_CRYSTALS on the bricks too
 */
const HERO_CRYSTALS = [
  // The smaller on the left, the bigger on the right — forward of the gate, below the heading, and out
  // past where the halves hang apart (the land stays while they do: the user, 2026-12-16)
  { x: -3.3, z: 3.4, size: 1.6 * 1.2, count: 3 },
  { x: 3.4, z: 2.8, size: 2.1 * 1.2, count: 3 },
];

/** How far below the snow they start as they rise in after the intro — more than the tallest is high */
const CRYSTAL_RISE = 1.6;

/** How many of them cast light (the first): the bricks' shader has room for three, and each point light is another pass */
const LIT_CRYSTALS = 3;

/**
 * Their finish: the night world's (crystals.js SOLID), made more of — seen further off than the
 * calls' are, its big facets would read flat. More between facet and facet (`facets`), more of the
 * night mirrored (`mirror`), the lighter blue on more of their edges and rims, broader glints
 * (`sharp` lower), and the shine sweeping up through them oftener, wider and brighter
 */
const HERO_CRYSTAL_LOOK = {
  facets: 0.7,
  mirror: 9,
  pale: 0.4,
  bevel: 0.85,
  rim: 0.8,
  glint: [30, 14],
  sharp: 140,
  shine: { every: [3, 5], sweep: 1.1, width: 0.09, strength: 5 },
};

/** Their blue on the snow: bigger crystals, but no bigger a pool of light than the smaller ones' (× their size) */
const HERO_CRYSTAL_GLOW = 0.65;

/**
 * Frames drawn before the intro starts: the first compiles every shader — a long frame the intro's
 * timeline would run on through unseen (GSAP's lag smoothing is off, for Lenis), eating its start
 */
const WARMUP = 2;

/** Pixel ratio: capped, and lowered (to `min`) while frames run slower than `fps` — phones from `maxSmall`
 * (1.25 since 2026-12-17: from 1.5 they mostly stepped down mid-scroll, each step a visible jump)
 */
const RESOLUTION = { max: 1.75, maxSmall: 1.25, min: 1, fps: 42, step: 0.25 };

/** Reduced motion: the story as three stills — the gate, the two halves, the sphere */
const STILLS = [
  { below: 0.36, progress: 0 },
  { below: 0.6, progress: 0.46 },
  { below: Infinity, progress: 1 },
];

const smooth = (a, b, x) => MathUtils.smoothstep(x, a, b);
const lerpFPS = (from, to, amount, frames) => from + (to - from) * (1 - Math.pow(1 - amount, frames));

const _v = new Vector3();
const _v2 = new Vector3();
const _right = new Vector3();
const _centre = new Vector3();

/** Each half's key points (heroStory), in order: the half, and its place down the half's column — a brick of the half for each */
const POINTS = Object.entries(keyPoints).flatMap(([half, { points }]) => points.map((_, step) => ({ half, step })));

/** The halves, and the side of the middle each hangs on */
const HALF_SIDES = [
  ["design", -1],
  ["development", 1],
];

class BrickWorld {
  progress = 0;
  shown = 0;
  time = 0;
  visible = false;
  focusHalf = null;
  hoverHalf = null;
  hoverSince = 0;
  hoverApart = false;
  pointer = { ndc: new Vector2(), inside: false, touchUntil: 0 };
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
  // How far apart the halves hang (narrow screens bring them in), and the view that fits the paragraphs beside them (APART)
  spread = 1;
  apart = { beside: false, distance: APART.distance };
  pixelRatio = 1;
  buffer = new Vector2(1, 1);
  frameTimes = [];

  constructor(host, { surface, onReady, onIntro, onHover, onApart }) {
    this.host = host;
    this.surface = surface ?? host;
    this.onReady = onReady;
    this.onHover = onHover;
    this.onApart = onApart;
    this.small = host.clientWidth < 768;
    this.abort = new AbortController();

    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    // Throws without WebGL 2 — createBrickWorld() catches it
    // See-through: the page's sky is behind it (post.js skyBehind), the night behind the sphere too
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
    this.iceCut = createIceCut(this.renderer, SECTION_CUT);
    this.post = createPost(this.renderer, { small: this.small, host, skyBehind: true, cut: this.iceCut });

    this.bricks = createBricks({
      anisotropy: Math.min(8, this.renderer.capabilities.getMaxAnisotropy()),
      points: POINTS,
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

    // The crystals' blue: they're made once the land they stand on is in
    this.brand = readHex(host, "--color-brand") ?? CRYSTALS.fallback;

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
    // The IGLOO clone's planet surface (a lighter model on phones), the crystals on it — or, should
    // it not load, the planet's own dunes built here. Its shaders read the intro's textures as they
    // compile, on the first frame — after the intro has loaded them
    createIglooLand({
      small: this.small,
      intro: this.intro.textures,
      footprint: FOOTPRINT,
      mountains: HERO_MOUNTAINS.keep,
      mountainHeight: HERO_MOUNTAINS.height,
      mountainFade: false,
      horizon: HERO_MOUNTAINS.horizon,
      mountainFog: HERO_MOUNTAINS.fog,
      moreGround: [...HERO_MOUNTAINS.ground, ...HERO_MOUNTAINS.peaks],
      windAmount: LAND_WIND,
      signal: this.abort.signal,
    })
      .then((land) => {
        if (!land || this.disposed) return land?.dispose();
        this.land = land;
        this.scene.add(land.group);
        // The gate in igloo.inc's grade too
        this.bricks.setFinish(land.uniforms.tLUT.value, land.uniforms.uLUTSize.value);
        this.addCrystals((x, y) => land.heightAt(x, -y));
        land.setCrystals(
          [
            ...this.crystals.clusters.map((cluster) => ({
              position: cluster.light.position,
              size: cluster.size * HERO_CRYSTAL_GLOW,
            })),
            UNDER_ARCH,
          ],
          CRYSTALS.light,
        );
        // …dark till the crystals are in (updateWorld)
        land.uniforms.uCrystalColor.value.set(0, 0, 0);
        loaded();
      })
      .catch((error) => {
        console.warn("The hero's land could not load, so the planet's own is built:", error);
        const height = createHeight(5, { dunes: true });
        return createTerrain({
          height,
          color: GROUND,
          dunes: true,
          intro: this.intro.textures,
          small: this.small,
          signal: this.abort.signal,
        }).then((terrain) => {
          if (!terrain || this.disposed) return terrain?.dispose();
          this.terrain = terrain;
          this.scene.add(...terrain.meshes);
          this.addCrystals(height);
          loaded();
        });
      });

    this.raycaster = new Raycaster();
    this.gatePlane = new Plane(new Vector3(0, 0, 1), 0);
    this.listen();
    this.resize();
    // The page's sky stays dark till the intro brings its stars up (the clone's sky, from its flat
    // colour) — all of them at once if it's skipped, or the page is already further down while the
    // hero's still loading (it'll be skipped)
    holdSky(this, () => (!this.started && this.progress > 0.01 ? 1 : this.intro.state.sky));
    // Looking at it from the console while building: window.__brickWorld
    if (process.env.NODE_ENV === "development") window.__brickWorld = this;
  }

  createLights() {
    this.lights = createNightLights(this.scene, { shadow: { size: this.small ? 1024 : 2048 } });
  }

  /**
   * The crystals (HERO_CRYSTALS), standing on `ground` (the land's height at the script's x, y) —
   * and their blue on the bricks
   */
  addCrystals(ground) {
    this.crystals = createCrystals({
      ground,
      // All grown with the gate (GROW: where they stand, how big), the piers' as far in front of
      // their faces as the script's stood
      clusters: HERO_CRYSTALS.map(({ front, ...cluster }) => ({
        ...cluster,
        x: cluster.x * GROW,
        z: (front ? cluster.z - CLUSTERS_PIER_DEPTH : cluster.z) * GROW + (front ? FOOTPRINT.depth : 0),
        size: cluster.size * GROW,
      })),
      light: { color: CRYSTALS.light },
      solid: { color: this.brand, look: HERO_CRYSTAL_LOOK },
    });
    // Not drawn till the intro brings them in (updateWorld), not even for a frame before it starts
    this.crystals.mesh.material.visible = false;
    this.crystals.lights.forEach((light) => (light.intensity = 0));
    this.scene.add(this.crystals.mesh, ...this.crystals.lights.slice(0, LIT_CRYSTALS));
    this.crystals.clusters.slice(0, LIT_CRYSTALS).forEach((cluster, index) => {
      const { position } = cluster.light;
      this.bricks.uniforms.uCrystals.value[index].set(
        position.x,
        position.y,
        position.z,
        CRYSTALS_ON_BRICKS * cluster.size,
      );
    });
    // Their blue on the bricks: none till they're in (updateWorld)
    this.bricks.uniforms.uCrystalColor.value.set(0, 0, 0);
  }

  listen() {
    const { surface } = this;
    this.onPointerMove = (event) => {
      if (this.drag?.id === event.pointerId) this.dragTo(event);
      if (event.pointerType === "touch") return;
      this.setPointer(event);
      this.pointer.inside = true;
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
   * The view while the halves hang apart (APART): whether the paragraphs stand beside them (from md
   * up) — and how far away the camera stands for them
   */
  fitApart(width, height) {
    const style = getComputedStyle(document.documentElement);
    // The site's rem is fluid from md up (fonts.css): read it, never assume 16px
    const rem = parseFloat(style.fontSize) || 16;
    if (width < 48 * rem) return { beside: false, distance: APART.distance };
    const gutter = (parseFloat(style.getPropertyValue("--spacing-gutter")) || 0) * rem;
    const column = parseFloat(style.getPropertyValue("--spacing-idea-column")) || 20;
    // From `distance` away, a world unit at the halves is height / 2 / (distance × tan) px
    const tan = Math.tan(MathUtils.degToRad(LENS / 2)) / this.camera.zoom;
    const radius = this.bricks.sphereRadius;
    // The columns' start, this far from the middle, must leave room for a column inside the gutter:
    // no nearer than `near`
    const reach = (HALVES.gap + HALVES.wide) * this.spread + radius * APART.clear;
    const room = Math.max(1, width / 2 - gutter - (column + APART.gap) * rem);
    const near = (reach * height) / 2 / (tan * room);
    return { beside: true, distance: Math.max(near, APART.distance) };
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
    const compiled = Promise.all([this.renderer.compileAsync(this.scene, this.camera), this.post.compileCut()]);
    this.renderer.setRenderTarget(null);
    // …and for the visitor: the first page waits behind the loading screen till they enter
    Promise.all([compiled, liftCurtain(), whenEntered()])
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
   * of its height up the screen by then (scrolled up with the page). Once it's begun the world holds its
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

  /** A key of the camera's path — the halves apart, in the middle, at the distance for the paragraphs beside them (APART) */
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
    // turns the view, and it stays turned while the mouse rests
    const rest = this.still ? 0 : (1 - smooth(0.01, 0.08, progress)) * touch;
    const active = this.pointer.inside && rest > 0;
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

  /**
   * The halves' hover: which half the pointer is over — once the sphere's whole and not in hand (or
   * keyboard focus), or while the halves hang split apart (for their key points)
   */
  updateHover() {
    let half = null;
    const whole = this.story >= STORY.one && !this.drag;
    const apart = this.story >= STORY.apart && this.story < STORY.close[0];
    if (whole && this.pointer.inside) {
      this.raycaster.setFromCamera(this.pointer.ndc, this.camera);
      half = this.bricks.pickHalf(this.raycaster.ray);
    } else if (apart && this.pointer.inside) {
      half = this.apartHalf();
    }
    half = half ?? (whole ? this.focusHalf : null);
    if (half !== this.hoverHalf) {
      this.hoverHalf = half;
      this.hoverSince = this.time;
      this.onHover?.(half);
    }
    this.hoverApart = apart && half !== null;
  }

  /** Which key points' bricks have popped out: the hovered half's, one by one as their lines reach them (KEY_POINTS) */
  litPoints() {
    const since = this.time - this.hoverSince;
    return POINTS.map(
      ({ half, step }) =>
        this.hoverApart && half === this.hoverHalf && since >= KEY_POINTS.step * step + KEY_POINTS.draw,
    );
  }

  /**
   * Lights, the land and the post for how much of the planet is still there — and how far the intro's got
   */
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
    // The crystals stand on the gate's ground, but come in last, once the intro's done (intro.js
    // CRYSTALS_IN): they rise out of the snow, `CRYSTAL_RISE` up, as they fade in (drawn all along,
    // unseen till then — so their shader isn't first compiled mid-intro, a hitch)
    const ground = world * intro.near * intro.crystals;
    this.crystals.uniforms.uWorld.value = ground;
    this.crystals.uniforms.uTime.value = this.time;
    // The shine sweeping up through them — none with reduced motion
    this.crystals.uniforms.uShine.value = this.still ? 0 : 1;
    this.crystals.mesh.position.y = sink - CRYSTAL_RISE * (1 - intro.crystals);
    this.crystals.mesh.visible = world > 0.001;
    // …but not drawn till they rise: at no fade they'd still show where nothing's in front of them
    // (the finish takes their brightness for cover) — before the land is in, under it. The warm-up
    // compiles their shader all the same (compileAsync prepares every material, drawn or not)
    this.crystals.mesh.material.visible = intro.crystals > 0;
    // Their light on the land dies away with it, as the halves merge (low in the crystals,
    // it's a hot spot on the ground that only they hide — and the camera rises above them)
    const glow = ground * (1 - smooth(WORLD.fade[0], WORLD.fade[1], progress));
    this.crystals.lights.forEach((light) => (light.intensity = light.userData.strength * glow));
    this.bricks.uniforms.uCrystalColor.value.set(...CRYSTALS.light).multiplyScalar(glow);
    // The IGLOO clone's surface: its time, its intro, the world falling away — the crystals' blue on
    // its snow dying away with theirs
    if (this.land) {
      this.land.update({
        time: this.time,
        world,
        sink,
        intro,
        width: this.buffer.x,
        height: this.buffer.y,
        // The piers' shade on the snow goes as their bricks leave (WORLD.stands)
        standing: 1 - smooth(WORLD.stands[0], WORLD.stands[1], progress),
      });
      this.land.uniforms.uCrystalColor.value.set(...CRYSTALS.light).multiplyScalar(glow);
    }

    const { lights } = this;
    for (const name of ["moon", "skyFill", "slopeFill", "night"])
      lights[name].intensity = lights[name].userData.strength * world;
    this.bricks.uniforms.uWorld.value = world;
    this.bricks.uniforms.uStudio.value = 1 - world;
    this.bricks.uniforms.uIntroMaterialize.value = intro.materialize;
    this.bricks.uniforms.uGrade.value = intro.grade;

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
    if (!this.started || !this.visible) return;
    // Its stage leaving the screen (it only does once the story's told), What we do coming up under
    // it: its last frame held — little in it moves by then, and the engine coming in needs the GPU —
    // unless the sphere's in hand or something asks for a frame. Back in full, it carries on. Cut
    // into What we do (setCut), the same — only the cut moves on over the frame held: each frame, its
    // noise with it (with reduced motion, as the scroll moves it). Only once the story has caught up
    // with the scroll, though — a fling to the foot of the hero would freeze it halfway
    const cutting = this.iceCut.progress > 0;
    const settled = this.still || Math.abs(this.progress - this.shown) < 1e-3;
    if ((!this.inFull || cutting) && settled && !this.drag && !this.redraw) {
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

    // The story eases after the scroll — holding still a while, the halves apart, as the paragraphs
    // beside them change (hero-story.js). With reduced motion: a still for each part of the story,
    // drawn when it changes
    let scroll = this.progress;
    if (!this.still && Math.abs(scroll - this.shown) > 1e-4) scroll = lerpFPS(this.shown, scroll, FOLLOW, frames);
    this.shown = scroll;
    let { story } = storyAt(scroll);
    if (this.still) {
      story = STILLS.find((still) => story < still.below).progress;
      if (!this.redraw && story === this.story) return;
    }
    this.story = story;
    this.redraw = false;
    const progress = story;

    this.placeCamera(progress, this.still ? 60 : frames);
    // The page's sky, seen as this camera sees it
    aimSky(this.camera);
    // Where the pointer meets the gate's plane: the bricks it pushes
    const pointer = this.gatePointer();
    this.updateWorld(progress);
    this.updateHover();
    // The sphere in hand: the turn since the last frame (taken), and the tip
    const drag = this.drag && { yaw: this.drag.yaw, pitch: this.drag.pitch };
    if (this.drag) this.drag.yaw = 0;
    const { active: pushing, anchors } = this.bricks.update({
      progress,
      time: this.time,
      frames: this.still ? 60 : frames,
      pointer,
      hoverHalf: this.hoverHalf,
      drag,
      still: this.still,
      // On narrow screens the two clusters come in, so both stay in view
      spread: this.spread,
      // Wider apart only from md up (on phones they'd leave the screen)
      split: this.apart.beside,
      intro: this.intro.state.breath,
      camera: this.camera,
      viewport: this.buffer,
      pixelRatio: this.pixelRatio,
      lit: this.litPoints(),
    });
    // While the camera's on the halves apart, where they and the key points' bricks are, for the page
    if (progress >= APART_HELD[0] && progress <= APART_HELD[1]) this.reportApart(anchors);
    this.intro.update({ time: this.time, height: this.buffer.y });
    // The planet's sound: its wind while it's there, the bricks' hum while the pointer pushes them
    siteSound.setLevel("wind", this.world);
    siteSound.setLevel("hum", pushing ? this.world : 0);

    this.post.uniforms.uTime.value = this.time;
    if (cutting && !this.still) this.iceCut.jitter();
    this.cutMoved = false;
    // The first warm-up frame, unseen under the black, goes through the cut into What we do as well:
    // its passes have run once (the driver's own first-draw work done) long before anyone scrolls there
    const rehearse = this.warmup === WARMUP && !cutting;
    if (rehearse) this.iceCut.set(0.5);
    this.post.render({ drawScene: () => this.renderer.render(this.scene, this.camera) });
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
   * To the page (css px on the stage): where each half's column begins beside it (`left`, `right`:
   * `clear` of its side of the sphere), the halves' middle (`middle`), where each key point's brick
   * is (`points`: [{ x, y }], POINTS' order) — and whether the key points stand `beside` them
   */
  reportApart(anchors) {
    if (!this.onApart) return;
    const layout = { beside: this.apart.beside, left: 0, right: 0, middle: 0 };
    for (const [name, side] of HALF_SIDES) {
      const { x, y, across } = this.halfOnScreen(name);
      layout[side < 0 ? "left" : "right"] = x + side * across * APART.clear;
      layout.middle += y / 2;
    }
    layout.points = anchors.map((anchor) => {
      const { x, y } = this.toScreen(_v.copy(anchor));
      return { x, y };
    });
    this.onApart(layout);
  }

  /** A point in the world to the stage's css px (in place) */
  toScreen(v) {
    const width = this.host.clientWidth;
    const height = this.host.clientHeight;
    return v.project(this.camera).set(((v.x + 1) / 2) * width, ((1 - v.y) / 2) * height, 0);
  }

  /** Which half hanging apart the pointer is over: within its ball on the screen, no further in than its hollow reaches */
  apartHalf() {
    const width = this.host.clientWidth;
    const height = this.host.clientHeight;
    const px = ((this.pointer.ndc.x + 1) / 2) * width;
    const py = ((1 - this.pointer.ndc.y) / 2) * height;
    for (const [name, side] of HALF_SIDES) {
      const { x, y, across } = this.halfOnScreen(name);
      const reach = -across * APART.inner[name];
      if ((px - x) ** 2 + (py - y) ** 2 <= across ** 2 && side * (px - x) >= reach) return name;
    }
    return null;
  }

  /** A half on the screen (css px on the stage): its centre (`x`, `y`) and its radius across (`across`) */
  halfOnScreen(name) {
    const radius = this.bricks.sphereRadius;
    const toScreen = (v) => this.toScreen(v);
    _right.setFromMatrixColumn(this.camera.matrixWorld, 0);
    this.bricks.halfCentre(name, _centre);
    const { x, y } = toScreen(_v.copy(_centre));
    const across = Math.abs(toScreen(_v.copy(_centre).addScaledVector(_right, radius)).x - x);
    return { x, y, across };
  }

  /** Off screen or gone: the planet's wind and the bricks' hum fall silent */
  quiet() {
    siteSound.setLevel("wind", 0);
    siteSound.setLevel("hum", 0);
  }

  dispose() {
    this.disposed = true;
    holdQuiet(this, false);
    releaseSky(this);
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
    this.crystals?.dispose();
    this.terrain?.dispose();
    this.land?.dispose();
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
