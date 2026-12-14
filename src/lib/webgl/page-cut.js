import { CanvasTexture, LinearFilter, NoColorSpace, WebGLRenderer } from "three";
import { ICE_CUT } from "@/lib/ice-cut";
import { createIceCut, glslIceCut } from "@/lib/webgl/ice-cut";
import { createPassMaterial, Pass } from "@/lib/webgl/pass";

/*
 * The page coming in through the ice cut as the Work page leaves for a project's (src/lib/page-cut.js):
 * a canvas over the whole screen, under the header, showing the project page's opening as it will
 * stand — its still across the screen (object-cover) under its shade, as ProjectHero has them — only
 * below the crack, as the clone's second scene is (post.js's cut, the second side): sampled lower
 * where its blocks haven't jolted yet, smeared ahead of the crack, rising the last of the way into
 * place. Above the crack it's clear, and the page leaving shows through. The cut done, it shows the
 * whole picture, till the project's page has taken its place and it goes.
 */

/** ProjectHero's shade: over the bottom `reach` of the screen, the void at each stop's opacity (bottom 0 → top 1) */
const SHADE = {
  reach: 0.75,
  stops: [
    [0, 1],
    [0.5, 0.5],
    [1, 0],
  ],
};

/** Over the page, under the sound toggle (z-30), the menu's backdrop and the header (z-40, z-50) */
const LAYER = 25;

const fragmentShader = /* glsl */ `
  uniform sampler2D tPicture;
  uniform float uArriving;
  varying vec2 vUv;
  ${glslIceCut}

  void main() {
    // The cut done: the picture, whole
    if (uIceProgress >= 1.0) {
      gl_FragColor = textureLod(tPicture, vUv, 0.0);
      return;
    }
    vec3 ice = iceCut(vUv);
    if (ice.x <= 0.0) {
      gl_FragColor = vec4(0.0);
      return;
    }
    vec4 noise = iceNoise();
    vec2 jolt = vec2(0.0, ${ICE_CUT.shift.toFixed(4)} * (1.0 - ice.z));
    float smear = (1.0 - ice.y) * noise.g;
    // Still uArriving of a screen below its place
    vec4 color = iceSmear(tPicture, vUv + vec2(0.0, uArriving) + jolt, iceDistortion(vUv), smear);
    // Premultiplied, as the canvas is: the crack takes what isn't shown
    gl_FragColor = color * ice.x;
  }
`;

/** A CSS colour's red, green and blue (0–255), as the 2D canvas reads it */
function rgbOf(color) {
  const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)];
}

class PageArrival {
  constructor() {
    // Throws without WebGL 2 — createPageArrival() catches it
    this.renderer = new WebGLRenderer({ alpha: true, antialias: false, powerPreference: "high-performance" });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    // The screen, as a fixed box over all of it has it
    const width = document.documentElement.clientWidth;
    const height = window.innerHeight;
    this.renderer.setSize(width, height, false);

    this.cut = createIceCut(this.renderer);
    this.cut.set(0, { aspect: width / height, second: true });
    this.pass = new Pass();
    this.picture = document.createElement("canvas");
    this.texture = new CanvasTexture(this.picture);
    // The picture's own sRGB values, as the page's CSS shows them
    this.texture.colorSpace = NoColorSpace;
    this.texture.minFilter = this.texture.magFilter = LinearFilter;
    this.texture.generateMipmaps = false;
    this.material = createPassMaterial({
      uniforms: { ...this.cut.uniforms, tPicture: { value: this.texture }, uArriving: { value: 0 } },
      fragmentShader,
    });
    this.pass.mesh.material = this.material;

    const canvas = this.renderer.domElement;
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = `position:fixed;inset:0;width:100%;height:100%;z-index:${LAYER};pointer-events:none`;
    document.body.append(canvas);
  }

  /**
   * Draws `image` as the project page will show it — across the canvas, cropped to cover it, its
   * middle in the middle, under the shade — and makes ready to draw the cut. Resolves once it can
   */
  async prepare(image) {
    const { width, height } = this.renderer.domElement;
    Object.assign(this.picture, { width, height });
    const context = this.picture.getContext("2d");
    context.imageSmoothingQuality = "high";
    // Its own pixels: picked from a srcset, an <img>'s natural size is scaled by the candidate's
    // density — drawImage's crop isn't, and would take a corner of it, zoomed in
    const bitmap = await createImageBitmap(image);
    const scale = Math.max(width / bitmap.width, height / bitmap.height);
    const [cropWidth, cropHeight] = [width / scale, height / scale];
    context.drawImage(
      bitmap,
      (bitmap.width - cropWidth) / 2,
      (bitmap.height - cropHeight) / 2,
      cropWidth,
      cropHeight,
      0,
      0,
      width,
      height,
    );
    bitmap.close();
    const [r, g, b] = rgbOf(getComputedStyle(document.documentElement).getPropertyValue("--color-void").trim());
    const top = height * (1 - SHADE.reach);
    const shade = context.createLinearGradient(0, height, 0, top);
    SHADE.stops.forEach(([at, opacity]) => shade.addColorStop(at, `rgba(${r}, ${g}, ${b}, ${opacity})`));
    context.fillStyle = shade;
    context.fillRect(0, top, width, height - top);
    this.texture.needsUpdate = true;

    // Its pass compiled and its picture uploaded now, not on the frame the crack first comes up
    this.renderer.initTexture(this.texture);
    await Promise.all([this.cut.ready, this.renderer.compileAsync(this.pass.scene, this.pass.camera)]);
  }

  /** The cut `progress` of the way, the picture still `arriving` of a screen below its place */
  set(progress, arriving = 0) {
    this.cut.set(progress);
    this.cut.jitter();
    this.material.uniforms.uArriving.value = arriving;
    this.renderer.render(this.pass.scene, this.pass.camera);
  }

  dispose() {
    this.cut.dispose();
    this.texture.dispose();
    this.material.dispose();
    this.pass.dispose();
    this.renderer.dispose();
    // Free the GPU context now rather than whenever the browser gets to it
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}

/** The arriving page's canvas, over the screen and clear for now — null without WebGL 2 */
export function createPageArrival() {
  try {
    return new PageArrival();
  } catch (error) {
    console.warn("The page cut could not start:", error);
    return null;
  }
}
