import { HalfFloatType, MathUtils, PerspectiveCamera, Scene, Vector3, WebGLRenderTarget } from "three";
import { LAND_FILES } from "@/lib/land-files";
import { readHex } from "@/lib/webgl/night-gradient";
import { CLUSTERS, LIGHT, LOOK, RISE, SUNK, VIEW, WIND } from "@/lib/webgl/night-world";
import { createCrystals } from "@/lib/webgl/planet/crystals";
import { createLand, LAND_SCALE } from "@/lib/webgl/planet/land";
import { CRYSTALS, createNightLights, createWindNoise } from "@/lib/webgl/planet/night";

/*
 * Join us, the end of About's world (about-world.js): the planet at night as every page's call has
 * it (night-world.js — Home's call, the contact page): the Home hero's land without its gate, the
 * brand's solid blue crystals on the snow, its view, its mouse's turn — made in About's own renderer,
 * so the camera that walked the studio and the lake and climbed into the stars over the team comes
 * down onto it: one world from the first screen to the call (the user, 2026-12-15: "make all the
 * sections in a single three-JS part").
 *
 * Its own scene and camera; the sky is About's, the universe the walk climbed into.
 */

const UP = new Vector3(0, 1, 0);
const _offset = new Vector3();
const _right = new Vector3();
const _aim = new Vector3();

const lerpFPS = (from, to, amount, frames) => from + (to - from) * (1 - Math.pow(1 - amount, frames));

/** How far the call's rest view looks down across the snow (rad) — the descent ends there */
export const REST_PITCH = Math.asin(_aim.copy(VIEW.target).sub(VIEW.position).normalize().y);

/** Which way the call's rest view looks over the land, level */
export const REST_HEADING = VIEW.target.clone().sub(VIEW.position).setY(0).normalize();

/**
 * The call: the land's model fetched (the phones' lighter one on narrow screens, as night-world.js
 * picks). Then, each a step of its own for the page to fit into the reader's rests (about-world.js
 * buildCall): the crystals stood on it (`standCrystals`), its shaders compiled (`compile`), its
 * textures sent up one at a time (`upload`), a first frame drawn unseen (`warm`). Null if it's been
 * called off (`signal`) meanwhile; rejects if the model won't load
 */
export async function createCall({ host, signal }) {
  const small = !window.matchMedia(LAND_FILES.wide).matches;
  const land = await createLand({
    small,
    wind: { texture: createWindNoise(), strength: WIND },
    scale: LAND_SCALE,
    signal,
  });
  if (!land) return null;
  if (signal?.aborted) {
    land.dispose();
    return null;
  }

  const scene = new Scene();
  scene.add(land.group);
  // The planet's night on it (planet/night.js), as the other calls have it
  createNightLights(scene, { strength: LIGHT });
  const camera = new PerspectiveCamera(VIEW.fov, 1, 0.1, 600);
  // The mouse's turn of the view, eased (night-world.js LOOK)
  const look = { yaw: 0, pitch: 0 };
  let crystals = null;
  // Its textures still to go up to the GPU (upload), once listed
  let unsent = null;

  return {
    scene,
    camera,

    /**
     * The crystals stood on the snow (a ray down to the ground for each — the dearest of its steps on
     * the page's thread) — on a portrait `host` the clusters nearer the middle — their blue on the
     * snow round them
     */
    standCrystals() {
      crystals = createCrystals({
        ground: (x, y) => land.heightAt(x, -y) - SUNK,
        clusters: host.clientWidth < host.clientHeight ? CLUSTERS.narrow : CLUSTERS.wide,
        solid: { color: readHex(host, "--color-brand") ?? CRYSTALS.fallback },
        seed: 21,
      });
      scene.add(crystals.mesh);
      land.setCrystals(
        crystals.clusters.map((cluster) => ({ position: cluster.light.position, size: cluster.size })),
        CRYSTALS.light,
      );
    },

    /**
     * Its shaders compiled ahead as they'll be drawn — into a linear half-float target, as post.js
     * draws the scene — side by side where the browser can
     */
    async compile(renderer) {
      const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
      renderer.setRenderTarget(target);
      const ready = renderer.compileAsync(scene, camera);
      renderer.setRenderTarget(null);
      await ready.catch(() => {});
      target.dispose();
    },

    /** The next of its textures sent up to the GPU, one a call: whether any are still to go */
    upload(renderer) {
      if (!unsent) {
        const textures = new Set();
        scene.traverse(({ material }) => {
          for (const { value } of Object.values(material?.uniforms ?? {})) if (value?.isTexture) textures.add(value);
        });
        unsent = [...textures];
      }
      const texture = unsent.shift();
      if (texture) renderer.initTexture(texture);
      return unsent.length > 0;
    },

    /**
     * A frame drawn unseen and small (the camera where the page has put it): what goes up the first
     * time a thing's drawn — its meshes — goes up now
     */
    warm(renderer) {
      const target = new WebGLRenderTarget(64, 64, { type: HalfFloatType });
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      target.dispose();
    },

    /** The canvas's shape: the night world's framing — wider on narrow screens, so the land reaches the sides */
    resize(aspect, zoom) {
      camera.aspect = aspect;
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
    },

    /** Coming in from the stars: the view from where they left it, the mouse's turn starting afresh */
    reset() {
      look.yaw = 0;
      look.pitch = 0;
    },

    /**
     * The view: the night world's, turned about where it looks after the `pointer` (−1…1 across the
     * canvas, while `inside`) — and `up` (0–1) of the way up into the stars: lifted (RISE.lift) and
     * tilted up `tilt` (rad) about its own sideways, as night-world.js RISE comes down
     */
    place({ up, tilt, pointer, frames }) {
      const aimYaw = pointer.inside ? pointer.x * MathUtils.degToRad(LOOK.yaw) : 0;
      const aimPitch = pointer.inside ? pointer.y * MathUtils.degToRad(LOOK.pitch) : 0;
      look.yaw = lerpFPS(look.yaw, aimYaw, LOOK.follow, frames);
      look.pitch = lerpFPS(look.pitch, aimPitch, LOOK.follow, frames);
      const offset = _offset.copy(VIEW.position).sub(VIEW.target).applyAxisAngle(UP, look.yaw);
      _right.crossVectors(offset, UP).normalize();
      offset.applyAxisAngle(_right, -look.pitch);
      camera.position.copy(VIEW.target).add(offset);

      const aim = _aim.copy(VIEW.target).sub(camera.position);
      camera.position.y += up * RISE.lift;
      if (up > 1e-4) aim.applyAxisAngle(_right, -tilt * up);
      camera.lookAt(aim.add(camera.position));
      camera.updateMatrixWorld();
    },

    /** A frame: the time (s) — the wind over the snow, the crystals' shine (none for a still) — and the canvas's size (px) */
    update({ time, still, width, height }) {
      land.update({ time, width, height });
      if (!crystals) return;
      crystals.uniforms.uTime.value = time;
      crystals.uniforms.uShine.value = still ? 0 : 1;
    },

    dispose() {
      crystals?.dispose();
      land.dispose();
    },
  };
}
