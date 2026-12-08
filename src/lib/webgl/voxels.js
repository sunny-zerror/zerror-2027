import { ClampToEdgeWrapping, Data3DTexture, LinearFilter, RGBAFormat, UnsignedByteType } from "three";
import { bakeVoxelField, DISTANCE_RANGE } from "@/lib/webgl/voxel-field";

export { DISTANCE_RANGE };

/** A shape's baked bytes (voxel-field.js) as the 3D texture the particles settle onto */
function volumeTexture(data, n) {
  const texture = new Data3DTexture(data, n, n, n);
  texture.format = RGBAFormat;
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
 * Bakes a pixel-art voxel shape (see shapes.js) into the 3D texture the particles settle onto, on
 * the spot: rgb is the outward surface normal, a the signed distance (voxel-field.js). The shape
 * fills `fill` of the cube; the rest is margin.
 */
export function createVoxelVolume(shape, { resolution = 64, fill = 0.875 } = {}) {
  return volumeTexture(bakeVoxelField(shape, { resolution, fill }), resolution);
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

/**
 * The same, baked off the page's thread (voxel-field.js, run as a worker) — a few hundred ms that would
 * otherwise stall whatever's animating — resolving with the texture; on the spot where workers
 * can't run
 */
export function bakeVoxelVolume(shape, { resolution = 64, fill = 0.875 } = {}) {
  const baker = bakingWorker();
  if (!baker) return Promise.resolve(createVoxelVolume(shape, { resolution, fill }));
  return new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve: (data) => resolve(volumeTexture(data, resolution)), reject });
    const request = { id, shape, options: { resolution, fill } };
    if (ready) baker.postMessage(request);
    else queue.push(request);
  }).catch(() => createVoxelVolume(shape, { resolution, fill }));
}
