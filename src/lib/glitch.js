import { seededRandom } from "@/lib/webgl/noise";

/*
 * The closing call's glitch (Home: each picture that falls from the sentence onto its footer letter
 * — assets/home/07-footer/glitch_tiles.py, drawn live in a 2D canvas the size of the letter's cell).
 * A frame cuts the cell into horizontal slices: some of the letter, the rest of the tile, some of
 * those dropped into brick pixels. Each slice shifts sideways with a brand-blue fringe to its left
 * and a pale blue one to its right, and a few thin white scanlines cross the cell. The more of the
 * letter a frame mixes in, the nearer it is to done.
 *
 * Every size is the script's, in px of its 2× export — the scale these canvases are drawn at.
 */

/** A slice's height; how far it can shift sideways, and how often it does */
const SLICE = { min: 8, max: 40, shift: 26, shiftChance: 0.7 };

/** A tile slice dropped into brick pixels: how often, and the bricks' sizes */
const PIXELS = { chance: 0.45, sizes: [8, 12, 16] };

/** The fringes: how far each sits from its slice, and their strength (brand blue left, pale blue right) */
const FRINGE = { min: 4, max: 9, brand: 0.85, glint: 0.65 };

/** The scanlines: how many, how tall, and how faint where nothing's under them */
const SCANLINES = { min: 2, max: 4, height: 2, faint: 70 / 255 };

/** The scale glitch frames are drawn at: CSS px to canvas px */
export const GLITCH_SCALE = 2;

const createCanvas = (width, height) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
};

/** A copy of `layer` in one colour, where it's drawn */
function tinted(layer, color) {
  const canvas = createCanvas(layer.width, layer.height);
  const context = canvas.getContext("2d");
  context.drawImage(layer, 0, 0);
  context.globalCompositeOperation = "source-in";
  context.fillStyle = color;
  context.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

/** `layer` in bricks `size` px across: shrunk (averaged), then grown back without smoothing */
function pixelated(layer, size) {
  const small = createCanvas(Math.max(1, Math.round(layer.width / size)), Math.max(1, Math.round(layer.height / size)));
  small.getContext("2d").drawImage(layer, 0, 0, small.width, small.height);
  const canvas = createCanvas(layer.width, layer.height);
  const context = canvas.getContext("2d");
  context.imageSmoothingEnabled = false;
  context.drawImage(small, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** `image` drawn into `box` ({ left, top, width, height }, CSS px in the cell) on a layer the cell's size */
function layerOf(image, box, cell) {
  const canvas = createCanvas(Math.round(cell.width * GLITCH_SCALE), Math.round(cell.height * GLITCH_SCALE));
  canvas
    .getContext("2d")
    .drawImage(
      image,
      box.left * GLITCH_SCALE,
      box.top * GLITCH_SCALE,
      box.width * GLITCH_SCALE,
      box.height * GLITCH_SCALE,
    );
  return canvas;
}

/**
 * A glitch from a tile to a letter, in a cell `cell` ({ width, height }, CSS px): `tile` and
 * `letter` are images, drawn into their boxes (relative to the cell); `colors` the fringes'
 * ({ brand, glint }). Returns draw(context, mix, seed) — one frame into a canvas the cell's size at
 * GLITCH_SCALE, `mix` of its slices the letter's (0–1), `seed` choosing them.
 */
export function createGlitch({ tile, tileBox, letter, letterBox, cell, colors }) {
  const tileLayer = layerOf(tile, tileBox, cell);
  const letterLayer = layerOf(letter, letterBox, cell);
  const sources = [letterLayer, tileLayer, ...PIXELS.sizes.map((size) => pixelated(tileLayer, size))].map((layer) => ({
    layer,
    brand: tinted(layer, colors.brand),
    glint: tinted(layer, colors.glint),
  }));
  const [fromLetter, fromTile, ...fromPixels] = sources;

  return function draw(context, mix, seed) {
    const random = seededRandom(seed);
    const between = (min, max) => min + Math.floor(random() * (max - min + 1));
    const { width, height } = context.canvas;
    context.clearRect(0, 0, width, height);

    for (let y = 0; y < height;) {
      const h = Math.min(height - y, between(SLICE.min, SLICE.max));
      const source =
        random() < mix
          ? fromLetter
          : random() < PIXELS.chance
            ? fromPixels[Math.floor(random() * fromPixels.length)]
            : fromTile;
      const shift = random() < SLICE.shiftChance ? between(-SLICE.shift, SLICE.shift) : 0;
      const split = between(FRINGE.min, FRINGE.max);
      const slice = (image, dx, alpha) => {
        context.globalAlpha = alpha;
        context.drawImage(image, 0, y, width, h, dx, y, width, h);
      };
      slice(source.brand, shift - split, FRINGE.brand);
      slice(source.glint, shift + split, FRINGE.glint);
      slice(source.layer, shift, 1);
      y += h;
    }

    // Scanlines: white over what's drawn, faint over what isn't
    context.globalAlpha = 1;
    context.fillStyle = "#fff";
    const lines = between(SCANLINES.min, SCANLINES.max);
    for (let i = 0; i < lines; i++) {
      const y = Math.floor(random() * (height - SCANLINES.height));
      context.globalCompositeOperation = "source-atop";
      context.fillRect(0, y, width, SCANLINES.height);
      context.globalCompositeOperation = "destination-over";
      context.globalAlpha = SCANLINES.faint;
      context.fillRect(0, y, width, SCANLINES.height);
      context.globalAlpha = 1;
    }
    context.globalCompositeOperation = "source-over";
  };
}
