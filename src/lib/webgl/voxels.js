import { ClampToEdgeWrapping, Data3DTexture, LinearFilter, RedFormat, RGBAFormat, UnsignedByteType } from "three";
import { bakeVoxelField, DISTANCE_RANGE, TONES } from "@/lib/webgl/voxel-field";

export { DISTANCE_RANGE, TONES };

/** n³ texels of baked bytes as a 3D texture, filtered between texels */
function texture3D(data, n, format) {
  const texture = new Data3DTexture(data, n, n, n);
  texture.format = format;
  texture.type = UnsignedByteType;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.wrapS = ClampToEdgeWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.wrapR = ClampToEdgeWrapping;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}

/**
 * A shape's baked bytes (voxel-field.js) as its two 3D textures: `field`, what the particles settle
 * onto, and `tone`, the stone of the part nearest each texel, what they're drawn in
 */
class VoxelVolume {
  constructor({ field, tone }, n) {
    this.field = texture3D(field, n, RGBAFormat);
    this.tone = texture3D(tone, n, RedFormat);
  }

  dispose() {
    this.field.dispose();
    this.tone.dispose();
  }
}

/**
 * Bakes a pixel-art voxel shape (see shapes.js) into the 3D textures the particles settle onto and
 * take their tones from, on the spot: the field's rgb is the outward surface normal, its a the signed
 * distance (voxel-field.js). The shape fills `fill` of the cube; the rest is margin.
 */
export function createVoxelVolume(shape, { resolution = 64, fill = 0.875 } = {}) {
  return new VoxelVolume(bakeVoxelField(shape, { resolution, fill }), resolution);
}

/**
 * The worker the shapes are baked in, made when first needed — false where there can't be one.
 * It says when it's ready: the bundler may load it in pieces, and a message sent before its
 * handler is in would be lost — so requests wait for it (`queue`), as long as `READY_WAIT` ms.
 */
const READY_WAIT = 10000;
let worker = null;
let ready = false;
let nextId = 0;
const queue = [];
const pending = new Map();

/** It couldn't load, or never got ready: everything waiting on it is baked on the page instead */
function workerFailed() {
  if (worker) worker.terminate();
  worker = false;
  queue.length = 0;
  pending.forEach(({ reject }) => reject());
  pending.clear();
}

function bakingWorker() {
  if (worker !== null) return worker;
  try {
    worker = new Worker(new URL("./voxel-field.js", import.meta.url));
    worker.onmessage = ({ data: message }) => {
      if (message.ready) {
        ready = true;
        queue.splice(0).forEach((request) => worker.postMessage(request));
        return;
      }
      pending.get(message.id)?.resolve(message.data);
      pending.delete(message.id);
    };
    worker.onerror = workerFailed;
    setTimeout(() => !ready && worker && workerFailed(), READY_WAIT);
  } catch {
    worker = false;
  }
  return worker;
}

/** Starts the baking worker ahead of the first shape it bakes, so that one needn't wait for it to load */
export function warmBaker() {
  bakingWorker();
}

/**
 * The same, baked off the page's thread (voxel-field.js, run as a worker) — a few hundred ms that would
 * otherwise stall whatever's animating — resolving with the textures; on the spot where workers
 * can't run
 */
export function bakeVoxelVolume(shape, { resolution = 64, fill = 0.875 } = {}) {
  const baker = bakingWorker();
  if (!baker) return Promise.resolve(createVoxelVolume(shape, { resolution, fill }));
  return new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve: (data) => resolve(new VoxelVolume(data, resolution)), reject });
    const request = { id, shape, options: { resolution, fill } };
    if (ready) baker.postMessage(request);
    else queue.push(request);
  }).catch(() => createVoxelVolume(shape, { resolution, fill }));
}
