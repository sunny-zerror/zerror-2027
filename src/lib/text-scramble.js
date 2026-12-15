import { gsap } from "@/lib/gsap";

/*
 * The IGLOO clone's text reveal (igloo.inc's manifesto, scenes/igloo/Manifesto.js and
 * ui/IntroMessage.js), on the page's own text: a sweep runs along the text, each character coming
 * in as it passes, and, behind a broader second sweep, each character flicking through the glyphs
 * beside it in the clone's font atlas before it settles on its own. Leaving, the same the other way:
 * a sweep along it, each character flicking through those glyphs and gone.
 *
 * The clone does it in its MSDF shader: a character's weight is its place in the text (0 → 1,
 * spaces counted); it comes in as falloff(weight, margin 0.1, uShow1) passes it and its glyph is
 * shifted floor((1 − falloff(weight, margin 1, uShow2)) × 5.753) cells along its row of the atlas
 * (the UV moved by 0.125 a step — the atlas is 8 cells wide), wrapping round. ATLAS is that atlas
 * (IBMPlexMono-Medium.json, row by row), so the glyphs shown are the clone's own. Where the clone
 * fades a character in over its margin, here it's simply there (the user, 2026-12-14: text never
 * fades, nor moves — it only scrambles).
 *
 * With `fades` (the Closing's sentence, the user 2026-12-14: "with opacity") each character fades
 * in over `fadeMargin` of the sweep as it comes, and out as it goes, flicking all the while.
 *
 * Markup: components/ui/ScrambleText.jsx — `data-scramble` holds the last character's index, each
 * character `data-scramble-char` its own, and a part that isn't text (a picture) `data-scramble-part`
 * the place it stands at: it comes and goes with the characters there, without the glyphs.
 */

/** The clone's font atlas, row by row (8 cells a row; "" an empty cell) */
const ATLAS = [
  "!\"#$%&'(",
  ")*+,-./0",
  "12345678",
  "9:;<=>?@",
  "ABCDEFGH",
  "IJKLMNOP",
  "QRSTUVWX",
  "YZ[]^_`a",
  "bcdefghi",
  "jklmnopq",
  "rstuvwxy",
  "z~©®´·‘’",
  "“”€",
].map((row) => Array.from(row.padEnd(8, "\0")).map((glyph) => (glyph === "\0" ? "" : glyph)));

/** Each glyph's row and column in the atlas */
const CELLS = new Map(ATLAS.flatMap((row, y) => row.map((glyph, x) => [glyph, { x, y }])));

/**
 * The clone's numbers: the coming sweep's margin, the glyph steps, the reveal's timings; and the
 * leaving (IntroMessage's hide: 0.5 s, sine.out) — each character flicking through `out` glyphs as
 * it goes
 */
const SCRAMBLE = {
  margin: 0.1,
  fadeMargin: 0.35,
  steps: 5.753,
  show: { fade: 0.4, glyphs: 0.75, ease: "sine.out" },
  hide: { duration: 0.5, ease: "sine.out", steps: 5 },
};

/** The glyph `steps` cells along from `char`'s in its atlas row — the character itself where the atlas hasn't it */
function glyphAt(char, steps) {
  const cell = CELLS.get(char);
  if (!steps || !cell) return char;
  return ATLAS[cell.y][(cell.x + steps) % 8];
}

const clamp = (value) => Math.min(1, Math.max(0, value));

/**
 * A text's reveal. `show({ delay, scale, onStart })` scrambles it in — `scale` stretches the clone's
 * timings (1.75 for its manifesto's text); `hide({ delay, scale })` scrambles it out; `set(shown)`
 * puts it there (or not) at once; `shown` says whether it's in or coming in. `element` is the
 * ScrambleText or holds it; `fades`, its characters fade as they come and go
 */
export function createScramble(element, { fades = false } = {}) {
  const root = element.matches("[data-scramble]") ? element : element.querySelector("[data-scramble]");
  const last = Math.max(1, Number(root.dataset.scramble));
  const chars = Array.from(root.querySelectorAll("[data-scramble-char]"), (char) => ({
    element: char,
    glyph: char.firstElementChild,
    ghost: char.lastElementChild,
    char: char.firstElementChild.textContent,
    weight: Number(char.dataset.scrambleChar) / last,
    visible: null,
    steps: -1,
    opacity: null,
  }));
  const parts = Array.from(root.querySelectorAll("[data-scramble-part]"), (part) => ({
    element: part,
    weight: Number(part.dataset.scramblePart) / last,
    visible: null,
    opacity: null,
  }));
  // How far the sweep in (`fade`) and the glyphs behind it (`glyphs`) have come, and the sweep out (`out`)
  const state = { fade: 0, glyphs: 0, out: 0 };

  // A character `weight` along the text, `gone` of the way out: whether it's shown, and how opaque
  const presence = (weight, gone) => {
    if (!fades) return { visible: (1 + SCRAMBLE.margin) * state.fade - weight > 0 && gone < 1, opacity: 1 };
    const opacity = clamp(((1 + SCRAMBLE.fadeMargin) * state.fade - weight) / SCRAMBLE.fadeMargin) * (1 - gone);
    return { visible: opacity > 0, opacity };
  };
  const place = (item, { visible, opacity }) => {
    if (visible !== item.visible) {
      item.visible = visible;
      item.element.style.visibility = visible ? "visible" : "hidden";
    }
    if (fades && opacity !== item.opacity) {
      item.opacity = opacity;
      item.element.style.opacity = opacity.toFixed(3);
    }
  };

  const render = () => {
    for (const part of parts) place(part, presence(part.weight, clamp(2 * state.out - part.weight)));
    for (const char of chars) {
      const gone = clamp(2 * state.out - char.weight);
      const steps =
        gone > 0
          ? Math.min(SCRAMBLE.hide.steps, 1 + Math.floor(gone * SCRAMBLE.hide.steps))
          : Math.floor((1 - clamp(2 * state.glyphs - char.weight)) * SCRAMBLE.steps) % 8;
      place(char, presence(char.weight, gone));
      if (steps !== char.steps) {
        char.steps = steps;
        char.glyph.style.visibility = steps ? "hidden" : "";
        char.ghost.textContent = steps ? glyphAt(char.char, steps) : "";
      }
    }
  };

  return {
    get shown() {
      return state.fade > 0 && state.out < 1;
    },
    show({ delay = 0, scale = 1, onStart } = {}) {
      gsap.killTweensOf(state);
      Object.assign(state, { fade: 0, glyphs: 0, out: 0 });
      render();
      const { fade, glyphs, ease } = SCRAMBLE.show;
      gsap.to(state, { fade: 1, delay, duration: fade * scale, ease, onStart, onUpdate: render });
      gsap.to(state, { glyphs: 1, delay, duration: glyphs * scale, ease, onUpdate: render });
    },
    hide({ delay = 0, scale = 1 } = {}) {
      gsap.killTweensOf(state);
      const { duration, ease } = SCRAMBLE.hide;
      gsap.to(state, { out: 1, delay, duration: duration * scale, ease, onUpdate: render });
    },
    set(shown) {
      gsap.killTweensOf(state);
      Object.assign(state, { fade: shown ? 1 : 0, glyphs: shown ? 1 : 0, out: 0 });
      render();
    },
  };
}
