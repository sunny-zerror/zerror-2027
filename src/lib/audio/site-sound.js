/*
 * The site's sound — the IGLOO clone's own (igloo.inc's audio, in public/audio/igloo/: its music,
 * its wind, the igloo's hum and its UI cues), played as the clone's SiteAudio and AudioController
 * play them: the music under every page at 0.2; on Home's hero the wind at 0.4 while the planet is
 * there, the igloo's hum at 0.5 while the pointer pushes the gate's bricks, and the short blip at
 * 0.3 as each idea comes up beside the halves — and its manifesto's cue at 0.3 as the hero's words
 * scramble in, the short blip as they go; in What we do the clone's links room — its
 * particles' sound, low while the room's in view and swelling as the pointer moves over them or the
 * service changes, and its cues at 0.3: its long blip as the service changes, its logo tick on an
 * arrow; everything fading in and out over the clone's 0.35 s.
 *
 * These are Igloo Inc.'s recordings: before the site goes live Zerror needs their permission to use
 * them, or other files in their place — change SOUNDS (each file as .ogg, with an .m4a beside it
 * for browsers that can't decode Ogg Opus).
 *
 * Off until the visitor enters the site — the loading screen's Enter the experience button turns it on
 * (Loader; the user, 2026-12-12) — as browsers only let sound start from a click or a key, and
 * nothing is downloaded until then. SoundToggle turns it off and on again; a new visit starts over,
 * off till its own press. It fades out while the tab is hidden.
 *
 *   siteSound.setOn(true | false)       the toggle
 *   siteSound.subscribe(listener)       for the toggle's state; siteSound.on
 *   siteSound.setLevel("wind" | "hum" | "particles", 0–1)
 *   siteSound.play("point" | "manifesto" | "switch" | "arrow" | "click")   a cue, once (nothing while the sound's off)
 *
 * Every click on something clickable (CLICKABLE) plays "click" by itself — one listener for the page
 */

/**
 * The sounds: the file (without its extension), its volume (the clone's), and how fast its level
 * follows (seconds — the hum as the clone eases its igloo volume, 0.1 a frame)
 */
const SOUNDS = {
  music: { file: "/audio/igloo/music", volume: 0.2, follow: 0.35 },
  wind: { file: "/audio/igloo/wind", volume: 0.4, follow: 0.1 },
  hum: { file: "/audio/igloo/igloo", volume: 0.5, follow: 0.16 },
  // What we do's particles, as the clone's links room plays them: its level is the clone's own
  // volume for them (particle-volume.js ROOM_SOUND), set straight away as the clone sets it
  particles: { file: "/audio/igloo/particles", volume: 1, follow: 0.01 },
};

/**
 * The cues, each played once as something happens: the file, its volume (the clone's), and the
 * least time between two plays (seconds — a few points coming up together blip one after another)
 */
const CUES = {
  point: { file: "/audio/igloo/ui-short", volume: 0.3, gap: 0.08 },
  // Home's hero words scrambling in (text-scramble.js), as the clone's manifesto plays it
  manifesto: { file: "/audio/igloo/manifesto", volume: 0.3, gap: 0.08 },
  // Home's What we do, as the clone's links room: a change of service, and the pointer on an arrow
  switch: { file: "/audio/igloo/ui-long", volume: 0.3, gap: 0.08 },
  arrow: { file: "/audio/igloo/logo", volume: 0.3, gap: 0.08 },
  // Any click on the page's links, buttons and controls (the user, 2026-12-09)
  click: { file: "/audio/igloo/ui-short", volume: 0.3, gap: 0.05 },
};

/** What counts as clickable for the click cue; `data-no-click-sound` on an element (or around it) keeps it quiet */
const CLICKABLE =
  'a[href], button, [role="button"], [role="tab"], [role="link"], summary, label, select, input:is([type="submit"], [type="button"], [type="checkbox"], [type="radio"], [type="reset"])';

/** The master's fade (the clone's setTargetAtTime time constant, seconds) */
const FADE = 0.35;

/** The formats to try, the one this browser says it plays first */
function formats() {
  const opus = typeof Audio !== "undefined" && new Audio().canPlayType('audio/ogg; codecs="opus"');
  return opus ? ["ogg", "m4a"] : ["m4a", "ogg"];
}

