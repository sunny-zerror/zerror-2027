/*
 * The site's sound — the IGLOO clone's own (igloo.inc's audio, in public/audio/igloo/: its music,
 * its wind, the igloo's hum and its short UI blip), played as the clone's SiteAudio and
 * AudioController play them: the music under every page at 0.2; on Home's hero the wind at 0.4
 * while the planet is there, the igloo's hum at 0.5 while the pointer pushes the gate's bricks,
 * and the blip at 0.3 as each key point comes up on the halves; everything fading in and out over
 * the clone's 0.35 s.
 *
 * These are Igloo Inc.'s recordings: before the site goes live Zerror needs their permission to use
 * them, or other files in their place — change SOUNDS (each file as .ogg, with an .m4a beside it
 * for browsers that can't decode Ogg Opus).
 *
 * Off until the visitor turns it on (SoundToggle) — browsers only let sound start from a click or
 * a key — and nothing is downloaded until then. The choice is remembered; turned on before, it
 * starts again at their first click or key on the next visit. It fades out while the tab is hidden.
 *
 *   siteSound.setOn(true | false)       the toggle
 *   siteSound.subscribe(listener)       for the toggle's state; siteSound.on
 *   siteSound.setLevel("wind" | "hum", 0–1)
 *   siteSound.play("point")             a cue, once (nothing while the sound's off)
 */

/**
 * The sounds: the file (without its extension), its volume (the clone's), and how fast its level
 * follows (seconds — the hum as the clone eases its igloo volume, 0.1 a frame)
 */
const SOUNDS = {
  music: { file: "/audio/igloo/music", volume: 0.2, follow: 0.35 },
  wind: { file: "/audio/igloo/wind", volume: 0.4, follow: 0.1 },
  hum: { file: "/audio/igloo/igloo", volume: 0.5, follow: 0.16 },
};

/**
 * The cues, each played once as something happens: the file, its volume (the clone's), and the
 * least time between two plays (seconds — a few points coming up together blip one after another)
 */
const CUES = {
  point: { file: "/audio/igloo/ui-short", volume: 0.3, gap: 0.08 },
};

/** The master's fade (the clone's setTargetAtTime time constant, seconds) */
const FADE = 0.35;

/** Where the choice is kept */
const STORAGE_KEY = "zerror-sound";

function readChoice() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "on";
  } catch {
    return false;
  }
}

function saveChoice(on) {
  try {
    window.localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
  } catch {
    // Storage blocked: the choice lasts this visit
  }
}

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
  levels = { music: 1, wind: 0, hum: 0 };
  cues = {};
  played = {};
  listeners = new Set();

  constructor() {
    if (typeof window === "undefined") return;
    this.on = readChoice();
    // Turned on before: start again at the first click or key (the only way a browser lets it)
    if (this.on) {
      const start = () => {
        window.removeEventListener("pointerdown", start, true);
        window.removeEventListener("keydown", start, true);
        if (this.on) this.start();
      };
      window.addEventListener("pointerdown", start, true);
      window.addEventListener("keydown", start, true);
    }
    document.addEventListener("visibilitychange", () => this.onVisibility());
  }

  subscribe = (listener) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  setOn(on) {
    this.on = on;
    saveChoice(on);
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
      this.load(cue.file).then((buffer) => {
        if (buffer) this.cues[name] = buffer;
      });
    }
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
