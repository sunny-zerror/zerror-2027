import {
  BlendFunction,
  BloomEffect,
  EffectComposer,
  EffectPass,
  RenderPass,
  ShaderPass,
  SMAAEffect,
  SMAAPreset,
} from "postprocessing";
import {
  AddEquation,
  BufferAttribute,
  BufferGeometry,
  Color,
  CustomBlending,
  DataTexture,
  FloatType,
  HalfFloatType,
  MathUtils,
  Matrix4,
  Mesh,
  NearestFilter,
  PerspectiveCamera,
  Points,
  Quaternion,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  SrcAlphaFactor,
  SrcColorFactor,
  SRGBColorSpace,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { siteSound } from "@/lib/audio/site-sound";
import { CustomEase, gsap } from "@/lib/gsap";
import { ICE_CUT, SECTION_CUT } from "@/lib/ice-cut";
import { loadBrickPlatform } from "@/lib/webgl/brick-platform";
import { backdropCovered, setBackdropDrawing, warmUp } from "@/lib/webgl/cover";
import { loadIglooFloor, preloadIglooFloor } from "@/lib/webgl/igloo-floor";
import { loadIglooRoom, preloadIglooRoom } from "@/lib/webgl/igloo-room";
import { Fluid } from "@/lib/webgl/fluid";
import { createIceCut, glslIceCut } from "@/lib/webgl/ice-cut";
import { glslBitangentNoise, glslFit, glslLinearStep, glslRotateY, glslTiming } from "@/lib/webgl/glsl";
import { skyVersion } from "@/lib/page-sky";
import { DRIFT_SPEED, glslNightGradient, readHex, toOklab } from "@/lib/webgl/night-gradient";
import { createFullscreenTriangle, createPassMaterial, Pass, passVertexShader } from "@/lib/webgl/pass";
import { createUniverse } from "@/lib/webgl/planet/universe";
import { shapes } from "@/lib/webgl/shapes";
import { skyView } from "@/lib/webgl/sky-view";
import { bakeVoxelVolume, createVoxelVolume, TONES, warmBaker } from "@/lib/webgl/voxels";
import { whenEntered } from "@/utils/entry";

/*
 * The Igloo footer's volumetric particles (LinkVolumes in the IGLOO clone), line for line, with
 * three differences: the shape is a voxel gear, baked to the same kind of 3D distance field
 * (voxels.js); it doesn't spin — face on, or turned as far as the page asks, leaning a little to
 * face the mouse (TILT) — where the footer's kept turning around Y; and nothing fences the
 * particles in — the footer kept them in a cylinder — so a push can send them anywhere on screen.
 * The camera holds still, and the room around it is a night-blue gradient that drifts on its own
 * instead of the igloo's light room. A page can ask for the footer's own ways back (Home's What we
 * do): its turn (view.spin), its change of link (view.switch "igloo") — ENTRY — its particles'
 * sound (view.sound, ROOM_SOUND) and, landed on its floor, the rest of its links room with the
 * particles kept inside its forcefield (LAND.room).
 *
 * 150k particles live in float textures and move on the GPU every frame: drawn back to where they
 * started and onto the surface of the shape, stirred by curl noise and by a fluid simulation the
 * pointer drives (fluid.js). They're drawn as lit beads in linear colour, then given the footer's
 * bloom and SMAA (pmndrs postprocessing) and encoded to sRGB.
 *
 * A page backdrop's shape can also split (updateSplit): the page names elements to split into
 * (view.targets — Other services' cards) and how far it's gone (view.split), and each particle
 * flies to one of them, settling onto that one's shape, deeper in the scene so it looks the size
 * of the element — then stays with it as the page scrolls.
 *
 * Or land (updateLanding): the page names an element (view.landTarget — the eCommerce page's
 * foundation) and how far the shape has come towards it (view.land). It shrinks to its landing size
 * and waits in the middle of the screen while a platform — the Igloo's ice bricks
 * (brick-platform.js), or its footer's floor (igloo-floor.js) — comes up with the element, then
 * rides it away; the platform is drawn in the same scene, so the particles stand on it and its
 * glow blooms with them.
 *
 * As Home's backdrop (view.backdrop "stars", the user 2026-12-15) its background is the page's one
 * sky instead of the night gradient — the hero's stars (planet/universe.js), seen as page-sky.js says
 * — drawn every frame it's on screen, behind every section, whether the particles are out or not.
 */
const IGLOO = {
  particles: 150000,
  /** Particles start anywhere in a cube this wide, and are drawn back to those spots */
  cubeSize: 0.65,
  /** The volume spans cubeSize / volumeScale — the footer's penguin, its first link, used 1.2 — and the shape fills 0.875 of it */
  volumeScale: 1.2,
  volumeFill: 0.875,
  /** Pixels across a bead 1 unit from the camera, on a 1300px-tall view */
  pointSize: 10,
  /** The footer's light — still the landing platform's (brick-platform.js); the particles are lit by LIGHT */
  light: [-0.75, 1, -0.1],
  /** The links room's field of view */
  fov: 30,
  bloom: { levels: 6, luminanceThreshold: 0, luminanceSmoothing: 0.025, intensity: 1, radius: 0.85 },
};

/**
 * Sharper than the footer: on a canvas `minWidth` wide or more (the hero from md up), `particles`
 * — twice the footer's 150k, each bead smaller (uSize), so the shape is as bright but finer
 * grained — and every shape baked at `volume`³, where the footer's 64³ rounded its corners off.
 * Phones and small canvases keep the footer's count.
 */
const DETAIL = { particles: 300000, minWidth: 768, volume: 128 };

/**
 * How much of that a device gets (the user, 2026-12-12: the expertise heroes must run without lag on
 * low-end devices too) — the first as it was; then fewer particles (their beads larger, so the shape
 * is as bright: uSize), a coarser volume, fewer pixels to a CSS px and a lighter SMAA: for a device
 * with few cores or little memory, or one saving data; and for one with fewer still, or no GPU of
 * its own. `particles` on a canvas DETAIL.minWidth wide or more, `phone` under it.
 */
const TIERS = [
  { particles: DETAIL.particles, phone: 90000, volume: DETAIL.volume, pixelRatio: 2, smaa: SMAAPreset.HIGH },
  { particles: 150000, phone: 70000, volume: 96, pixelRatio: 1.5, smaa: SMAAPreset.MEDIUM },
  { particles: 80000, phone: 50000, volume: 64, pixelRatio: 1, smaa: SMAAPreset.LOW },
];

/**
 * Phones (a canvas under DETAIL.minWidth) — the user, 2026-12-17: Home's What we do and the
 * expertise heroes lagged there. Their particle counts above are well under the footer's 150k (each
 * bead larger, uSize, so the shape is as bright), and no more than `pixelRatio` pixels to a CSS px
 * whatever the tier: a 3× screen drew 4× the pixels, bloom and SMAA on each
 */
const PHONE = { pixelRatio: 1.5 };

/**
 * The first shape's volume while its full one bakes off the page's thread (refineVolume): `draft`³,
 * baked on the spot in a few ms where the full one would hold the page — as it's coming in — for
 * a tenth of a second, and several times that on a slow device. Its particles are still unseen.
 */
const DRAFT_VOLUME = 48;

/**
 * Keeping pace on whatever GPU it meets: once the entrance is over (`after` s drawn) the frames are
 * timed, `window` at a time (one over `stall` ms is the page busy, not the pace: the count starts
 * over). Slower than `slow` ms a frame on average, it draws fewer pixels — the next of `steps`, a
 * share of the tier's pixel ratio, never under `floor` — and times them again: no faster for it
 * (not `gain` of the time it took), the screen is what's slow (a capped or throttled one) — it
 * goes back a step and leaves it there. What it found holds for the visit's later pages (pace).
 */
const ADAPT = { after: 4, window: 90, stall: 100, slow: 24, steps: [1, 0.8, 0.65, 0.5], floor: 0.6, gain: 0.9 };
const pace = { step: 0, settled: false };

/** The device's TIERS entry, from what it says of itself and its GPU (`gl`) — a tier lower once it has had to halve its pixels */
function deviceTier(gl) {
  const cores = navigator.hardwareConcurrency || 8;
  const memory = navigator.deviceMemory || 8;
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const gpu = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  let tier = 0;
  if (cores <= 4 || memory <= 4 || navigator.connection?.saveData) tier = 1;
  if (cores <= 2 || memory <= 2 || /swiftshader|llvmpipe|software|basic render/i.test(gpu)) tier = 2;
  if (pace.step >= 2) tier += 1;
  return TIERS[Math.min(tier, TIERS.length - 1)];
}

/** This hero's framing: the share of the host's box the shape fills — its height, or its width on tall screens */
const FRAME = { heightShare: 0.66, widthShare: 0.92 };

/** The drawing's larger side, in model units: it fills volumeFill of the volume, which spans cubeSize / volumeScale */
const SHAPE_SIZE = (IGLOO.cubeSize / IGLOO.volumeScale) * IGLOO.volumeFill;

/**
 * A landing (view.land, view.landTarget — ParticleStage's data-shape="land"): as `land` goes to 1
 * the shape shrinks till its larger side is `width` of the target's width (`phoneWidth` on a canvas
 * under DETAIL.minWidth), and no more than `height` of its height. Landed, its centre sits `at` of
 * the way down the target, the platform (brick-platform.js) under its foot. The lens lengthens to
 * a `fov`° field of view on the way — the floor reaches out towards the camera, and from the
 * footer's close-up 30° it would rear up; from farther back it lies flat — and the shape, platform
 * and all, leans `tilt` radians to show its top, as if seen from a little above. Its lean up and
 * down towards the mouse (TILT.x) keeps only `steady` of itself: any more and the floor would show
 * its underside. The platform stands `float` (in the shape's size) below the foot — 0: the shape
 * stands on it — and is `podium` times its usual size; it's the Igloo's bricks, or with `platform`
 * "floor" its footer's floor — and with `room` the rest of the footer's links room on that floor
 * (igloo-room.js: its forcefield round the shape, its ring of light over it), the particles kept
 * inside the forcefield as the footer kept them, and the floor where the footer had it: under the
 * shape's middle (WALLS.floor) rather than its foot, every shape centred. With `ride` the shape doesn't wait in the middle
 * for its platform: landed all along, it comes and goes with the target the whole way. With `wide`
 * (a field of view, °), the lens opens on to it as view.wide goes from 0 to 1 — the camera closing in
 * as it does, so the shape keeps its size and the room round it stretches out as through a wide
 * angle — or, with `recede`, the camera holding back and then pulling back `recede` × its distance
 * more, so the whole scene goes far off as the lens opens (Home's What we do, as it cuts away to
 * Clients: the user, 2026-12-11, "make the scene far from the screen"). With `pull`, as view.pull
 * goes from 0 to 1 the camera moves as the clone's does when its links room hands over to the next
 * scene (PULL): backing off to twice its distance and tilting down, its lens and height held — the
 * room shrinking away and sliding up the screen (every expertise hero as it cuts away to its reel:
 * the user, 2026-12-14, "my platform gets wide angle view or scale down") — tilting `pullTilt` times
 * the clone's (0: backing straight off, the room shrinking where it is). A page can
 * change any of these for its own landing (view.landing — Home's What we do floats its shape in the
 * Igloo's links room, through the clone's own lens, and rides its section across the page's fixed
 * backdrop), and change them again for phones (view.landing.phone, on a canvas under DETAIL.minWidth).
 */
const LAND = {
  width: 0.3,
  phoneWidth: 0.55,
  height: 0.6,
  at: 0.48,
  fov: 16,
  tilt: -0.06,
  steady: 0.2,
  float: 0,
  podium: 1,
  platform: "bricks",
  room: false,
  ride: false,
  wide: null,
  pull: false,
  pullTilt: 1,
};

/**
 * LAND.pull: the clone's camera as its links room hands over to the next scene — EntryScene.js's
 * timeline from 7.2 s to its end, spread over the cut here. Its height `eye` held, it backs off the
 * room's axis from `back.from` to `back.to` (entry_ease_2) while the height it aims at sinks from
 * `aim.from` to `aim.to` (power2.in); world units, the shape's middle at 9.785 down. Here the camera
 * backs off by the same factor from wherever the framing has it, and tilts down by the same angle
 */
const PULL = {
  eye: -9.83,
  back: { from: 1.5, to: 3, ease: "M0,0 C0.388,0.082 0.924,0.862 1,1" },
  aim: { from: -9.81, to: -10.35, ease: "power2.in" },
};

let pullEases = null;

/**
 * The camera `progress` (0–1) into its pull away (PULL): its distance, times the framing's, and its
 * tilt down (radians). With `to`, it goes no further than the clone's pull `to` of the way in, and
 * straight there — distance and tilt moving evenly with `progress`, as the scroll does, rather than
 * on the clone's eases (Home's What we do: the user, 2026-12-16, "zoom… not properly synced")
 */
function pullAway(progress, to) {
  pullEases ??= { back: CustomEase.create("entry_ease_2", PULL.back.ease), aim: gsap.parseEase(PULL.aim.ease) };
  if (to !== undefined) {
    const end = pullAway(to);
    const along = MathUtils.clamp(progress, 0, 1);
    return { distance: MathUtils.lerp(1, end.distance, along), tilt: end.tilt * along };
  }
  const at = MathUtils.clamp(progress, 0, 1);
  const back = MathUtils.lerp(PULL.back.from, PULL.back.to, pullEases.back(at));
  const aim = MathUtils.lerp(PULL.aim.from, PULL.aim.to, pullEases.aim(at));
  const tilt = Math.atan2(PULL.eye - aim, back) - Math.atan2(PULL.eye - PULL.aim.from, PULL.back.from);
  return { distance: back / PULL.back.from, tilt };
}

/**
 * The footer's links room (LAND.room): it kept every particle inside its forcefield — `radius` round
 * the shape's upright axis, between `bottom` and `top` — over its floor, whose top was `floor` under
 * the shape's middle (its shapes centred in their volumes, whatever their height), in model units
 */
const WALLS = { radius: 0.275, bottom: -0.34, top: 0.35, floor: -0.345 };

/** A landing's shiver (shiver()): a share of a click's */
const LANDING_SHIVER = 0.6;

/**
 * Turning into another shape (view.shape): the burst the footer gave its particles when it switched
 * links, `noise` strong, calming over `duration` seconds while they gather onto the new shape
 * (docs: they scatter into dust and regather in about 900 ms)
 */
const SWITCH = { noise: 1.4, duration: 0.9 };

/**
 * Or turning round into it (view.switch "flip" — Home's What we do, playing on its own): the shape
 * turns about its own upright axis, its right side swinging round to the left (the user, 2026-12-08:
 * not over its x-axis, which reads upside down — the camera's on its −z side, so that's a negative
 * turn about +y), till it's edge on (`half` s, gathering speed), becomes the new one there — its
 * particles given a lighter burst (`noise`) to gather by — and comes on round, face on again as the
 * new shape (`half` s, slowing down). The platform under it holds still.
 */
const FLIP = { half: 0.55, noise: 0.8 };

/**
 * The footer's own ways, for a page that asks for them (Home's What we do, laid out as the clone's
 * links room). The shape turns on its own about its upright axis (view.spin), `spin` radians a
 * millisecond — a turn every 8.4 s — as the footer's did (LinkVolumes: uRotation −= Time.delta ×
 * 0.00075): the volume the particles settle on turns, and they flow round with it. And its change of
 * link (view.switch "igloo" — LinksController.changeLink): the volume changes under the particles
 * as a burst of `noise` stirs them — the footer's own strength, not MOTION's share — calming over
 * `duration` s, and the turn starts again at `reset`: face on. (The footer started each of its logos
 * at 1.5π, its volumes' own front; ours face the camera unturned.)
 */
const ENTRY = { spin: 0.00075, noise: 1, duration: 0.5, reset: 0 };

/**
 * The footer's particles' sound, for a page that plays it (view.sound — Home's What we do; the
 * clone's ParticlesSoundControl): low while its room's in view, swelling as the pointer moves over
 * the shape. Over it means within `radius` (model units) of its middle — the clone's unseen ball
 * round it. Every `tick` s, how far the pointer has moved there adds `gain` × that to a target
 * that falls by `decay` a tick (a move after it's been still `rest` s, just come over the shape, or
 * jumped further than `jump`, adds nothing), held within the room's strength (view.soundStrength:
 * how much of the room is in view); the swell eases `follow` of the way to it; and the sound's level
 * is `base` × the strength + `swell` × the swell. Each change of service adds `change` to the target.
 */
const ROOM_SOUND = {
  radius: 0.27,
  tick: 0.015,
  rest: 0.15,
  jump: 0.3,
  gain: 4,
  decay: 0.97,
  follow: 0.05,
  base: 0.04,
  swell: 0.21,
  change: 1,
};

const upAxis = new Vector3(0, 1, 0);

/**
 * Where a drawing stands, in model units: the middle of its bottom row, on the row's underside —
 * the cart's two wheels. Columns run right to left in x and rows top to bottom (voxels.js).
 */
function footOf({ rows }) {
  const width = Math.max(...rows.map((row) => row.length));
  const voxel = SHAPE_SIZE / Math.max(width, rows.length);
  let bottom = rows.length - 1;
  while (bottom > 0 && !/[^.]/.test(rows[bottom])) bottom--;
  const row = rows[bottom];
  const first = row.search(/[^.]/);
  const last = row.length - 1 - [...row].reverse().findIndex((char) => char !== ".");
  return new Vector3((width / 2 - (first + last) / 2 - 0.5) * voxel, (rows.length / 2 - bottom - 1) * voxel, 0);
}

/**
 * A baked volume goes up to the GPU `slices` of its depth a frame (uploadVolume): 8 slices of a 128³
 * field are 512 KB — a few ms — where all of it at once stalled a frame for ~300 ms
 */
const UPLOAD = { slices: 8 };

/**
 * How long the first frame waits, at most, for the shaders compiling ahead (ms) — should the browser
 * never say they're done (a lost context), the shape is drawn anyway
 */
const COMPILE_WAIT = 5000;

/** Runs `callback` when the browser has a moment (soon regardless), returning how to cancel it */
function whenIdle(callback) {
  if (window.requestIdleCallback) {
    const handle = window.requestIdleCallback(callback, { timeout: 1000 });
    return () => window.cancelIdleCallback(handle);
  }
  const handle = window.setTimeout(callback, 50);
  return () => window.clearTimeout(handle);
}

/** The curl noise that keeps the settled particles wandering over the shape: half the footer's 0.0002, for a calmer surface */
const SHIMMER = 0.0001;

/**
 * A page can calm the wander while the mouse is still (view.calm: the share of SHIMMER left — Home's
 * What we do): it's all there while the pointer stirs the particles and for `hold` seconds after,
 * then eases down to that share, and back up as the mouse moves, both over about `ease` seconds
 */
const STIR = { hold: 0.8, ease: 0.6 };

/**
 * How much the particles move: their wander (SHIMMER, the entrance's swirl, a click's shiver) and
 * how far the pointer's stir pushes them — half the footer's, so they move half as fast and half as
 * far
 */
const MOTION = 0.5;

/**
 * The entrance (playIntro), gentler than the footer's: the particles fade in over `fadeIn` seconds
 * with only `glow` of the footer's white — its blending adds each particle's light over what's
 * behind it, so a whiter cloud of them, still spread out, burns to a flash — while the pull onto the
 * shape starts at `gather` of its strength and grows to full over `settle` seconds, so they drift
 * onto it rather than rush. It waits for the visitor to enter the site (src/utils/entry.js), or it
 * would play out unseen behind the loading screen.
 *
 * `landing`: landed from the start (an expertise hero), the shape comes first and its room after it
 * (the user, 2026-12-12) — the particles at once (`delay`) and quicker (`fadeIn`); `room` s on, the
 * shape there, its floor opens from its middle out over `floor` s, its pieces stirring as on a
 * landing; and `gap` s into that the forcefield and the ring of light come up round the shape over
 * `walls` s (bringRoom). A floor still loading then comes in the same way once it's there.
 */
const INTRO = {
  fadeIn: 2,
  glow: 0.15,
  gather: 0.5,
  settle: 2.6,
  delay: 0.3,
  landing: { fadeIn: 1.2, delay: 0.05, room: 1.3, floor: 1.6, gap: 0.5, walls: 1.2 },
};

/**
 * The shape leans in 3D to face the mouse (updateLean): up to `y` radians either way as it crosses
 * the screen and `x` up and down, catching up over about `catchUp` seconds
 */
const TILT = { x: 0.2, y: 0.3, catchUp: 0.35 };

/** Frames to settle the particles when motion is reduced and one still frame is drawn */
const SETTLE_FRAMES = 200;

/** The particles are also drawn on this layer, alone, as the bloom's source */
const BLOOM_LAYER = 1;

/**
 * The split (setSplit's targets, the page's view.split): the shape can part into up to `groups`
 * others, each in an element on the page — Other services' cards. Each particle leaves over its own
 * `window` of the split, eased, so they go in a stream rather than all at once, and swings out up
 * to `swing` (model units) mid-way, so the stream spreads like a swarm.
 */
const SPLIT = { groups: 4, window: 0.4, swing: 0.12 };

/**
 * Which group a particle joins when the shape splits, how far along its way there it is (0–1, from
 * uSplit) and so how far it's carried towards its group's centre — the same in the simulation and
 * the drawing, so a group follows its element exactly, with the scroll. Particles keep their own
 * positions around the shape's centre; this is added on top.
 */
const glslSplit = /* glsl */ `
  uniform float uSplit;
  uniform int uSplitCount;
  uniform vec3 uSplitCenters[${SPLIT.groups}];

  // A steady pseudo-random 0–1 for a texel and a salt
  float splitHash(ivec2 texel, uint salt) {
    uint h = uint(texel.x) * 0x9E3779B1u ^ uint(texel.y) * 0x85EBCA77u ^ salt * 0xC2B2AE3Du;
    h ^= h >> 15u;
    h *= 0x2C1B3C6Du;
    h ^= h >> 12u;
    h *= 0x297A2D39u;
    h ^= h >> 15u;
    return float(h) / 4294967296.0;
  }

  vec3 splitOffset(ivec2 texel, out int group, out float along) {
    group = 0;
    along = 0.0;
    if (uSplitCount == 0) return vec3(0.0);
    group = min(int(splitHash(texel, 1u) * float(uSplitCount)), uSplitCount - 1);
    float leaves = splitHash(texel, 2u) * (1.0 - ${SPLIT.window.toFixed(2)});
    along = smoothstep(0.0, 1.0, clamp((uSplit - leaves) / ${SPLIT.window.toFixed(2)}, 0.0, 1.0));
    vec3 swing = vec3(splitHash(texel, 3u), splitHash(texel, 4u), splitHash(texel, 5u)) * 2.0 - 1.0;
    return uSplitCenters[group] * along + swing * ${SPLIT.swing.toFixed(2)} * sin(3.14159265 * along);
  }
`;

/**
 * The particles are coloured as the designer's renders coloured theirs (zerror-dev-handoff
 * shared/zerror_particles.py — the four expertise references), not as the footer's two-tone
 * beads: each in the stone of the part of the shape it's on (shapes.js `tone`, baked beside the
 * field: voxel-field.js), lit by LIGHT, in display terms, from `shade` on a face turned away to
 * shade + `lit` on one turned to it — a white part from `glow` to 1, so it glows whichever way it
 * faces. Each bead's own grain scatters that between grain[0] and grain[1] (a part's light and dark
 * specks — the renders' near and far particles and the gaps between them), `whiteGrain` of that on a
 * white part, and its roundness (the footer's lit bead) keeps `bead` of its shading — near flat, a
 * speck. Only the white parts glowed in the renders: the footer's bloom glows from them, `glowBloom`
 * of it, and `bloom` as much from the rest.
 */
const TONE = {
  shade: 0.55,
  lit: 0.5,
  glow: 0.8,
  grain: [0.45, 1.2],
  whiteGrain: 0.3,
  bead: 0.15,
  glowBloom: 0.4,
  bloom: 0,
};

/**
 * Where the light comes from, in the shape's space (the camera looks from −z, screen right is −x):
 * the designer's renders' — above, to the left and in front — rather than the footer's, so a face
 * turned to the camera is lit and the tops and left sides more, the undersides and right sides dark
 */
const LIGHT = [0.4, 0.7, -0.6];

/** CSS custom properties (globals.css) the colours are read from: the parts' stones (TONES), and the footer's spark and glow */
const COLOR_TOKENS = {
  uColorDark: "--color-particle-dark",
  uColorGrey: "--color-particle-grey",
  uColorLight: "--color-particle",
  uColorWhite: "--color-particle-white",
  uColorFast: "--color-particle-spark",
  uColorInitial: "--color-particle-glow",
};

/** The footer's simulation pass, verbatim but for the turn, the cylinder and the light (TONE) (lerpFPS, curl noise from the Igloo engine's chunks) */
const simulationShader = /* glsl */ `
  #define outPos pc_fragColor
  uniform sampler2D tTexture1;

  layout(location = 1) out highp vec4 outVel;
  uniform sampler2D tTexture2;

  uniform sampler2D tOrig;
  uniform sampler2D tVel;

  uniform mat4 uProjMatrix;
  uniform mat4 uViewMatrix;
  uniform mat4 uModelMatrix;

  uniform float uCubeSize;
  uniform vec3 uLightPos;
  uniform float uAdditionalNoise;
  uniform float uShowNoise;
  uniform float uInteractForce;
  uniform float uShimmer;
  uniform float uMotion;
  uniform float uBurstMotion;
  uniform float uGather;
  uniform float uRotation;
  uniform float uContain;

  uniform sampler3D tVolume;
  uniform float uVolumeScale;

  // The shapes it can split into (SPLIT)
  uniform sampler3D tSplit0;
  uniform sampler3D tSplit1;
  uniform sampler3D tSplit2;
  uniform sampler3D tSplit3;

  uniform float time;
  uniform float dtRatio;

  ${glslTiming}
  ${glslBitangentNoise}
  ${glslRotateY}
  ${glslSplit}

  // The footer read this from an attribute its full-screen quad never had: WebGL's default value
  const vec4 vRand = vec4(0.0, 0.0, 0.0, 1.0);

  void main() {
    ivec2 uv = ivec2(gl_FragCoord.xy);
    vec4 currentPos = texelFetch(tTexture1, uv, 0);
    vec4 currentVel = texelFetch(tTexture2, uv, 0);

    // constant rotation — the footer's turn about Y (ENTRY), for a page that spins its shape; 0, face on, otherwise
    mat3 rotMatrix = rotateY(uRotation);

    // sample volume
    vec3 samplePos = rotMatrix * (currentPos.xyz / uCubeSize) * uVolumeScale + 0.5;

    vec4 volData = texture(tVolume, samplePos);

    // Splitting: carried towards its group, the shape it settles on turning into its group's on the way
    int group;
    float along;
    vec3 carried = currentPos.xyz + splitOffset(uv, group, along);
    if (along > 0.0) {
      vec4 groupData = group == 0 ? textureLod(tSplit0, samplePos, 0.0)
        : group == 1 ? textureLod(tSplit1, samplePos, 0.0)
        : group == 2 ? textureLod(tSplit2, samplePos, 0.0)
        : textureLod(tSplit3, samplePos, 0.0);
      volData = mix(volData, groupData, along);
    }

    vec3 grad = normalize(volData.rgb * 2.0 - 1.0) * rotMatrix;
    float dist = (volData.a * 2.0 - 1.0) * 2.0;

    // fluid sim interaction — read where the particle is drawn
    float pushForce = 0.0005;
    vec4 wPos = uModelMatrix * vec4(carried, 1.0);
    vec4 vPos = uViewMatrix * wPos;
    vec4 posProjected = uProjMatrix * vPos;
    vec2 uvScreen = (posProjected.xy / posProjected.w + 1.0) * 0.5;
    vec3 vel = texture2D(tVel, uvScreen).xyz;
    vec3 up = vec3(uViewMatrix[0][1], uViewMatrix[1][1], uViewMatrix[2][1]);
    vec3 right = vec3(uViewMatrix[0][0], uViewMatrix[1][0], uViewMatrix[2][0]);
    // The push and the light below are the world's; brought into the shape's frame, which may be turned
    mat3 toShape = transpose(mat3(uModelMatrix));
    vec3 disp = toShape * (right * vel.x + up * vel.y);
    // (uMotion: the push, like the noise below, at a share of the footer's — MOTION)
    currentVel.xyz += disp * pushForce * dtRatio * uInteractForce * uMotion;
    float invFluidStrength = 1.0 - length(vel) * 0.65 * uInteractForce;

    float additionalNoise = max(uAdditionalNoise, uShowNoise);

    // add curl noise (the footer's base was 0.0002; uShimmer halves it), all of it scaled by uMotion —
    // a burst by uBurstMotion: the same, or the footer's own for its change of link (ENTRY)
    float force1 = uShimmer * (0.7 + 0.3 * vRand.z) * uMotion + 0.0004 * additionalNoise * uBurstMotion;
    currentVel.xyz += BitangentNoise4D(vec4((currentPos.xyz) * 7.0, time * (1.0 + 0.7 * vRand.y))) * force1 * dtRatio;

    // towards the original position
    vec4 origPos = texelFetch(tOrig, uv, 0);
    currentVel.xyz += (origPos.xyz - currentPos.xyz) * 0.001 * dtRatio * invFluidStrength;

    // towards the surface — gently at first, as the entrance gathers them (uGather)
    float force2 = 0.0015 * (0.7 + 0.3 * vRand.w) * uGather;
    float signForce = mix(0.0, -0.3, sign(dist) + 1.0);
    currentVel.xyz += grad * force2 * signForce * dtRatio * invFluidStrength;

    // friction
    currentVel.xyz *= frictionFPS(0.9, dtRatio);

    // add vel to position — no walls, unless the page shows the footer's forcefield (uContain, WALLS):
    // otherwise a push may carry it anywhere on screen, and the pulls above bring it back
    currentPos.xyz += currentVel.xyz * dtRatio;
    if (uContain > 0.5) {
      currentPos.y = clamp(currentPos.y, ${WALLS.bottom.toFixed(3)}, ${WALLS.top.toFixed(3)});
      float reach = length(currentPos.xz);
      if (reach > ${WALLS.radius.toFixed(3)}) currentPos.xz *= ${WALLS.radius.toFixed(3)} / reach;
    }

    // wrapped diffuse light (GPU Gems 1, ch. 16) plus a little bounce
    vec3 lightPos = toShape * normalize(uLightPos);
    float wrap = 0.25;
    float dp = dot(lightPos, grad);
    float wrapDiffuse = max(0.0, (dp + wrap) / (1.0 + wrap));
    dp = -dp;
    wrapDiffuse += max(0.0, dp) * 0.1;

    // lit as the designer's renders were (TONE): from shade on a face turned away to shade + lit on one
    // turned to the light — particles inside the volume as one turned away, as the renders' far side
    // showed between the near particles (the footer's were dark)
    float targetShadow = ${TONE.shade.toFixed(2)} + ${TONE.lit.toFixed(2)} * wrapDiffuse * smoothstep(-0.05, -0.001, dist);
    currentPos.a = mix(targetShadow, currentPos.a, additionalNoise);

    // the length of the velocity, smoothed, for the highlight and motion blur
    currentVel.a = lerpFPS(currentVel.a, length(currentVel.xyz), 0.035, dtRatio);

    outVel = currentVel;
    outPos = currentPos;
  }
`;

/**
 * The footer's particle material, verbatim but for the split, which carries each particle on to its
 * group, and the colour (TONE), each bead in the stone of the part it's on
 */
const particleVertexShader = /* glsl */ `
  uniform vec2 resolution;
  uniform sampler2D tTexture1;
  uniform sampler2D tTexture2;
  uniform float uSize;
  uniform float uTexSize;

  // The parts' stones (voxel-field.js), the shape's and the groups' it splits into, read where the
  // simulation reads their fields
  uniform sampler3D tTone;
  uniform sampler3D tToneSplit0;
  uniform sampler3D tToneSplit1;
  uniform sampler3D tToneSplit2;
  uniform sampler3D tToneSplit3;
  uniform float uRotation;
  uniform float uCubeSize;
  uniform float uVolumeScale;

  attribute vec2 texuv;

  varying float vShadow;
  varying float vVel;
  varying float vY;
  varying float vGrain;
  varying float vTone;

  ${glslRotateY}
  ${glslSplit}

  void main() {
    vec4 posData = texture2D(tTexture1, texuv);
    vec4 velData = texture2D(tTexture2, texuv);

    int group;
    float along;
    vec3 pos = posData.xyz + splitOffset(ivec2(texuv * uTexSize), group, along);
    vec4 vPos = modelViewMatrix * vec4(pos, 1.0);
    float size = uSize;

    vShadow = posData.w;
    vVel = velData.w;
    vY = posData.y;
    // The bead's own grain, steady for its life: how far it falls from its part's light (TONE)
    vGrain = splitHash(ivec2(texuv * uTexSize), 7u);

    // The stone of the part it's on — or, as the shape splits, its group's
    vec3 samplePos = rotateY(uRotation) * (posData.xyz / uCubeSize) * uVolumeScale + 0.5;
    vTone = textureLod(tTone, samplePos, 0.0).r;
    if (along > 0.0) {
      float groupTone = group == 0 ? textureLod(tToneSplit0, samplePos, 0.0).r
        : group == 1 ? textureLod(tToneSplit1, samplePos, 0.0).r
        : group == 2 ? textureLod(tToneSplit2, samplePos, 0.0).r
        : textureLod(tToneSplit3, samplePos, 0.0).r;
      vTone = mix(vTone, groupTone, along);
    }

    gl_Position = projectionMatrix * vPos;
    gl_PointSize = size / length(vPos.xyz) * (resolution.y / 1300.0);
  }
`;

const particleFragmentShader = /* glsl */ `
  ${glslFit}
  ${glslRotateY}
  ${glslLinearStep}

  uniform vec3 uColorDark;
  uniform vec3 uColorGrey;
  uniform vec3 uColorLight;
  uniform vec3 uColorWhite;
  uniform vec3 uColorInitial;
  uniform vec3 uColorFast;

  uniform vec3 uLightPos;

  uniform float uVisible;
  uniform float uAlpha;
  uniform float uInitialGlow;
  uniform float uPresence;
  // Drawn for the bloom to glow from (TONE.bloom): the white parts all there, the others dimmed
  uniform float uBloomPass;

  varying float vShadow;
  varying float vVel;
  varying float vY;
  varying float vGrain;
  varying float vTone;

  // A part's stone (vTone: TONES, darkest first, over 0–1) — one between two where parts meet
  vec3 stoneColor(float tone) {
    float rank = tone * ${(TONES.length - 1).toFixed(1)};
    vec3 color = mix(uColorDark, uColorGrey, clamp(rank, 0.0, 1.0));
    color = mix(color, uColorLight, clamp(rank - 1.0, 0.0, 1.0));
    return mix(color, uColorWhite, clamp(rank - 2.0, 0.0, 1.0));
  }

  void main() {
    float alpha = step(length(gl_PointCoord.xy - 0.5), 0.5) * uVisible;
    if (alpha < 0.001) discard;

    // calculate normal
    vec2 uv = 2.0 * gl_PointCoord.xy - 1.0;
    vec3 n = vec3(uv, sqrt(1.0 - clamp(dot(uv, uv), 0.0, 1.0)));
    n.y = 1.0 - n.y;

    // calculate light direction — the bead's roundness, kept a little (TONE.bead)
    float lightShadow = max(0.0, dot(normalize(rotateY(3.1416) * uLightPos), normalize(n)));
    float bead = mix(1.0, lightShadow, ${TONE.bead.toFixed(2)});

    // base color (TONE): the part's stone, lit as its face is — vShadow, from shade to shade + lit, or
    // a share of it inside the shape; a white part from glow to 1 instead — the bead's grain scattering
    // it, less on a white part. In display terms, as the renders were drawn: the stones are linear
    // here, and a display value times level is about the linear one times level^2.2
    float white = clamp(vTone * ${(TONES.length - 1).toFixed(1)} - ${(TONES.length - 2).toFixed(1)}, 0.0, 1.0);
    float lit = clamp((vShadow - ${TONE.shade.toFixed(2)}) / ${TONE.lit.toFixed(2)}, 0.0, 1.0);
    float glowing = vShadow * mix(${TONE.glow.toFixed(2)}, 1.0, lit) / (${TONE.shade.toFixed(2)} + ${TONE.lit.toFixed(2)} * lit);
    float grain = mix(${TONE.grain[0].toFixed(2)}, ${TONE.grain[1].toFixed(2)}, vGrain);
    grain = mix(grain, mix(1.0, grain, ${TONE.whiteGrain.toFixed(2)}), white);
    float level = mix(vShadow, glowing, white) * grain * bead;
    vec3 color = stoneColor(vTone) * pow(max(level, 0.0), 2.2);

    // highlight color for velocity
    color = mix(color, uColorFast, pow(fit(vVel, 0.003, 0.005, 0.0, 1.0), 2.0));

    // poor man's motion blur
    alpha *= max(uInitialGlow, pow(fit(vVel, 0.002, 0.007, 1.0, 0.0), 2.0) * 0.5 + 0.5);

    // fading in: white, then the initial colour, then the shading
    vec3 fadeInColor = mix(vec3(1.0), uColorInitial, linearstep(0.0, 1.0, uAlpha));
    color = mix(color, fadeInColor, uInitialGlow);

    // fading away (view.presence): this blending adds colour × alpha to the background × colour, so
    // the colour goes toward white (the background left as it is) while alpha keeps the colour's
    // own share of light — the two crossfade evenly, never brighter on the way; unchanged at 1
    color = clamp(color, 0.0, 1.0);
    vec3 faded = mix(vec3(1.0), color, uPresence);
    float light = uPresence * dot(color, vec3(1.0)) / max(dot(faded, vec3(1.0)), 0.001);

    // only the white parts glowing, as in the renders — the rest a little (TONE.bloom)
    float bloom = mix(1.0, mix(${TONE.bloom.toFixed(2)}, ${TONE.glowBloom.toFixed(2)}, white), uBloomPass);

    gl_FragColor = vec4(faded * bloom, alpha * uAlpha * light);
  }
`;

/**
 * The hero's background, drawn here so the particles blend over it as the footer's did over its
 * room: night above, a blue haze rising from the bottom whose upper edge rolls in layered waves
 * with a soft ribbon of light riding the crest, and two lights wandering through it — the whole
 * field folded twice through noise, so it flows like silk. Driven by time alone; the colours
 * (--color-night and --color-night-glow) mix in Oklab, so the gradient stays smooth and even.
 */
const backgroundFragmentShader = /* glsl */ `
  uniform vec3 uNightLab;
  uniform vec3 uGlowLab;
  uniform float uTime;
  uniform float uAspect;

  // The split's elements (Other services' cards' pictures): x0, y0, x1, y1 in pixels from the
  // canvas's bottom left, and their corners' radius
  uniform vec4 uSplitRects[${SPLIT.groups}];
  uniform int uSplitRectCount;
  uniform float uSplitRadius;
  uniform vec2 uCanvasSize;

  // Outside them, how far the night has gone to --color-void (view.blackout: Other services is black)
  uniform vec3 uVoidLab;
  uniform float uBlackout;

  // Home: the page's sky, drawn for the frame (drawStars)
  uniform sampler2D tStars;

  varying vec2 vUv;

  ${glslNightGradient}

  float roundedBox(vec2 p, vec2 halfSize, float radius) {
    vec2 q = abs(p) - halfSize + radius;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
  }

  #ifdef STARS
  void main() {
    gl_FragColor = texture2D(tStars, vUv);
  }
  #else
  void main() {
    // The drifting night (night-gradient.js), the same field the Home hero's sphere sits in
    float amount = nightAmount(vUv, uAspect, uTime);
    vec3 lab = mix(mix(uNightLab, uGlowLab, amount), uVoidLab, uBlackout);

    // Each split element keeps the haze it had on a canvas of its own (bg-night-haze): night,
    // deepening a little down its lower half, and a glow rising from its bottom edge
    vec2 px = vUv * uCanvasSize;
    for (int i = 0; i < ${SPLIT.groups}; i++) {
      if (i >= uSplitRectCount) break;
      vec4 rect = uSplitRects[i];
      vec2 halfSize = (rect.zw - rect.xy) * 0.5;
      vec2 centre = rect.xy + halfSize;
      float inside = 1.0 - smoothstep(-0.75, 0.75, roundedBox(px - centre, halfSize, uSplitRadius));
      float down = clamp((rect.w - px.y) / (2.0 * halfSize.y), 0.0, 1.0);
      float base = 0.2 * clamp((down - 0.4) / 0.6, 0.0, 1.0);
      vec2 glow = (px - vec2(centre.x, rect.y + 0.08 * halfSize.y)) / (halfSize * vec2(1.5, 0.9));
      float haze = mix(base, 1.0, 0.75 * clamp(1.0 - length(glow), 0.0, 1.0));
      lab = mix(lab, mix(uNightLab, uGlowLab, haze), inside);
    }

    gl_FragColor = vec4(max(oklabToLinear(lab), 0.0), 1.0);
  }
  #endif
`;

/** The footer's bloom, fed the particles alone so the night sky doesn't glow with them */
class ParticleBloom extends BloomEffect {
  constructor(source, options) {
    super(options);
    this.source = source;
  }

  update(renderer, inputBuffer, deltaTime) {
    super.update(renderer, this.source, deltaTime);
  }
}

function createDataTexture(data, size) {
  const texture = new DataTexture(data, size, size, RGBAFormat, FloatType);
  texture.needsUpdate = true;
  return texture;
}

class ParticleVolume {
  time = 0;
  aspect = 1;
  distance = 1.5;
  visible = true;
  still = false;
  // The wander's share of SHIMMER now (updateShimmer), and when the pointer last stirred the particles
  shimmer = 1;
  stirredAt = -Infinity;
  /** Been on screen yet — and whether the entrance is waiting for that */
  seen = false;
  introPending = false;
  /** Seen, but the page's hero heading is still on, or the visitor hasn't entered the site: the entrance waits (startIntro) */
  introWaiting = false;
  /** The visitor has entered the site (src/utils/entry.js): the loading screen is out of the way */
  entered = false;
  /**
   * A landing's floor and the room on it, as far in as the entrance has brought them (0–1: INTRO.landing)
   * — and when it's to bring them (seconds on the engine's clock), till it has
   */
  entrance = { floor: 1, room: 1 };
  roomAt = null;
  /** Formed ahead (view.formed), its particles not yet settled on the shape (settle) */
  unsettled = false;
  /** The mouse on the page (client px), null while it's off it; the shape's lean towards it (radians about x and y) */
  mouse = null;
  lean = new Vector2();
  /** Undoes the shape's turn and lean, to place the split's groups */
  unturn = new Quaternion();
  /**
   * Turning round into the next shape (FLIP): how far (radians about its upright axis), whether it's under
   * way; the shape's turn and lean without it — what its platform keeps to
   */
  flip = 0;
  flipping = null;
  baseQuaternion = new Quaternion();
  flipQuaternion = new Quaternion();
  /**
   * A landing (updateLanding): px the shape sits below the middle of the screen, riding its
   * platform; whether it's on the platform (null while there's no landing); the platform, once loaded
   */
  rise = 0;
  landed = null;
  platform = null;
  /**
   * The particles' sound (ROOM_SOUND): where the pointer last was over the shape (model units, from
   * its middle) and where it was a tick ago, whether it's over it now or has just come over it, when
   * it last moved there, the last tick, and the swell and its target
   */
  roomSound = {
    at: new Vector2(),
    last: new Vector2(),
    over: false,
    hovered: false,
    movedAt: 0,
    tickAt: 0,
    target: 0,
    swell: 0,
  };
  platformRequested = false;
  footWorld = new Vector3();
  platformPosition = new Vector3();
  rimWorld = new Vector3();
  platformScale = new Vector3();

  constructor(host, { shape = "gear", surface, view, landTarget } = {}) {
    this.host = host;
    // The section around the canvas — the canvas reaches up behind whatever sits above the box in it
    this.section = host.parentElement ?? host;
    // Moving over any of this stirs the particles: the section, unless told otherwise
    this.surface = surface ?? this.section;
    // Where in the box the shape sits (see updateView); the page can change it at any time
    this.view = view ?? { left: 0, width: 1, scale: 1 };
    // Where it lands, when the page names the element here rather than in the view (ParticleVolume's landRef)
    if (landTarget) this.view.landTarget = landTarget;

    // Absolute, so the drawing buffer's size never feeds back into the layout; setSize() makes it
    // taller than its box, up behind the heading, so particles never meet an edge there
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;left:0;bottom:0;pointer-events:none";
    // Throws without WebGL 2 — createParticleVolume() catches it
    this.renderer = new WebGLRenderer({
      canvas,
      alpha: false,
      antialias: false,
      stencil: false,
      depth: false,
      powerPreference: "high-performance",
    });
    this.renderer.autoClear = false;
    this.renderer.setClearColor(0x000000, 0);
    // Its shaders' logs only read while building: reading one waits for it to compile
    this.renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
    host.append(canvas);
    if (process.env.NODE_ENV === "development") window.__pvTEMP = this;

    // As much as the device can take (TIERS): its count for a big canvas, or for a small one
    this.detail = deviceTier(this.renderer.getContext());
    const particles = host.clientWidth >= DETAIL.minWidth ? this.detail.particles : this.detail.phone;
    const size = Math.max(Math.ceil(Math.sqrt(particles) / 4) * 4, 4);
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(IGLOO.fov, 1, 0.1, 100);
    this.pass = new Pass();
    this.fluid = new Fluid(this.renderer, this.pass);

    // Simulation: positions (xyz + shade) and velocities (xyz + smoothed speed), from anywhere in the cube
    const positions = new Float32Array(size * size * 4);
    const half = IGLOO.cubeSize * 0.5;
    for (let i = 0; i < particles; i++) {
      positions[i * 4] = MathUtils.lerp(-half, half, Math.random());
      positions[i * 4 + 1] = MathUtils.lerp(-half, half, Math.random());
      positions[i * 4 + 2] = MathUtils.lerp(-half, half, Math.random());
      positions[i * 4 + 3] = Math.random();
    }
    this.initial = {
      position: createDataTexture(positions, size),
      velocity: createDataTexture(new Float32Array(size * size * 4), size),
    };
    this.origin = createDataTexture(positions.slice(), size);
    this.read = { ...this.initial };

    // Float targets where the GPU can render to them (nearly all); half floats are coarser but work
    const type = this.renderer.extensions.has("EXT_color_buffer_float") ? FloatType : HalfFloatType;
    const createTarget = () =>
      new WebGLRenderTarget(size, size, {
        count: 2,
        type,
        format: RGBAFormat,
        minFilter: NearestFilter,
        magFilter: NearestFilter,
        depthBuffer: false,
      });
    this.targets = [createTarget(), createTarget()];
    this.current = 0;

    // Its volume: in full on the spot where it's needed at once — formed ahead (view.formed), or
    // settled for a still frame (reduced motion) — else a draft now, the full one taking over
    // (refineVolume) while the entrance's particles are still unseen
    const source = shapes[shape] ?? shapes.gear;
    const atOnce = Boolean(this.view.formed) || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.volume = createVoxelVolume(source, {
      resolution: atOnce ? this.detail.volume : DRAFT_VOLUME,
      fill: IGLOO.volumeFill,
    });
    // Where it stands, should it land
    this.foot = footOf(shapes[shape] ?? shapes.gear);
    // The shapes it can turn into (view.shape): this one now, the page's others (view.shapes) baked
    // off the page's thread a few seconds in, so a switch never waits on one
    this.shapeName = shapes[shape] ? shape : "gear";
    this.shapeVolumes = new Map([[this.shapeName, this.volume]]);
    if (!atOnce) this.draft = this.volume;
    this.shapeTimer = window.setTimeout(() => this.makeShapeVolumes(), 3500);

    // The split (updateSplit): shared by the simulation and the drawing, which both carry each
    // particle on to its group. The volumes the groups settle on are made a few seconds in, after
    // the entrance, when the page has named its targets (view.targets)
    this.splitUniforms = {
      uSplit: { value: 0 },
      uSplitCount: { value: 0 },
      uSplitCenters: { value: Array.from({ length: SPLIT.groups }, () => new Vector3()) },
    };
    this.splitVolumes = new Map();
    this.splitTimer = window.setTimeout(() => this.makeSplitVolumes(), 3000);

    // Where a particle is in the shape's volume: the simulation reads the field there, the drawing
    // the parts' stones (TONE)
    this.volumeUniforms = {
      uCubeSize: { value: IGLOO.cubeSize },
      uVolumeScale: { value: IGLOO.volumeScale },
      uRotation: { value: 0 },
    };

    this.simulation = createPassMaterial({
      uniforms: {
        tTexture1: { value: null },
        tTexture2: { value: null },
        tOrig: { value: this.origin },
        tVel: { value: null },
        uViewMatrix: { value: new Matrix4() },
        uModelMatrix: { value: new Matrix4() },
        uProjMatrix: { value: new Matrix4() },
        ...this.volumeUniforms,
        tVolume: { value: this.volume.field },
        // The groups' volumes once made — till then any volume, unread
        tSplit0: { value: this.volume.field },
        tSplit1: { value: this.volume.field },
        tSplit2: { value: this.volume.field },
        tSplit3: { value: this.volume.field },
        ...this.splitUniforms,
        uLightPos: { value: new Vector3(...LIGHT) },
        uInteractForce: { value: 0 },
        uShimmer: { value: SHIMMER },
        uMotion: { value: MOTION },
        uBurstMotion: { value: MOTION },
        uGather: { value: 1 },
        uContain: { value: 0 },
        uAdditionalNoise: { value: 0 },
        uShowNoise: { value: 1 },
        time: { value: 0 },
        dtRatio: { value: 1 },
      },
      fragmentShader: simulationShader,
    });

    // Particles: one point per particle, reading its texel of the simulation textures
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(particles * 3), 3));
    const texuv = new Float32Array(particles * 2);
    for (let i = 0; i < particles; i++) {
      texuv[i * 2] = (i % size) / size + 0.5 / size;
      texuv[i * 2 + 1] = Math.floor(i / size) / size + 0.5 / size;
    }
    geometry.setAttribute("texuv", new BufferAttribute(texuv, 2));

    this.material = new ShaderMaterial({
      uniforms: {
        resolution: { value: new Vector2(1, 1) },
        tTexture1: { value: null },
        tTexture2: { value: null },
        ...this.volumeUniforms,
        tTone: { value: this.volume.tone },
        // The groups' stones once made — till then any, unread
        tToneSplit0: { value: this.volume.tone },
        tToneSplit1: { value: this.volume.tone },
        tToneSplit2: { value: this.volume.tone },
        tToneSplit3: { value: this.volume.tone },
        // Linear values from the CSS tokens' sRGB hex (read below), as THREE.Color holds them
        uColorInitial: { value: new Color(1, 1, 1) },
        uColorDark: { value: new Color(1, 1, 1) },
        uColorGrey: { value: new Color(1, 1, 1) },
        uColorLight: { value: new Color(1, 1, 1) },
        uColorWhite: { value: new Color(1, 1, 1) },
        uColorFast: { value: new Color(1, 1, 1) },
        // More particles, smaller beads: as much light in all, finer-grained (updateView keeps
        // them that size on screen when a landing lengthens the lens)
        uSize: { value: IGLOO.pointSize * Math.sqrt(IGLOO.particles / particles) },
        uTexSize: { value: size },
        ...this.splitUniforms,
        uLightPos: { value: new Vector3(...LIGHT) },
        uVisible: { value: 0 },
        uAlpha: { value: 0 },
        uInitialGlow: { value: INTRO.glow },
        uPresence: { value: 1 },
        uBloomPass: { value: 0 },
      },
      vertexShader: particleVertexShader,
      fragmentShader: particleFragmentShader,
      depthTest: true,
      depthWrite: true,
      transparent: true,
      blending: CustomBlending,
      blendEquation: AddEquation,
      blendDst: SrcColorFactor,
      blendSrc: SrcAlphaFactor,
    });
    Object.entries(COLOR_TOKENS).forEach(([uniform, property]) => {
      const rgb = readHex(host, property);
      if (rgb) this.material.uniforms[uniform].value.setRGB(...rgb, SRGBColorSpace);
    });
    this.pointSize = this.material.uniforms.uSize.value;

    this.points = new Points(geometry, this.material);
    this.points.frustumCulled = false;
    this.points.layers.enable(BLOOM_LAYER);
    this.scene.add(this.points);

    // With the shape away (view.presence 0), the background alone: soft all over, so it's drawn at
    // half the resolution and stretched over the canvas — a quarter of the work, and none of the
    // post-processing — then encoded to sRGB and dithered as the last pass does. Home's sky (the
    // page's stars: view.backdrop "stars") is drawn into it at the full resolution every frame, for
    // the background to show — the stars are points, nothing soft
    this.backgroundTarget = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
    this.sky =
      this.view.backdrop === "stars"
        ? createUniverse({ small: host.clientWidth < DETAIL.minWidth, milkyWay: false })
        : null;
    this.skyTime = 0;
    this.background = this.createBackground();
    this.scene.add(this.background);
    this.backgroundCopy = new Mesh(
      createFullscreenTriangle(),
      new ShaderMaterial({
        uniforms: { tBackground: { value: this.backgroundTarget.texture } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = vec4(position.xy, 0.0, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          #include <common>
          #include <dithering_pars_fragment>
          uniform sampler2D tBackground;
          varying vec2 vUv;
          void main() {
            gl_FragColor = texture2D(tBackground, vUv);
            #include <colorspace_fragment>
            #include <dithering_fragment>
          }
        `,
        depthTest: false,
        depthWrite: false,
        dithering: true,
      }),
    );
    this.backgroundCopy.frustumCulled = false;
    // In a scene of its own, its shader built now rather than on the first frame without the shape
    this.backgroundCopyScene = new Scene().add(this.backgroundCopy);
    this.renderer.compile(this.backgroundCopyScene, this.camera);

    // The footer's post-processing: its bloom, then SMAA, encoded to sRGB at the end — dithered, as
    // 8-bit colour would band in a gradient this dark
    this.bloomSource = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
    this.composer = new EffectComposer(this.renderer, { frameBufferType: HalfFloatType });
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(
      new EffectPass(
        this.camera,
        new ParticleBloom(this.bloomSource, { blendFunction: BlendFunction.SCREEN, mipmapBlur: true, ...IGLOO.bloom }),
      ),
    );
    // Home's What we do (a view with a `cut`): the IGLOO clone's ice cuts (src/lib/ice-cut.js), its
    // side of each — coming in out of the hero (view.cut), the frame below the crack, jolted and
    // smeared as the clone's second scene, and the night alone above it, the hero over it there;
    // leaving for Clients (view.cutOut), the frame above the crack as the clone's first scene, the
    // night below, Clients over it there. Only while one's under way. The same pass, with no crack,
    // blends a riding room into the night (view.edges: Home's What we do since 2026-12-16 — the user:
    // the platform "smoothly blend with my black… blur in the edges"; later: "top and bottom side, not
    // left or right"): fading and blurring away over `head` of the screen below its chapter's top
    // (view.headAt, 0 top → 1 bottom) and `foot` of it above its foot (view.footAt), the night alone past them
    if ("cut" in this.view || "edges" in this.view) {
      this.iceCut = createIceCut(this.renderer, SECTION_CUT);
      this.cutPass = new ShaderPass(this.createCutMaterial());
      this.cutPass.enabled = false;
      this.composer.addPass(this.cutPass);
    }
    const finalPass = new EffectPass(this.camera, new SMAAEffect({ preset: this.detail.smaa }));
    finalPass.dithering = true;
    this.composer.addPass(finalPass);

    this.tick = this.tick.bind(this);
    whenEntered().then(() => (this.entered = true));
    this.listen();
    if (this.draft) this.refineVolume(source);

    // Motion on, the footer as it plays — its entrance the first time the shape is on screen, as a
    // page may build it ahead of time (the hero's is on screen at once), or none for a shape the page
    // brings in another way (view.formed); motion reduced, one settled still frame
    this.motion = gsap.matchMedia();
    this.motion.add(
      { animate: "(prefers-reduced-motion: no-preference)", reduce: "(prefers-reduced-motion: reduce)" },
      ({ conditions }) => {
        if (conditions.reduce) return this.showStill();
        if (this.view.formed) this.formAhead();
        else {
          // An entrance to come: a landing's floor and room wait for it (playIntro), unseen till then
          this.entrance.floor = this.entrance.room = 0;
          if (this.seen) this.startIntro();
          else this.introPending = true;
        }
        gsap.ticker.add(this.tick);
        return () => {
          this.introPending = false;
          this.introWaiting = false;
          this.roomAt = null;
          gsap.killTweensOf(this.entrance);
          this.entrance.floor = this.entrance.room = 1;
          gsap.ticker.remove(this.tick);
        };
      },
    );

    // Its first frame with the shape — the dearest: every shader compiled, every texture uploaded on
    // the spot — drawn ahead, unseen, while the page is behind Home's cover (warm); the platform's
    // asked for now, for that
    this.preparePlatform();
    // The particles' and their simulation's shaders compiled side by side, off the page's thread where
    // the browser can, before the first frame draws them (else that frame compiles them all, a stall
    // the page shows — on an expertise page opened from the menu, with no loading screen over it)
    this.simulationReady = false;
    this.pass.mesh.material = this.simulation;
    this.renderer.setRenderTarget(this.targets[0]);
    const simulation = this.renderer.compileAsync(this.pass.scene, this.pass.camera).catch(() => {});
    this.renderer.setRenderTarget(null);
    // (and the post-processing's: compilePasses)
    const compiled = Promise.all([simulation, this.compileAhead([this.points]), this.compilePasses()]);
    Promise.race([compiled, new Promise((resolve) => window.setTimeout(resolve, COMPILE_WAIT))])
      .then(() => this.warmSteps())
      .then(() => (this.simulationReady = true));
    warmUp(() => this.warm());
  }

  /**
   * The first shape's full volume, baked off the page's thread (bakeVoxelVolume), takes over from
   * its draft — wherever that still is: the shape's own textures, and the split's till its groups'
   * are made. A switch to another shape meanwhile keeps what it set.
   */
  refineVolume(source) {
    const { draft, shapeName } = this;
    bakeVoxelVolume(source, { resolution: this.detail.volume, fill: IGLOO.volumeFill }).then(async (volume) => {
      if (this.disposed) return volume.dispose();
      // Up to the GPU a few slices a frame first, not all at once by the frame that first draws with it
      await this.uploadVolume(volume);
      if (this.disposed) return volume.dispose();
      this.draft = null;
      this.volume = volume;
      this.shapeVolumes.set(shapeName, volume);
      for (const uniform of [...Object.values(this.simulation.uniforms), ...Object.values(this.material.uniforms)]) {
        if (uniform.value === draft.field) uniform.value = volume.field;
        else if (uniform.value === draft.tone) uniform.value = volume.tone;
      }
      draft.dispose();
      return undefined;
    });
  }

  /**
   * `textures` up to the GPU one at a time, each when the browser has a moment — so none is uploaded
   * on the spot by the frame that first draws with it (a 128³ volume, a floor's colour: a long
   * frame each). Resolves once they're all up (or it's been taken down)
   */
  uploadAhead(textures) {
    return textures.reduce(
      (chain, texture) =>
        chain.then(
          () =>
            new Promise((resolve) => {
              whenIdle(() => {
                if (!this.disposed && texture) this.renderer.initTexture(texture);
                resolve();
              });
            }),
        ),
      Promise.resolve(),
    );
  }

  /**
   * What the first frames would otherwise do all at once, a frame each: the particles' starting
   * positions, speeds and origins and the shape's textures up to the GPU, then a step of the fluid
   * that stirs them (its passes' shaders) and of their simulation — so the first frame drawn, and
   * the entrance's first steps, are no longer long stalls
   */
  async warmSteps() {
    const frame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));
    for (const texture of [this.initial?.position, this.initial?.velocity, this.origin]) {
      if (this.disposed) return;
      if (texture) this.renderer.initTexture(texture);
      await frame();
    }
    // The shape's own volume (its full 128³ one where it's made on the spot: Home's, formed ahead) a few slices a frame
    await this.uploadVolume(this.volume);
    if (this.disposed) return;
    this.fluid.step(this.time, 1, this.aspect ?? 1);
    await frame();
    // And a still step of the particles' own simulation (no time passing): the first draw into its
    // float targets is a long stall on the GPU's side (ANGLE fits the shader to them then), unseen here
    if (this.disposed) return;
    this.simulate(0);
    await frame();
  }

  /**
   * A baked volume's two 3D textures (voxels.js, n³ bytes) up to the GPU a few slices a frame
   * (UPLOAD.slices) — whole, each is a long frame (an 8 MB 128³ field took ~300 ms here); resolves
   * once both are up. The texture's storage is made first, empty, then filled slice by slice
   */
  uploadVolume(volume) {
    return [volume.field, volume.tone].reduce(
      (chain, texture) => chain.then(() => this.uploadSliced(texture)),
      Promise.resolve(),
    );
  }

  uploadSliced(texture) {
    const { renderer } = this;
    if (this.disposed || renderer.properties.get(texture).__webglTexture) return Promise.resolve();
    const gl = renderer.getContext();
    const { data, width, height, depth } = texture.image;
    // Its storage, nothing in it yet
    texture.source.dataReady = false;
    renderer.initTexture(texture);
    texture.source.dataReady = true;
    const perSlice = data.length / depth;
    const format = texture.format === RGBAFormat ? gl.RGBA : gl.RED;
    return new Promise((resolve) => {
      let z = 0;
      const step = () => {
        if (this.disposed) return resolve();
        const count = Math.min(UPLOAD.slices, depth - z);
        renderer.state.bindTexture(gl.TEXTURE_3D, renderer.properties.get(texture).__webglTexture);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        const slices = data.subarray(z * perSlice, (z + count) * perSlice);
        gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, z, width, height, count, format, gl.UNSIGNED_BYTE, slices);
        z += count;
        if (z < depth) requestAnimationFrame(step);
        else resolve();
        return undefined;
      };
      requestAnimationFrame(step);
    });
  }

  /**
   * Shaders for what's in the scene now (`show`: objects drawn for it though hidden yet — the floor and
   * the room before they come in), compiled side by side off the page's thread where the browser can
   * — as they'll be drawn, into the composer's linear buffer — rather than on the spot by the frame
   * that first draws them
   */
  compileAhead(show = []) {
    const was = show.map((object) => object.visible);
    show.forEach((object) => (object.visible = true));
    this.renderer.setRenderTarget(this.composer.inputBuffer);
    // (compileAsync gathers what it compiles at once: shown only for that)
    const compiled = this.renderer.compileAsync(this.scene, this.camera).catch(() => {});
    this.renderer.setRenderTarget(null);
    show.forEach((object, index) => (object.visible = was[index]));
    return compiled;
  }

  /**
   * The post-processing's shaders — the bloom's, SMAA's, the ice cut's: each pass's and those its
   * effects draw with on their own — compiled as compileAhead does, else the first frame compiles them
   * one after another (a stall of up to half a second). Each into what it draws to: the last pass the
   * screen, the others the composer's linear buffers
   */
  compilePasses() {
    const { composer, renderer } = this;
    const materials = new Set();
    const seen = new Set();
    const skip = (value) =>
      value.isWebGLRenderer ||
      value.isScene ||
      value.isCamera ||
      value.isTexture ||
      value.isRenderTarget ||
      value.isBufferGeometry;
    const gather = (value) => {
      if (!value || typeof value !== "object" || seen.has(value) || ArrayBuffer.isView(value)) return;
      seen.add(value);
      if (value.isMaterial) materials.add(value);
      else if (!skip(value)) Object.values(value).forEach(gather);
    };
    composer.passes.forEach(gather);
    const toScreen = composer.passes.at(-1).fullscreenMaterial;
    const triangle = createFullscreenTriangle();
    const sceneOf = (list) =>
      new Scene().add(...list.map((material) => Object.assign(new Mesh(triangle, material), { frustumCulled: false })));
    const others = [...materials].filter((material) => material !== toScreen);
    const compiled = [];
    if (others.length) {
      renderer.setRenderTarget(composer.inputBuffer);
      compiled.push(renderer.compileAsync(sceneOf(others), this.camera));
    }
    renderer.setRenderTarget(null);
    if (toScreen) compiled.push(renderer.compileAsync(sceneOf([toScreen]), this.camera));
    return Promise.all(compiled)
      .catch(() => {})
      .finally(() => triangle.dispose());
  }

  /** Every texture a set of meshes draws with */
  texturesOf(objects) {
    const textures = new Set();
    objects.forEach((object) =>
      object?.traverse(({ material }) => {
        [material]
          .flat()
          .filter(Boolean)
          .forEach((each) => {
            Object.values(each.uniforms ?? {}).forEach(({ value }) => value?.isTexture && textures.add(value));
            Object.values(each).forEach((value) => value?.isTexture && textures.add(value));
          });
      }),
    );
    return [...textures];
  }

  /**
   * Keeps pace (ADAPT): times the frames drawn, `deltaTime` ms each, and draws fewer pixels when
   * they come too slowly — unless that doesn't make them come any faster
   */
  watchPace(deltaTime) {
    if (pace.settled || this.time < ADAPT.after || !this.box) return;
    if (deltaTime > ADAPT.stall) {
      this.paced = null;
      return;
    }
    const paced = (this.paced ??= { ms: 0, frames: 0 });
    paced.ms += deltaTime;
    if (++paced.frames < ADAPT.window) return;
    const mean = paced.ms / paced.frames;
    this.paced = null;
    const resize = () => this.setSize(this.box.width, this.box.height);
    // A step down just now: no faster for it, the pace isn't the drawing's — back up, and left there
    if (this.probing) {
      const helped = mean < this.probing * ADAPT.gain;
      this.probing = null;
      if (!helped) {
        pace.step -= 1;
        pace.settled = true;
        return resize();
      }
    }
    if (mean <= ADAPT.slow) return;
    if (pace.step === ADAPT.steps.length - 1) {
      pace.settled = true;
      return;
    }
    this.probing = mean;
    pace.step += 1;
    resize();
  }

  /**
   * The first frame with the shape, drawn once ahead and unseen (cover.js warmUp: behind Home's
   * cover) — the particles (invisible till their entrance), a step of their simulation and of the
   * fluid stirring them, the platform once it's loaded, the bloom and the SMAA — so their shaders
   * are compiled and their textures up before the page comes to them
   */
  async warm() {
    await this.platformLoading;
    if (this.disposed) return;
    const { points, platform, room, view } = this;
    const was = { points: points.visible, platform: platform?.mesh.visible, room: room?.group.visible, cut: view.cut };
    points.visible = true;
    if (platform) platform.mesh.visible = true;
    if (room) room.group.visible = true;
    // Half way through the cut, so its pass is compiled too
    if (this.cutPass) view.cut = 0.5;
    this.fluid.step(this.time, 1, this.aspect ?? 1);
    // Formed ahead: settled on the shape now, unseen, rather than the moment it comes on screen
    if (this.unsettled) this.settle();
    else this.simulate(1);
    this.render(0);
    points.visible = was.points;
    if (platform) platform.mesh.visible = was.platform;
    if (room) room.group.visible = was.room;
    if (this.cutPass) view.cut = was.cut;
  }

  /**
   * The cut over the frame (cutPass): coming in (uIceSecond 1), the frame below the crack — sampled
   * lower where its blocks haven't jolted yet, smeared ahead of the crack — and the night above it
   * (backgroundTarget, drawn for it) — black below the chapter's top (uBlackBelow); leaving (0), the
   * frame above the crack — sampled higher where its blocks have jolted, smeared behind the crack —
   * and black below
   */
  createCutMaterial() {
    return new ShaderMaterial({
      uniforms: {
        ...this.iceCut.uniforms,
        inputBuffer: { value: null },
        tBackground: { value: this.backgroundTarget.texture },
        uBlackBelow: { value: 1 },
        uHeadAt: { value: -1 },
        uFootAt: { value: 2 },
        uEdges: { value: new Vector3() },
        uTexel: { value: new Vector2(1, 1) },
      },
      vertexShader: passVertexShader,
      fragmentShader: /* glsl */ `
        uniform sampler2D inputBuffer;
        uniform sampler2D tBackground;
        uniform float uBlackBelow;
        uniform float uHeadAt;
        uniform float uFootAt;
        uniform vec3 uEdges;
        uniform vec2 uTexel;
        varying vec2 vUv;
        ${glslIceCut}

        void main() {
          // The far side of the crack: black, as the vacant space between the sections is (the user,
          // 2026-12-10) — but the night above the chapter's top, coming in, where the hero sees through to it
          vec4 night = vUv.y < uBlackBelow ? vec4(0.0, 0.0, 0.0, 1.0) : texture2D(tBackground, vUv);
          // No crack (view.edges): the frame fading into the night over uEdges.x of the screen below the
          // chapter's top (uHeadAt down it) and uEdges.y above its foot (uFootAt), blurring as it goes
          // (up to uEdges.z px)
          if (uEdges.x + uEdges.y > 0.0) {
            float down = 1.0 - vUv.y;
            // (no top fade at all when its band is 0: smoothstep's edges may not meet)
            float keep = uEdges.x > 0.0 ? smoothstep(uHeadAt, uHeadAt + uEdges.x, down) : 1.0;
            keep *= 1.0 - smoothstep(uFootAt - uEdges.y, uFootAt, down);
            vec4 frame = texture2D(inputBuffer, vUv);
            if (keep <= 0.0) {
              gl_FragColor = night;
              return;
            }
            if (keep < 1.0) {
              // Eight taps round it, unrolled (a texture read in a loop warns on ANGLE/D3D: X3595)
              vec2 reach = (1.0 - keep) * uEdges.z * uTexel;
              vec2 slant = reach * 0.7071068;
              vec4 sum = frame;
              sum += texture2D(inputBuffer, vUv + vec2(reach.x, 0.0));
              sum += texture2D(inputBuffer, vUv - vec2(reach.x, 0.0));
              sum += texture2D(inputBuffer, vUv + vec2(0.0, reach.y));
              sum += texture2D(inputBuffer, vUv - vec2(0.0, reach.y));
              sum += texture2D(inputBuffer, vUv + slant);
              sum += texture2D(inputBuffer, vUv - slant);
              sum += texture2D(inputBuffer, vUv + vec2(slant.x, -slant.y));
              sum += texture2D(inputBuffer, vUv + vec2(-slant.x, slant.y));
              frame = sum / 9.0;
            }
            gl_FragColor = mix(night, frame, keep * keep * (3.0 - 2.0 * keep));
            return;
          }
          vec3 ice = iceCut(vUv);
          // How much of the frame shows here: below the crack coming in, above it leaving
          float shown = mix(1.0 - ice.x, ice.x, uIceSecond);
          if (shown <= 0.0) {
            gl_FragColor = night;
            return;
          }
          vec2 jolt = vec2(0.0, ${ICE_CUT.shift.toFixed(4)} * mix(-ice.z, 1.0 - ice.z, uIceSecond));
          vec4 noise = iceNoise();
          float smear = mix(ice.y * noise.r, (1.0 - ice.y) * noise.g, uIceSecond);
          vec4 room = iceSmear(inputBuffer, vUv + jolt, iceDistortion(vUv), smear);
          gl_FragColor = mix(night, room, shown);
        }
      `,
      depthTest: false,
      depthWrite: false,
    });
  }

  createBackground() {
    const night = readHex(this.host, "--color-night") ?? [0, 0, 0];
    const glow = readHex(this.host, "--color-night-glow") ?? night;
    const black = readHex(this.host, "--color-void") ?? [0, 0, 0];
    const mesh = new Mesh(
      createFullscreenTriangle(),
      new ShaderMaterial({
        uniforms: {
          uNightLab: { value: toOklab(night) },
          uGlowLab: { value: toOklab(glow) },
          uTime: { value: 0 },
          uAspect: { value: 1 },
          uSplitRects: { value: Array.from({ length: SPLIT.groups }, () => new Vector4()) },
          uSplitRectCount: { value: 0 },
          uSplitRadius: { value: 0 },
          uCanvasSize: { value: new Vector2(1, 1) },
          uVoidLab: { value: toOklab(black) },
          uBlackout: { value: 0 },
          tStars: { value: this.backgroundTarget.texture },
        },
        defines: this.sky ? { STARS: "" } : {},
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = vec4(position.xy, 0.0, 1.0);
          }
        `,
        fragmentShader: backgroundFragmentShader,
        depthTest: false,
        depthWrite: false,
      }),
    );
    mesh.frustumCulled = false;
    mesh.renderOrder = -1;
    return mesh;
  }

  listen() {
    // The pointer stirs the particles (through the fluid); nothing else follows it
    this.onPointerMove = (event) => {
      const rect = this.renderer.domElement.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = 1 - (event.clientY - rect.top) / rect.height;
      this.fluid.pointer.position.set(x, y);
      this.stirredAt = this.time;
      this.trackRoomSound(event, rect);
    };
    this.onClick = () => this.shiver();
    this.surface.addEventListener("pointermove", this.onPointerMove, { passive: true });
    this.surface.addEventListener("click", this.onClick);

    // The mouse anywhere on the page is what the shape leans towards (a finger is scrolling, not aiming)
    this.onAim = (event) => {
      if (event.pointerType === "mouse") this.mouse = { x: event.clientX, y: event.clientY };
    };
    this.onAimAway = () => (this.mouse = null);
    window.addEventListener("pointermove", this.onAim, { passive: true });
    document.documentElement.addEventListener("pointerleave", this.onAimAway);

    this.setSize(this.host.clientWidth, this.host.clientHeight);
    this.resizeObserver = new ResizeObserver(([entry]) => {
      this.setSize(entry.contentRect.width, entry.contentRect.height);
    });
    this.resizeObserver.observe(this.host);

    // Off screen, nothing is simulated or drawn; the first time on screen, the entrance plays. A busy
    // moment can bring several changes at once, oldest first: the last is where it is now
    // Only with some of it on screen: a box that just touches the screen's edge counts as
    // intersecting, and would keep drawing unseen (as when the section above has scrolled to its end)
    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        this.visible = entry.isIntersecting && entry.intersectionRatio > 0;
        if (!this.visible) return;
        this.seen = true;
        if (this.introPending) {
          this.introPending = false;
          this.startIntro();
        }
      },
      { threshold: [0, 0.001] },
    );
    this.intersectionObserver.observe(this.host);
  }

  /** `width` × `height`: the host's box, which the shape is centred in */
  setSize(width, height) {
    if (!width || !height) return;

    // The canvas reaches from the box's bottom up to the top of the section, behind the heading
    const lift = Math.max(0, this.host.getBoundingClientRect().top - this.section.getBoundingClientRect().top);
    const canvasHeight = height + lift;
    // As many pixels as the tier allows — fewer where the frames came too slowly (ADAPT)
    const tierPixels =
      width < DETAIL.minWidth ? Math.min(this.detail.pixelRatio, PHONE.pixelRatio) : this.detail.pixelRatio;
    const sharpest = Math.min(window.devicePixelRatio || 1, tierPixels);
    const pixelRatio = Math.max(Math.min(ADAPT.floor, sharpest), sharpest * ADAPT.steps[pace.step]);
    this.renderer.setPixelRatio(pixelRatio);
    // Sizes the canvas (CSS too: a canvas doesn't stretch between left / right like a box would)
    this.composer.setSize(width, canvasHeight);
    this.bloomSource.setSize(Math.round(width * pixelRatio), Math.round(canvasHeight * pixelRatio));
    // The night gradient at half the resolution; the page's sky at the full
    const share = this.sky ? 1 : 0.5;
    this.backgroundTarget.setSize(
      Math.max(1, Math.round(width * pixelRatio * share)),
      Math.max(1, Math.round(canvasHeight * pixelRatio * share)),
    );
    this.aspect = width / canvasHeight;

    // The canvas is the top of a taller view, centred on the box, the part below unseen
    const fullHeight = height + 2 * lift;
    this.box = { width, height, fullHeight, canvasHeight };
    this.updateView();

    // The footer's point size reads the height its field of view spans
    this.material.uniforms.resolution.value.set(width * pixelRatio, fullHeight * pixelRatio);
    this.background.material.uniforms.uAspect.value = this.aspect;
    this.background.material.uniforms.uCanvasSize.value.set(width, canvasHeight);

    if (this.still) {
      this.updateCamera();
      this.render();
    }
  }

  /**
   * Fits the shape into its part of the box — `view.left` across `view.width` (shares of the box's
   * width), `view.scale` times its usual size where that part leaves room — centres the view on it,
   * and turns it `view.turn` radians about its upright axis (+ faces it to the screen's right). Only
   * the particles move: the background fills the canvas wherever the shape is. As `view.presence`
   * falls from 1 the particles fade; at 0 they aren't drawn at all — the background alone — and
   * hold still till they're back. As `view.land` rises to 1 it shrinks to its landing size (LAND)
   * and comes down onto its platform (updateLanding). `view.drop` sets it that share of the box's
   * height below the middle (above, negative) — for a section that wants it level with something of its own.
   */
  updateView() {
    if (!this.box) return;
    const { width, height, fullHeight, canvasHeight } = this.box;
    const { left = 0, width: share = 1, scale = 1, turn = 0, presence = 1, land = 0, drop = 0 } = this.view;

    this.points.visible = presence > 0;
    this.material.uniforms.uPresence.value = MathUtils.clamp(presence, 0, 1);

    // How far into a landing (LAND, with the page's changes), if the page has one under way — in
    // the clone's links room (LAND.room), the particles are kept inside its forcefield
    const target = land > 0 ? this.view.landTarget?.getBoundingClientRect() : null;
    const landing = target ? Math.min(land, 1) : 0;
    const fit = this.landFit;
    this.simulation.uniforms.uContain.value = target && fit.room ? 1 : 0;

    // Turned whole — and leaning to face the mouse — particles and all, so it stays crisp; the
    // simulation reads the turn from matrixWorld
    const leanX = this.lean.x * MathUtils.lerp(1, fit.steady, landing) + fit.tilt * landing;
    this.points.rotation.set(leanX, turn + this.lean.y, 0, "YXZ");
    // Turning round into the next shape (FLIP), about its own upright axis — its platform keeps to the rest
    this.baseQuaternion.copy(this.points.quaternion);
    if (this.flip) this.points.quaternion.multiply(this.flipQuaternion.setFromAxisAngle(upAxis, this.flip));
    this.points.updateMatrixWorld();

    // A share of the box's height, or of the part's width when that's narrower — on the way to a
    // landing, eased geometrically towards its size there
    this.pixelsPerUnit = Math.min(FRAME.heightShare * height * scale, FRAME.widthShare * share * width) / SHAPE_SIZE;
    if (target) {
      const landShare = width >= DETAIL.minWidth ? fit.width : fit.phoneWidth;
      const landed = Math.min(landShare * target.width, fit.height * target.height) / SHAPE_SIZE;
      this.pixelsPerUnit *= (landed / this.pixelsPerUnit) ** landing;
    }
    // The lens — opening on to `wide` as view.wide goes to 1 — and the beads kept the size they'd be
    // through the footer's (a bead's size falls with distance)
    const lens = MathUtils.lerp(IGLOO.fov, fit.fov, landing);
    const widen = fit.wide ? MathUtils.clamp(this.view.wide ?? 0, 0, 1) : 0;
    const fov = MathUtils.lerp(lens, fit.wide ?? lens, widen);
    const zoom = Math.tan(MathUtils.degToRad(IGLOO.fov / 2)) / Math.tan(MathUtils.degToRad(fov / 2));
    this.camera.fov = fov;
    this.material.uniforms.uSize.value = this.pointSize * zoom;
    // Receding, the camera doesn't close in for the wider lens — it pulls back instead
    const recede = fit.recede ?? 0;
    const framed = recede ? lens : fov;
    this.distance =
      (fullHeight / this.pixelsPerUnit / 2 / Math.tan(MathUtils.degToRad(framed / 2))) * (1 + recede * widen);
    // Pulling away as the clone's camera does out of its links room: backed off, and tilted down (updateCamera)
    const pull = fit.pull && this.view.pull > 0 ? pullAway(this.view.pull, this.view.pullTo) : null;
    if (pull) this.distance *= pull.distance;
    this.tilt = (pull?.tilt ?? 0) * fit.pullTilt;

    // Sliding the visible window the other way puts the shape at the part's centre — and, landing,
    // down to where it rides its platform
    this.offset = (left + share / 2 - 0.5) * width;
    this.updateLanding(target);
    this.rise += drop * height;
    this.camera.aspect = width / fullHeight;
    this.camera.setViewOffset(width, fullHeight, -this.offset, -this.rise, width, canvasHeight);
  }

  /**
   * A landing, as the page scrolls (`target`: view.landTarget's box, while view.land is above 0):
   * the shape waits in the middle of the screen while its platform comes up from below with the
   * target, and once it's there, rides it — `rise` px down from the middle, up and away with the
   * target. Landed, the shape's centre is LAND.at of the way down the target. The platform stands
   * under the shape's foot, turned and leaning with it, as far below that as it still has to come.
   */
  updateLanding(target) {
    const { platform, room } = this;
    this.rise = 0;
    if (platform) platform.mesh.visible = false;
    if (room) room.group.visible = false;
    if (!target) {
      this.landed = null;
      return;
    }

    const { fullHeight, canvasHeight } = this.box;
    const fit = this.landFit;
    // The foot, turned and leaning with the shape, and how far below the centre it shows (at its
    // depth) — a spinning shape's on its upright axis, which it turns about; in the clone's links
    // room, the room's floor under the shape's middle, as the clone has it (WALLS.floor)
    const foot = this.footWorld.copy(this.foot);
    if (this.view.spin) foot.x = 0;
    if (fit.room) foot.set(0, WALLS.floor, 0);
    foot.applyQuaternion(this.baseQuaternion);
    const perspective = this.distance / (this.distance + foot.z);
    const footDown = -foot.y * this.pixelsPerUnit * perspective;
    // The gap between the foot and the podium's top, should the shape float over it (model units)
    const gap = fit.room ? 0 : fit.float * SHAPE_SIZE;

    // Where the centre rests on the platform (canvas px), and the middle, where it waits till then
    const rest = target.top - this.renderer.domElement.getBoundingClientRect().top + fit.at * target.height;
    const middle = fullHeight / 2;
    this.rise = (fit.ride ? rest : Math.min(rest, middle)) - middle;
    this.landed = fit.ride || rest <= middle;
    if (!platform) return;

    // Under the foot (and the gap), as far below as it's still to come — screen px into model units at the foot's depth
    const below = (rest - middle - this.rise) / (this.pixelsPerUnit * perspective);
    this.platformPosition.copy(foot).y -= below + gap;

    // Its podium's top on screen: drawn from just below the canvas to well above it (its floor reaches
    // down). A wide floor's far rim (its reach, igloo-floor.js) shows well above its top through a
    // near lens: drawn as soon as that's on screen, or it would pop in under a room already there
    const top = rest + footDown + gap * this.pixelsPerUnit * perspective;
    const rim = this.rimWorld
      .set(0, 0, (platform.reach ?? 0) * platform.radius * fit.podium)
      .applyQuaternion(this.baseQuaternion)
      .add(this.platformPosition);
    const rimTop = middle + this.rise - rim.y * this.pixelsPerUnit * (this.distance / (this.distance + rim.z));
    const presence = MathUtils.clamp(this.view.presence ?? 1, 0, 1);
    // Gone once the whole target has gone up off the screen: the floor reaches out towards the camera,
    // and its near part would still be drawn over what follows — fine under a covering section, not
    // over a see-through one (an expertise hero's reel)
    const shown = presence > 0 && target.bottom > 0 && top > -0.6 * fullHeight;
    platform.mesh.visible = shown && this.entrance.floor > 0 && Math.min(top, rimTop) < canvasHeight + 2;
    platform.update(this.time, presence * this.entrance.floor);
    platform.mesh.matrix.compose(
      this.platformPosition,
      this.baseQuaternion,
      this.platformScale.setScalar(platform.radius * fit.podium),
    );
    platform.mesh.matrixWorldNeedsUpdate = true;

    // The rest of the room on the floor's top, with it — on screen as soon as any of it is: it rises
    // well above the floor (canvas px are model units at the foot's depth, times pixelsPerUnit)
    if (room) {
      const roomTop = top - room.height * fit.podium * this.pixelsPerUnit * perspective;
      room.group.visible = shown && this.entrance.room > 0 && roomTop < canvasHeight + 2;
      room.group.position.copy(this.platformPosition);
      room.group.quaternion.copy(this.baseQuaternion);
      room.group.scale.setScalar(fit.podium);
      room.update(this.time, presence * this.entrance.room);
    }
  }

  /**
   * LAND, with whatever the page changes for its own landing (view.landing) — and, on a canvas under
   * DETAIL.minWidth, whatever it changes for phones (view.landing.phone)
   */
  get landFit() {
    const { landing } = this.view;
    if (!landing) return LAND;
    const phone = landing.phone && (this.box?.width ?? DETAIL.minWidth) < DETAIL.minWidth;
    return { ...LAND, ...landing, ...(phone ? landing.phone : null) };
  }

  /**
   * The platform (the landing's: brick-platform.js, or igloo-floor.js — and with LAND.room the rest
   * of the clone's links room on it, igloo-room.js), loaded once the page has a landing — at once if
   * it's already under way, else when the browser has a moment after the entrance
   */
  preparePlatform() {
    if (this.platformRequested || !this.view.landTarget) return;
    this.platformRequested = true;
    const load = () => {
      this.cancelPlatformIdle = null;
      const anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
      const fit = this.landFit;
      const loading =
        fit.platform === "floor"
          ? loadIglooFloor({ anisotropy })
          : loadBrickPlatform({ size: SHAPE_SIZE, light: IGLOO.light, anisotropy });
      const roomLoading = fit.room ? loadIglooRoom({ anisotropy }) : Promise.resolve(null);
      return Promise.all([loading, roomLoading]).then(([platform, room]) => {
        if (this.disposed) {
          platform?.dispose();
          room?.dispose();
          return;
        }
        // The room stands on its floor: none without one
        if (!platform) {
          room?.dispose();
          return;
        }
        this.platform = platform;
        // Over Home's sky, the floor's edge fades to black rather than clear, so the stars stay behind it
        if (this.sky && platform.material.uniforms.uSolid) platform.material.uniforms.uSolid.value = 1;
        // Its glow blooms; its bricks hide the particles behind them there too
        platform.mesh.layers.enable(BLOOM_LAYER);
        this.scene.add(platform.mesh);
        if (room) {
          this.room = room;
          // Its light blooms, as everything in the clone's room did
          room.meshes.forEach((mesh) => mesh.layers.enable(BLOOM_LAYER));
          room.group.visible = false;
          this.scene.add(room.group);
        }
        // Their shaders and textures made ready now, in quiet moments — not by the frames that first
        // draw them as they come in (each a long frame of its own, mid-entrance)
        const parts = [platform.mesh, room?.group].filter(Boolean);
        return this.compileAhead(parts).then(() => this.uploadAhead(this.texturesOf(parts)));
      });
    };
    if (this.view.land > 0) this.platformLoading = load();
    else this.platformTimer = window.setTimeout(() => (this.cancelPlatformIdle = whenIdle(load)), 2500);
  }

  /** Landed just now (scrolling on): a ring of light runs out across the floor, and the particles shiver */
  touchDown() {
    this.platform?.land();
    this.shiver(LANDING_SHIVER);
  }

  /**
   * The split, every frame: the page's view.targets ([{ shape, scale, element }] — Other services'
   * cards) and view.split, how far the shape has parted into them (0–1). Each target's group is
   * set where its element is on screen, as far back as makes it the size it would be on a canvas
   * of the element's own (FRAME, times the target's scale) — so its beads, and the pointer's stir,
   * look as they would there too — and the background gives the element the haze it had. The
   * shape only splits once every target's volume is made.
   */
  updateSplit() {
    const targets = (this.view.targets ?? []).slice(0, SPLIT.groups);
    const { uSplit, uSplitCount, uSplitCenters } = this.splitUniforms;
    const background = this.background.material.uniforms;
    background.uBlackout.value = MathUtils.clamp(this.view.blackout ?? 0, 0, 1);
    if (!targets.length || !this.box) {
      uSplitCount.value = 0;
      background.uSplitRectCount.value = 0;
      return;
    }

    const canvas = this.renderer.domElement.getBoundingClientRect();
    const { width, fullHeight } = this.box;
    // The shape's centre on screen, and its size there
    const originX = canvas.left + width / 2 + this.offset;
    const originY = canvas.top + fullHeight / 2 + this.rise;
    const shapePixels = SHAPE_SIZE * this.pixelsPerUnit;
    // Offsets go in the shape's own frame, which may be turned and leaning: each group stays at its
    // element and leans there, about its own centre
    this.unturn.copy(this.points.quaternion).invert();
    let near = false;

    targets.forEach((target, index) => {
      const rect = target.element.getBoundingClientRect();
      near ||= rect.top < window.innerHeight * 2.5;
      const size = Math.min(FRAME.heightShare * rect.height * (target.scale ?? 1), FRAME.widthShare * rect.width);
      // How many times farther away than the shape the group sits, and its pixels per model unit there
      const depth = shapePixels / Math.max(size, 1);
      const unit = this.pixelsPerUnit / depth;
      // Screen right is the model's −x, screen down its −y; the camera looks along +z
      const x = -(rect.left + rect.width / 2 - originX) / unit;
      const y = -(rect.top + rect.height / 2 - originY) / unit;
      const z = this.distance * (depth - 1);
      uSplitCenters.value[index].set(x, y, z).applyQuaternion(this.unturn);
      background.uSplitRects.value[index].set(
        rect.left - canvas.left,
        canvas.bottom - rect.bottom,
        rect.right - canvas.left,
        canvas.bottom - rect.top,
      );
    });
    background.uSplitRectCount.value = targets.length;
    this.splitRadius ??= parseFloat(getComputedStyle(targets[0].element).borderTopLeftRadius) || 0;
    background.uSplitRadius.value = this.splitRadius;

    // Coming up already: make the volumes now rather than wait
    if (near) this.makeSplitVolumes();
    const ready = targets.every((target) => this.splitVolumes.has(target.shape));
    if (ready) {
      targets.forEach((target, index) => {
        const volume = this.splitVolumes.get(target.shape);
        this.simulation.uniforms[`tSplit${index}`].value = volume.field;
        this.material.uniforms[`tToneSplit${index}`].value = volume.tone;
      });
    }
    uSplitCount.value = ready ? targets.length : 0;
    uSplit.value = ready ? MathUtils.clamp(this.view.split ?? 0, 0, 1) : 0;
  }

  /**
   * Turns into another shape (ParticleVolume's morph) — the page having gone `direction` (1 on, −1
   * back; else by its order) — updateShape() takes it up on the next frame
   */
  morph(name, direction) {
    this.view.shape = name;
    if (direction) this.view.direction = direction;
  }

  /**
   * Bakes the page's other shapes (view.shapes), one after another, off the page's thread
   * (bakeVoxelVolume) — so nothing on the page, the Home hero's intro say, stalls while they bake
   */
  makeShapeVolumes() {
    if (this.disposed || this.bakingShape) return;
    const name = (this.view.shapes ?? []).find((candidate) => shapes[candidate] && !this.shapeVolumes.has(candidate));
    if (!name) return;
    this.bakingShape = true;
    bakeVoxelVolume(shapes[name], { resolution: this.detail.volume, fill: IGLOO.volumeFill })
      // Up to the GPU a few slices a frame, so the switch to it doesn't upload it all at once
      .then(async (volume) => {
        await this.uploadVolume(volume);
        return volume;
      })
      .then((volume) => {
        this.bakingShape = false;
        // Gone, or a switch couldn't wait and baked it on the spot meanwhile
        if (this.disposed || this.shapeVolumes.has(name)) return volume.dispose();
        this.shapeVolumes.set(name, volume);
        this.makeShapeVolumes();
        return undefined;
      });
  }

  /**
   * Another shape, when the page asks (view.shape): the simulation pulls the particles onto its
   * volume while a burst of noise scatters them (SWITCH) — or the footer's own change of link
   * (view.switch "igloo": ENTRY) — or the shape turns round into it (view.switch "flip": FLIP) — or,
   * with reduced motion, they're settled straight onto it. Asked again while it's turning round, it
   * becomes the latest shape asked for. Returns whether it changed.
   */
  updateShape() {
    const name = this.view.shape;
    if (!name || name === this.shapeName || !shapes[name] || this.flipping) return false;
    if (this.view.switch === "igloo") {
      this.becomeShape(name, 0);
      this.burst(ENTRY.noise, ENTRY.duration, 1);
      if (!this.still) this.simulation.uniforms.uRotation.value = ENTRY.reset;
      // The particles' sound swells with it (ROOM_SOUND)
      this.roomSound.target += ROOM_SOUND.change;
      return true;
    }
    if (this.view.switch !== "flip" || this.still) {
      this.becomeShape(name, SWITCH.noise);
      return true;
    }
    this.flipping = gsap
      .timeline({ onComplete: () => (this.flipping = null) })
      .to(this, { flip: -Math.PI / 2, duration: FLIP.half, ease: "power2.in" })
      .call(() => this.becomeShape(this.view.shape, FLIP.noise))
      .fromTo(
        this,
        { flip: Math.PI / 2 },
        { flip: 0, duration: FLIP.half, ease: "power2.out", immediateRender: false },
      );
    return true;
  }

  /**
   * Becomes `name`, its particles given a burst of `noise` to gather by (none: the caller gives
   * its own). It stands where the first shape stood: the shape moves so its foot meets the first
   * one's — a spinning shape only up or down, on the axis it turns about; in the clone's links room
   * not at all, every shape centred as the clone's were — so a landing platform (placed under that
   * foot) stays put as the shapes change; and that stirs, as the Igloo's floor did when its link
   * changed, on or back: the way the page says it went (view.direction — past the last shape and
   * round to the first is still on), or by the page's order.
   */
  becomeShape(name, noise) {
    if (!shapes[name] || name === this.shapeName) return;
    let volume = this.shapeVolumes.get(name);
    if (!volume) {
      volume = createVoxelVolume(shapes[name], { resolution: this.detail.volume, fill: IGLOO.volumeFill });
      this.shapeVolumes.set(name, volume);
    }
    // The page's order: the first shape, then its others
    const [first] = this.shapeVolumes.keys();
    const order = [first, ...(this.view.shapes ?? [])];
    const direction = this.view.direction ?? (order.indexOf(name) >= order.indexOf(this.shapeName) ? 1 : -1);
    if (!this.still) this.platform?.turn?.(direction);
    this.shapeName = name;
    this.simulation.uniforms.tVolume.value = volume.field;
    this.material.uniforms.tTone.value = volume.tone;
    const foot = footOf(shapes[name]);
    const centred = this.view.land > 0 && this.landFit.room;
    const stand = {
      x: this.view.spin || centred ? 0 : this.foot.x - foot.x,
      y: centred ? 0 : this.foot.y - foot.y,
    };
    if (this.still) this.points.position.set(stand.x, stand.y, 0);
    else
      gsap.to(this.points.position, {
        ...stand,
        duration: SWITCH.duration * 0.7,
        ease: "power2.inOut",
        overwrite: true,
      });
    if (noise > 0) this.burst(noise, SWITCH.duration);
  }

  /**
   * A burst of noise through the particles: `strength` of the footer's, calming over `duration` s
   * (power2.inOut) — scaled by MOTION as all their motion is, or by `motion` (the footer's change of
   * link moves them as much as the footer's did: 1). None with reduced motion.
   */
  burst(strength, duration, motion = MOTION) {
    if (this.still) return;
    const { uAdditionalNoise, uBurstMotion } = this.simulation.uniforms;
    uBurstMotion.value = motion;
    gsap.fromTo(
      uAdditionalNoise,
      { value: strength },
      {
        value: 0,
        duration,
        ease: "power2.inOut",
        overwrite: true,
        onComplete: () => (uBurstMotion.value = MOTION),
      },
    );
  }

  /** Makes the targets' volumes, one after another, off the page's thread (bakeVoxelVolume) */
  makeSplitVolumes() {
    if (this.disposed || this.bakingSplit) return;
    const shape = (this.view.targets ?? []).map((target) => target.shape).find((name) => !this.splitVolumes.has(name));
    if (!shape) return;
    this.bakingSplit = true;
    bakeVoxelVolume(shapes[shape] ?? shapes.gear, { resolution: this.detail.volume, fill: IGLOO.volumeFill })
      // Up to the GPU a few slices a frame before the split draws with it
      .then(async (volume) => {
        await this.uploadVolume(volume);
        return volume;
      })
      .then((volume) => {
        this.bakingSplit = false;
        if (this.disposed || this.splitVolumes.has(shape)) return volume.dispose();
        this.splitVolumes.set(shape, volume);
        this.makeSplitVolumes();
        return undefined;
      });
  }

  /**
   * The entrance, gentler than the footer's (INTRO), about 3 seconds: the particles fade in with a
   * soft white glow and drift onto the shape, its pull growing as they go, then settle into its
   * shading — and from then on the pointer can stir them. The swirl calms well before the end, so
   * they've landed by then.
   */
  /**
   * The entrance now — or, while the page holds it (view.holdIntro: its hero heading is on) or the
   * visitor is still at the loading screen, once that's over (tick)
   */
  startIntro() {
    if (this.view.holdIntro || !this.entered) this.introWaiting = true;
    else this.playIntro();
  }

  /**
   * No entrance (view.formed — Home's What we do, which the ice cut out of the hero reveals): the
   * shape is all there the first time it's drawn, as the entrance leaves it, its particles settled
   * on it ahead (settle: behind Home's cover as it warms up, else as it first comes on screen)
   */
  formAhead() {
    const { uVisible, uAlpha, uInitialGlow } = this.material.uniforms;
    const { uShowNoise, uInteractForce, uGather } = this.simulation.uniforms;
    uVisible.value = 1;
    uAlpha.value = 1;
    uInitialGlow.value = 0;
    uShowNoise.value = 0;
    uInteractForce.value = 1;
    uGather.value = 1;
    this.unsettled = true;
  }

  /**
   * The particles onto the shape at once: SETTLE_FRAMES steps of their simulation — the view as it
   * stands (never updateCamera here: it would hide what warm() shows for its frame ahead)
   */
  settle() {
    this.unsettled = false;
    for (let i = 0; i < SETTLE_FRAMES; i++) this.simulate(1);
  }

  playIntro() {
    const { uVisible, uAlpha, uInitialGlow } = this.material.uniforms;
    const { uShowNoise, uInteractForce, uGather } = this.simulation.uniforms;
    // Landed from the start (an expertise hero: the room is up at once), the shape isn't kept waiting
    const landing = this.view.land > 0;
    const { delay, fadeIn } = landing ? INTRO.landing : INTRO;
    // The room after the shape (tick → bringRoom) — or, no landing here, any later one's floor as it is
    if (landing) this.roomAt = this.time + delay + INTRO.landing.room;
    else this.entrance.floor = this.entrance.room = 1;
    gsap
      .timeline({ delay })
      .set(uVisible, { value: 1 }, 0)
      .fromTo(uAlpha, { value: 0 }, { value: 1, duration: fadeIn, ease: "power2.inOut" }, 0)
      .fromTo(uGather, { value: INTRO.gather }, { value: 1, duration: INTRO.settle, ease: "power1.inOut" }, 0)
      .fromTo(uShowNoise, { value: 1 }, { value: 0, duration: 1, ease: "power1.inOut" }, 0.8)
      .fromTo(uInitialGlow, { value: INTRO.glow }, { value: 0, duration: 0.8, ease: "power1.inOut" }, 1.6)
      .fromTo(uInteractForce, { value: 0 }, { value: 1, duration: 0.6, ease: "power1.inOut" }, 2.2);
  }

  /**
   * The landing's floor and room come in, the shape there (INTRO.landing): the floor opens from its
   * middle out, its pieces stirring as on a landing, then the forcefield and the ring come up round the shape
   */
  bringRoom() {
    const { floor, gap, walls } = INTRO.landing;
    this.platform?.land();
    gsap
      .timeline()
      .to(this.entrance, { floor: 1, duration: floor, ease: "power2.out" }, 0)
      .to(this.entrance, { room: 1, duration: walls, ease: "power2.inOut" }, gap);
  }

  /** Reduced motion: settle the particles on the shape, face on, and draw them — and the background — once */
  showStill() {
    this.still = true;
    this.material.uniforms.uVisible.value = 1;
    this.material.uniforms.uAlpha.value = 1;
    this.material.uniforms.uInitialGlow.value = 0;
    this.simulation.uniforms.uShowNoise.value = 0;
    this.simulation.uniforms.uInteractForce.value = 0;
    this.updateCamera();
    for (let i = 0; i < SETTLE_FRAMES; i++) this.simulate(1);
    this.render();
    // Once more when SMAA's lookup images (loaded on their own) are in
    gsap.delayedCall(0.5, () => this.render());

    // The page can still move the shape: then it's drawn once more, where it now sits — one step
    // of the simulation relights it for its new turn. Landing, it moves with the page's scroll too
    let drawn = "";
    const redrawMoved = () => {
      if (this.view.off) return;
      this.preparePlatform();
      // Another shape: settled straight onto it
      if (this.updateShape()) {
        this.updateCamera();
        for (let i = 0; i < SETTLE_FRAMES; i++) this.simulate(1);
      }
      const { left, width, scale, turn, presence, land = 0, drop = 0, landTarget } = this.view;
      const landAt = land > 0 && landTarget ? Math.round(landTarget.getBoundingClientRect().top) : 0;
      // (Home's sky: whenever it changes — the hero's still turning it, the page holding it back)
      const sky = this.sky ? skyVersion() : 0;
      const place = `${left} ${width} ${scale} ${turn} ${presence} ${land} ${landAt} ${Boolean(this.platform)} ${this.shapeName} ${this.view.cut} ${this.view.cutOut} ${this.view.pull} ${this.view.headAt} ${this.view.footAt} ${sky}`;
      if (place === drawn) return;
      drawn = place;
      this.updateCamera();
      if (this.points.visible) this.simulate(1);
      this.render();
    };
    gsap.ticker.add(redrawMoved);
    return () => {
      this.still = false;
      gsap.ticker.remove(redrawMoved);
    };
  }

  /** A click: the burst of noise the footer's particles gave when it switched links — `strength` of it */
  shiver(strength = 1) {
    this.burst(strength, 0.5);
  }

  tick(_time, deltaTime) {
    // Its shaders still compiling ahead, its textures going up (warmSteps): nothing drawn yet (a few
    // frames — the page's background shows), else that first frame does it all on the spot, a stall
    // of half a second (the loading screen frozen, or the page, opened from the menu)
    if (!this.simulationReady) return;
    // Switched off by the page (ParticleStage, phones past the hero): nothing simulated or drawn at all
    if (this.view.off) {
      if (this.view.sound) siteSound.setLevel("particles", 0);
      return;
    }
    // Off screen, or covered (the page sets view.hidden, or says so through cover.js), nothing is
    // simulated or drawn — which cover.js passes on (Home's sky going on alone isn't drawing to stall)
    const covered = backdropCovered();
    const drawing = this.visible && !this.view.hidden && !covered;
    setBackdropDrawing(this, drawing && (!this.sky || (this.view.presence ?? 1) > 0));
    // Home's sky turns on — its stars twinkling, wheeling, shooting — wherever the page is
    if (this.sky) this.skyTime += Math.min(deltaTime, 100) / 1000;
    if (!drawing) {
      // Its particles unseen, their sound falls silent
      if (this.view.sound) siteSound.setLevel("particles", 0);
      // Hidden by the page (Home, past What we do) with the shape still in its last frame: the night
      // alone, once — the vacant spaces between the sections further down show it. Home's sky, every
      // frame: it's behind every section
      if (this.visible && !covered && (this.sky || (this.view.hidden && !this.nightOnly))) this.renderNight();
      return;
    }
    // In 60fps frames, capped (as the Igloo engine's) so a long pause doesn't fling the particles
    const ratio = Math.min(deltaTime / (1000 / 60), 5);
    this.time += deltaTime / 1000;
    this.preparePlatform();
    this.updateShape();
    // The footer's own turn (view.spin), kept within one turn so the shader's angle stays precise
    if (this.view.spin) {
      const { uRotation } = this.simulation.uniforms;
      uRotation.value = (uRotation.value - Math.min(deltaTime, 100) * ENTRY.spin) % (Math.PI * 2);
    }
    this.updateLean(deltaTime / 1000);
    this.updateCamera();
    this.updateSplit();
    this.updateShimmer(deltaTime / 1000);
    this.updateRoomSound();
    // Just come down onto the platform (it was coming up a moment ago)
    if (this.landed && this.wasLanded === false && this.platform?.mesh.visible) this.touchDown();
    this.wasLanded = this.landed;
    // The page's heading has gone, the visitor is in: the entrance can start
    if (this.introWaiting && !this.view.holdIntro && this.entered) {
      this.introWaiting = false;
      this.playIntro();
    }
    // The shape's there, and its floor is loaded: its room comes in
    if (this.roomAt !== null && this.platform && this.time >= this.roomAt) {
      this.roomAt = null;
      this.bringRoom();
    }
    // Particles away (view.presence 0), or waiting for their entrance: the background drifts on
    // alone, nothing else is simulated — so the shape still forms when they come
    if (this.points.visible && !this.introWaiting) {
      if (this.unsettled) this.settle();
      this.fluid.step(this.time, ratio, this.aspect);
      this.simulate(ratio);
    }
    this.render(deltaTime / 1000);
    if (this.points.visible) this.watchPace(deltaTime);
  }

  /**
   * The pointer moved (`event`, over the canvas's box `rect`): whether it's over the shape, for its
   * particles' sound (ROOM_SOUND), and where — only when it moves, as the clone's hits did, so the
   * page scrolling the shape under a still pointer isn't a move
   */
  trackRoomSound(event, rect) {
    if (!this.view.sound || !this.box) return;
    const sound = this.roomSound;
    const x = (event.clientX - (rect.left + this.box.width / 2 + this.offset)) / this.pixelsPerUnit;
    const y = (event.clientY - (rect.top + this.box.fullHeight / 2 + this.rise)) / this.pixelsPerUnit;
    const over = Math.hypot(x, y) <= ROOM_SOUND.radius;
    if (over && !sound.over) sound.hovered = true;
    sound.over = over;
    if (over) sound.at.set(x, y);
  }

  /** The particles' sound, each frame drawn (ROOM_SOUND: the clone's ParticlesSoundControl, line for line) */
  updateRoomSound() {
    if (!this.view.sound) return;
    const sound = this.roomSound;
    if (this.time - sound.tickAt < ROOM_SOUND.tick) return;
    sound.tickAt = this.time;
    const strength = MathUtils.clamp(this.view.soundStrength ?? 0, 0, 1);
    let distance = sound.at.distanceTo(sound.last);
    const sinceMove = this.time - sound.movedAt;
    if (distance > 0) sound.movedAt = this.time;
    if (sinceMove > ROOM_SOUND.rest || sound.hovered || distance > ROOM_SOUND.jump) {
      sound.last.copy(sound.at);
      distance = 0;
    }
    sound.hovered = false;
    sound.target = MathUtils.clamp((sound.target + distance * ROOM_SOUND.gain) * ROOM_SOUND.decay, 0, strength);
    sound.swell = MathUtils.clamp(MathUtils.lerp(sound.swell, sound.target, ROOM_SOUND.follow), 0, strength);
    sound.last.copy(sound.at);
    siteSound.setLevel("particles", ROOM_SOUND.base * strength + sound.swell * ROOM_SOUND.swell);
  }

  /** The wander, eased between all of it (the pointer stirring, STIR.hold) and view.calm's share (still) */
  updateShimmer(seconds) {
    const stirred = this.time - this.stirredAt < STIR.hold;
    const target = stirred ? 1 : (this.view.calm ?? 1);
    this.shimmer += (target - this.shimmer) * (1 - Math.exp(-seconds / (STIR.ease / 4)));
    this.simulation.uniforms.uShimmer.value = SHIMMER * this.shimmer;
  }

  /**
   * The shape's lean towards the mouse (TILT), eased: as far as the mouse is from the shape's centre
   * — its share of half the screen, either way — turning to face it, and back to face on once the
   * mouse leaves the page. The page's own turn (view.turn) comes on top, in updateView.
   */
  updateLean(seconds) {
    if (!this.box) return;
    let aimX = 0;
    let aimY = 0;
    if (this.mouse) {
      const canvas = this.renderer.domElement.getBoundingClientRect();
      const { width, fullHeight } = this.box;
      aimX = MathUtils.clamp((this.mouse.x - (canvas.left + width / 2 + this.offset)) / (width / 2), -1, 1);
      aimY = MathUtils.clamp((canvas.top + fullHeight / 2 + this.rise - this.mouse.y) / (fullHeight / 2), -1, 1);
    }
    // Facing screen right is a turn about +y, facing up one about +x
    const follow = 1 - Math.exp(-seconds / TILT.catchUp);
    this.lean.x += (aimY * TILT.x - this.lean.x) * follow;
    this.lean.y += (aimX * TILT.y - this.lean.y) * follow;
  }

  /**
   * A fixed camera on the shape's −z side, as in the footer (world −x is screen right). The
   * footer's leaned toward the pointer and drifted; here the shape itself leans to face the mouse
   * (updateLean), and the camera only follows the view, when the page moves the shape.
   */
  updateCamera() {
    this.updateView();
    this.camera.position.set(0, 0, -this.distance);
    this.camera.lookAt(0, 0, 0);
    // Pulling away (LAND.pull), it tilts down where it stands: a turn about its own x-axis, up is positive
    if (this.tilt) this.camera.rotateX(-this.tilt);
    this.camera.updateMatrixWorld();
  }

  simulate(ratio) {
    const { uniforms } = this.simulation;
    const target = this.targets[this.current];
    uniforms.tTexture1.value = this.read.position;
    uniforms.tTexture2.value = this.read.velocity;
    uniforms.tVel.value = this.fluid.texture;
    uniforms.uModelMatrix.value.copy(this.points.matrixWorld);
    uniforms.uViewMatrix.value.copy(this.camera.matrixWorldInverse);
    uniforms.uProjMatrix.value.copy(this.camera.projectionMatrix);
    uniforms.time.value = this.time;
    uniforms.dtRatio.value = ratio;
    this.pass.render(this.renderer, this.simulation, target);

    const [position, velocity] = target.textures;
    this.read = { position, velocity };
    this.material.uniforms.tTexture1.value = position;
    this.material.uniforms.tTexture2.value = velocity;
    this.current = 1 - this.current;

    // The starting cube is only ever read once
    if (this.initial) {
      this.initial.position.dispose();
      this.initial.velocity.dispose();
      this.initial = null;
    }
  }

  /**
   * Home's sky for the frame (page-sky.js: seen as the hero's camera last saw it, climbing up into the
   * stars past it, down again for the closing call) into backgroundTarget, at the full resolution
   */
  drawStars() {
    const { renderer, backgroundTarget: target } = this;
    const view = skyView(target.width / Math.max(1, target.height));
    this.sky.update({
      camera: view,
      time: this.skyTime,
      pixelRatio: renderer.getPixelRatio(),
      width: target.width,
      height: target.height,
      opacity: view.opacity,
    });
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    renderer.render(this.sky.scene, this.sky.camera);
    renderer.setClearColor(0x000000, 0);
  }

  /**
   * The background alone, at half the resolution (see backgroundTarget), stretched over the canvas —
   * or Home's sky, at the full
   */
  renderNight() {
    const { renderer, camera } = this;
    if (this.sky) this.drawStars();
    else {
      renderer.setRenderTarget(this.backgroundTarget);
      renderer.render(this.background, camera);
    }
    renderer.setRenderTarget(null);
    renderer.render(this.backgroundCopyScene, camera);
    this.nightOnly = true;
  }

  render(deltaSeconds = 0) {
    const { renderer, camera, platform } = this;
    this.background.material.uniforms.uTime.value = this.time * DRIFT_SPEED;

    // No particles drawn (view.presence 0), and no platform: the background alone, at half the
    // resolution (see backgroundTarget)
    if (!this.points.visible && !platform?.mesh.visible) {
      this.renderNight();
      return;
    }
    this.nightOnly = false;
    // Home's sky, for the background (and the far side of a crack) to show
    if (this.sky) this.drawStars();

    // A cut under way — in from the hero (view.cut) or out to Clients (view.cutOut): the night alone,
    // for the other side of the crack — at half the resolution, as when it's alone — and the noise
    // moved on for the frame
    if (this.cutPass) {
      const into = this.view.cut ?? 0;
      const out = this.view.cutOut ?? 0;
      const arriving = into > 0 && into < 1;
      const leaving = out > 0 && out < 1;
      // No crack: the room blending into the night at its chapter's top and foot (view.headAt, view.footAt,
      // view.edges) — while either fade is on the screen
      const { edges, headAt = -1, footAt = 2 } = this.view;
      const clipping = !arriving && !leaving && Boolean(edges) && (headAt + edges.head > 0 || footAt - edges.foot < 1);
      this.cutPass.enabled = arriving || leaving || clipping;
      const { uniforms } = this.cutPass.fullscreenMaterial;
      uniforms.uHeadAt.value = headAt;
      uniforms.uFootAt.value = footAt;
      uniforms.uEdges.value.set(clipping ? edges.head : 0, clipping ? edges.foot : 0, edges?.blur ?? 0);
      if (clipping) {
        renderer.getDrawingBufferSize(uniforms.uTexel.value);
        uniforms.uTexel.value.set(1 / uniforms.uTexel.value.x, 1 / uniforms.uTexel.value.y);
      }
      this.iceCut.set(arriving ? into : out, { aspect: this.aspect, second: arriving });
      // Leaving, the crack slants as the clone's does where the page asks (view.leaveSlope: Home's
      // What we do → Clients); coming in, level
      this.iceCut.uniforms.uIceSlope.value = arriving ? SECTION_CUT.slope : (this.view.leaveSlope ?? SECTION_CUT.slope);
      // Black below the chapter's top (screens down it: cutEdge) coming in; all of the far side,
      // leaving — or the night there, where the next section sees through to it (view.cutNight:
      // an expertise hero's cut to its reel)
      const leaveBlack = this.view.cutNight ? 0 : 1;
      // Coming in (Home's hero above, see-through), the night all the way: the gap before the
      // chapter is the night too (the user, 2026-12-11: not black)
      this.cutPass.fullscreenMaterial.uniforms.uBlackBelow.value = arriving || clipping ? 0 : leaveBlack;
      if (this.cutPass.enabled) {
        if (!this.still) this.iceCut.jitter();
        // (Home's sky is already there)
        if (!this.sky) {
          renderer.setRenderTarget(this.backgroundTarget);
          renderer.render(this.background, camera);
        }
      }
    }

    // The particles alone — their white parts glowing most (TONE.bloom) — and a landing platform's
    // glow, for the bloom to glow from
    camera.layers.set(BLOOM_LAYER);
    platform?.setBloomPass(true);
    this.material.uniforms.uBloomPass.value = 1;
    renderer.setRenderTarget(this.bloomSource);
    renderer.clear();
    renderer.render(this.scene, camera);
    this.material.uniforms.uBloomPass.value = 0;
    platform?.setBloomPass(false);
    camera.layers.set(0);

    this.composer.render(deltaSeconds);
  }

  dispose() {
    this.disposed = true;
    setBackdropDrawing(this, false);
    if (this.view.sound) siteSound.setLevel("particles", 0);
    window.clearTimeout(this.splitTimer);
    window.clearTimeout(this.platformTimer);
    window.clearTimeout(this.shapeTimer);
    this.cancelPlatformIdle?.();
    this.platform?.dispose();
    this.room?.dispose();
    this.splitVolumes.forEach((volume) => volume.dispose());
    this.shapeVolumes.forEach((volume) => volume !== this.volume && volume.dispose());
    if (this.draft !== this.volume) this.draft?.dispose();
    this.motion.revert();
    gsap.ticker.remove(this.tick);
    this.flipping?.kill();
    gsap.killTweensOf([this.simulation.uniforms.uAdditionalNoise, this.points.position, this.entrance]);
    this.surface.removeEventListener("pointermove", this.onPointerMove);
    this.surface.removeEventListener("click", this.onClick);
    window.removeEventListener("pointermove", this.onAim);
    document.documentElement.removeEventListener("pointerleave", this.onAimAway);
    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();

    this.composer.dispose();
    this.iceCut?.dispose();
    this.sky?.dispose();
    this.bloomSource.dispose();
    this.backgroundTarget.dispose();
    this.fluid.dispose();
    this.pass.dispose();
    this.targets.forEach((target) => target.dispose());
    [this.initial?.position, this.initial?.velocity, this.origin, this.volume].forEach((resource) =>
      resource?.dispose(),
    );
    [this.points, this.background, this.backgroundCopy].forEach(({ geometry, material }) => {
      geometry.dispose();
      material.dispose();
    });
    this.simulation.dispose();
    this.renderer.dispose();
    // Free the GPU context now rather than whenever the browser gets to it
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}

/**
 * Ahead of a page that stands its shape in the room (the menu, as its expertise pages fold open):
 * the room's files fetched and the baking worker started, so the page's stage has them the moment it's built
 */
export function warmParticleVolume() {
  preloadIglooFloor();
  preloadIglooRoom();
  warmBaker();
}

/** Starts a particle shape in `host` (an element that fills its section) — null without WebGL 2 */
export function createParticleVolume(host, options) {
  try {
    return new ParticleVolume(host, options);
  } catch (error) {
    console.warn("ParticleVolume could not start:", error);
    return null;
  }
}