class SiteSound {
  on = false;
  context = null;
  master = null;
  gains = {};
  levels = { music: 1, wind: 0, hum: 0, particles: 0 };
  cues = {};
  cueLoads = {};
  played = {};
  listeners = new Set();

  constructor() {
    if (typeof window === "undefined") return;
    // Every visit opens with the sound off (the user, 2026-12-09) — entering the site turns it on (Loader), the toggle off and on
    document.addEventListener("visibilitychange", () => this.onVisibility());
    // A click on anything clickable clicks (play() stays quiet while the sound's off)
    document.addEventListener(
      "click",
      (event) => {
        const target = event.target instanceof Element ? event.target : null;
        if (!target?.closest(CLICKABLE) || target.closest("[data-no-click-sound], :disabled")) return;
        this.play("click");
      },
      true,
    );
  }

  subscribe = (listener) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  setOn(on) {
    this.on = on;
    if (on) this.start();
    else this.fadeTo(0, true);
    this.listeners.forEach((listener) => listener());
  }

  /** A sound's level, 0–1 (the hero's wind and the bricks' hum) — kept until the sound starts */
  setLevel(name, value) {
    const level = Math.min(1, Math.max(0, value));
    if (level === this.levels[name]) return;
    this.levels[name] = level;
    const gain = this.gains[name];
    if (gain) gain.gain.setTargetAtTime(SOUNDS[name].volume * level, this.context.currentTime, SOUNDS[name].follow);
  }

  /** A cue (CUES), once — only with the sound on and playing, and not again too soon */
  play(name) {
    const cue = CUES[name];
    const buffer = this.cues[name];
    if (!cue || !buffer || !this.on || this.context?.state !== "running" || document.hidden) return;
    const now = this.context.currentTime;
    if (now - (this.played[name] ?? -Infinity) < cue.gap) return;
    this.played[name] = now;
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const gain = this.context.createGain();
    gain.gain.value = cue.volume;
    source.connect(gain).connect(this.master);
    source.start();
  }

  start() {
    if (!this.context) this.build();
    if (!this.context) return;
    this.context.resume().catch(() => {});
    this.fadeTo(1);
  }

  /** The master towards `volume`, then — fading out for good — the context rests */
  fadeTo(volume, rest = false) {
    if (!this.context) return;
    const now = this.context.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(volume, now, FADE);
    clearTimeout(this.restTimer);
    if (rest) this.restTimer = setTimeout(() => !this.on && this.context.suspend().catch(() => {}), FADE * 4000);
  }

  onVisibility() {
    if (!this.on || !this.context) return;
    if (document.hidden) this.fadeTo(0);
    else this.start();
  }

  /** The graph: each sound's loop through its own gain into the master — each loaded as it comes — and the cues, ready to play */
  build() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const context = new AudioContext();
    this.context = context;
    this.master = context.createGain();
    this.master.gain.value = 0;
    this.master.connect(context.destination);
    for (const [name, sound] of Object.entries(SOUNDS)) {
      const gain = context.createGain();
      gain.gain.value = sound.volume * this.levels[name];
      gain.connect(this.master);
      this.gains[name] = gain;
      this.load(sound.file).then((buffer) => {
        if (!buffer) return;
        const loop = context.createBufferSource();
        loop.buffer = buffer;
        loop.loop = true;
        loop.connect(gain);
        loop.start();
      });
    }
    for (const [name, cue] of Object.entries(CUES)) {
      this.cueLoads[name] = this.load(cue.file).then((buffer) => {
        if (buffer) this.cues[name] = buffer;
      });
    }
  }

  /** Resolves once a cue can play — at once if the sound's off (it won't play anyway) or it's in */
  cueReady(name) {
    return (this.on && this.cueLoads[name]) || Promise.resolve();
  }

  /** A sound's file, decoded — the format this browser plays first, the other if that fails */
  async load(file) {
    for (const extension of formats()) {
      try {
        const response = await fetch(`${file}.${extension}`);
        if (!response.ok) continue;
        return await this.context.decodeAudioData(await response.arrayBuffer());
      } catch {
        // Not this format here: the next
      }
    }
    console.warn(`The sound ${file} could not load`);
    return null;
  }
}

/** The one sound of the site */
export const siteSound = new SiteSound();

// Listening in from the console while building: window.__siteSound
if (process.env.NODE_ENV === "development" && typeof window !== "undefined") window.__siteSound = siteSound;
