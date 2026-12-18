/*
 * Home's Clients' logos in one texture (clients-grid.js): every client's two logos — its particles in
 * the top half, its real logo in the bottom half, each in the same place in its half — laid out on a
 * canvas and taken from it as one bitmap, premultiplied as the grid's shaders blend, with where each
 * logo is (u, v, width, height). The whole of it — fetching, decoding, laying out — is done off the
 * page's thread: this file runs itself as a worker (below), on an OffscreenCanvas, and hands the
 * bitmap over transferred, not copied; where it can't, the page does the same (makeAtlas).
 */

/**
 * The logos in rows no wider than `width` px, tallest first (each row as tall as its tallest, so
 * the texture's as small as it can simply be), each `pad` px clear of the next so its mipmaps never
 * bleed
 */
export const ATLAS = { width: 1200, pad: 8 };

/** A picture, fetched and decoded off the page's thread */
async function decode(src) {
  const response = await fetch(src);
  if (!response.ok) throw new Error(`${src} didn't load`);
  return createImageBitmap(await response.blob());
}

/**
 * The atlas of `logos` ({ particles, logo } urls, in order) on a canvas `createCanvas(width, height)`
 * makes — resolving with the bitmap and each logo's place
 */
export async function makeAtlas(logos, createCanvas) {
  const images = await Promise.all(logos.map(({ particles, logo }) => Promise.all([decode(particles), decode(logo)])));
  const { width: rowWidth, pad } = ATLAS;
  // Each logo's place in its half, row by row, tallest first
  const slots = [];
  let x = 0;
  let y = 0;
  let rowHeight = 0;
  let widest = 0;
  const tallestFirst = images.map((_, index) => index).sort((a, b) => images[b][0].height - images[a][0].height);
  for (const index of tallestFirst) {
    const { width, height } = images[index][0];
    if (x > 0 && x + width + pad * 2 > rowWidth) {
      y += rowHeight;
      x = 0;
      rowHeight = 0;
    }
    slots[index] = { x: x + pad, y: y + pad, width, height };
    x += width + pad * 2;
    rowHeight = Math.max(rowHeight, height + pad * 2);
    widest = Math.max(widest, x);
  }
  const half = y + rowHeight;
  const canvas = createCanvas(widest, half * 2);
  const context = canvas.getContext("2d");
  const places = images.map(([dots, real], index) => {
    const { x: left, y: top, width, height } = slots[index];
    context.drawImage(dots, left, top, width, height);
    context.drawImage(real, left, top + half, width, height);
    return [left / canvas.width, top / canvas.height, width / canvas.width, height / canvas.height];
  });
  images.flat().forEach((bitmap) => bitmap.close());
  const bitmap = await createImageBitmap(canvas, { premultiplyAlpha: "premultiply", colorSpaceConversion: "none" });
  canvas.width = canvas.height = 0;
  return { bitmap, places };
}

// Loaded as a worker (clients-grid.js): it says it's ready, then makes the atlas it's asked for and
// sends it back. It imports nothing, so a bundler can hand the file over as it is; and it asks the
// global scope what it is, as Next compiles `typeof window` to a constant in client code — workers too
const { WorkerGlobalScope, OffscreenCanvas } = globalThis;
if (typeof WorkerGlobalScope === "function" && globalThis instanceof WorkerGlobalScope) {
  globalThis.onmessage = async ({ data: { id, logos } }) => {
    try {
      if (typeof OffscreenCanvas !== "function") throw new Error("no OffscreenCanvas here");
      const { bitmap, places } = await makeAtlas(logos, (width, height) => new OffscreenCanvas(width, height));
      globalThis.postMessage({ id, bitmap, places }, [bitmap]);
    } catch (error) {
      globalThis.postMessage({ id, error: String(error?.message ?? error) });
    }
  };
  globalThis.postMessage({ ready: true });
}
