import { LinearFilter, RepeatWrapping, Texture, Vector2 } from "three";
import { ICE_CUT } from "@/lib/ice-cut";
import { glslFalloff } from "@/lib/webgl/glsl";

/*
 * The IGLOO clone's ice cut (src/lib/ice-cut.js) for a WebGL canvas to cut its own side of: where
 * the crack is at a point on the screen (iceCut), how far the aberration reaches there
 * (iceDistortion), the blue noise that hides its steps (iceNoise) and the clone's chromatic
 * aberration itself, line for line. Its textures are the clone's, as data — repeating, filtered,
 * never colour-managed: scroll-datatexture.ktx2's ice (r: ice-crack.webp), its blocks (g) and its
 * bend (b: both in ice-tech.webp), and its blue-8-128 noise — each fetched and decoded once for
 * every canvas that cuts.
 */

const TEXTURES = {
  crack: "/images/home/transition/ice-crack.webp",
  tech: "/images/home/transition/ice-tech.webp",
  noise: "/images/home/transition/blue-noise.webp",
};

/** The blue noise's size (texels): one of them to a pixel */
const NOISE_SIZE = 128;

let images = null;

/** The textures' images, decoded as they are (off the page's thread) — null for one that won't load */
function loadImages() {
  images ??= Object.fromEntries(
    Object.entries(TEXTURES).map(([name, url]) => [
      name,
      fetch(url)
        .then((response) => (response.ok ? response.blob() : Promise.reject(new Error(url))))
        .then((blob) => createImageBitmap(blob, { colorSpaceConversion: "none", premultiplyAlpha: "none" }))
        .catch(() => null),
    ]),
  );
  return images;
}

const f = (value) => value.toFixed(4);
const { bend, distort, margins } = ICE_CUT;

/**
 * The cut for a canvas's shaders (its uniforms: createIceCut). In screen uv — 0–1 from the screen's
 * bottom left — iceCut() gives the cut (1 below the crack, 0 above it), the smear (1 well behind the
 * crack, falling away ahead of it) and the blocks' jolt (1 where they've jolted), as x, y and z.
 * uIceSecond says which side the canvas is: 0 the first scene, shown above the crack; 1 the second,
 * below it. uIceSlope: the crack's slant (the clone's, or none: SECTION_CUT)
 */
export const glslIceCut = /* glsl */ `
  uniform sampler2D tIceCrack;
  uniform sampler2D tIceTech;
  uniform sampler2D tIceNoise;
  uniform vec2 uIceNoiseOffset;
  uniform float uIceProgress;
  uniform float uIceAspect;
  uniform float uIceSecond;
  uniform float uIceSlope;

  ${glslFalloff}

  // The clone's chromatic aberration (its shaders/chunks.js), in five steps — each read at the
  // texture's full size (they have no mipmaps): no derivatives in its loop, which D3D warns of
  float ca_linterp(float t) {
    return clamp(1.0 - abs(2.0 * t - 1.0), 0.0, 1.0);
  }
  float ca_remap(float t, float a, float b) {
    return clamp((t - a) / (b - a), 0.0, 1.0);
  }
  vec2 ca_barrelDistortion(vec2 coord, float amt) {
    vec2 cc = coord - 0.5;
    float dist = dot(cc, cc);
    return coord + cc * dist * amt;
  }
  vec4 ca_spectrum_offset(float t) {
    float lo = step(t, 0.5);
    float hi = 1.0 - lo;
    float w = ca_linterp(ca_remap(t, 1.0 / 6.0, 5.0 / 6.0));
    vec4 ret = vec4(lo, 1.0, hi, 1.0) * vec4(1.0 - w, w, 1.0 - w, 1.0);
    return pow(ret, vec4(1.0 / 2.2));
  }
  vec4 chromaticAberration(sampler2D text, vec2 uv, float maxdistort, float bendAmount) {
    vec4 sumcol = vec4(0.0);
    vec4 sumw = vec4(0.0);
    for (int i = 0; i < 5; ++i) {
      float t = float(i) * 0.2;
      vec4 w = ca_spectrum_offset(t);
      sumw += w;
      sumcol += w * textureLod(text, ca_barrelDistortion(uv, bendAmount * maxdistort * t), 0.0);
    }
    return sumcol / sumw;
  }

  vec3 iceCut(vec2 screen) {
    vec2 uvTex = screen - 0.5;
    uvTex.x *= uIceAspect;
    uvTex += 0.5;
    float ice = texture2D(tIceCrack, uvTex).r;
    vec2 tech = texture2D(tIceTech, uvTex).gb;

    float slope = uIceSlope * uIceAspect;
    float slant = screen.y + (screen.x + (tech.y * 2.0 - 1.0) * ${f(bend)}) * slope;
    float progress = uIceProgress * (1.0 + slope);

    float blur = falloff(slant, 0.0, 1.0, ${f(margins.blur)}, progress);
    float jolt = falloff(tech.x, 0.0, 1.0, ${f(margins.blocks)}, falloff(slant, 0.0, 1.0, ${f(margins.jolt)}, progress));
    float cut = falloff(ice, 0.0, 1.0, ${f(margins.ice)}, falloff(slant, 0.0, 1.0, ${f(margins.cut)}, progress));
    return vec3(cut, blur, jolt);
  }

  // The aberration — or, with none to make (the crack well past, say), the one read it would come to
  vec4 iceSmear(sampler2D text, vec2 uv, float maxdistort, float bendAmount) {
    vec4 color = vec4(0.0);
    if (maxdistort * bendAmount < 0.0005) color = textureLod(text, uv, 0.0);
    else color = chromaticAberration(text, uv, maxdistort, bendAmount);
    return color;
  }

  // None at the screen's edges, the most well inside them
  float iceDistortion(vec2 screen) {
    return ${f(distort)} * smoothstep(1.0, 0.7, abs(screen.x * 2.0 - 1.0)) * smoothstep(1.0, 0.7, abs(screen.y * 2.0 - 1.0));
  }

  vec4 iceNoise() {
    return texture2D(tIceNoise, gl_FragCoord.xy / ${f(NOISE_SIZE)} + uIceNoiseOffset);
  }
`;

/**
 * The cut's uniforms for a canvas (`renderer`'s), its textures uploaded as soon as they're in.
 * `set(progress, { aspect, top, tall, second })` moves it on: the screen's aspect (the clone's
 * screen), where the canvas stands on it for one that doesn't fill it — its top `top` of a screen
 * down, `tall` screens tall — and which side of the cut it's on (`second`: coming in, below the
 * crack; else leaving, above it). `jitter()` moves the noise on for a frame; `active` while the
 * cut's under way; `ready` settles once its textures are in (or have failed). `slope`: the crack's
 * slant — the clone's, or none for Home's and About's sections (SECTION_CUT)
 */
export function createIceCut(renderer, { slope = ICE_CUT.slope } = {}) {
  let disposed = false;
  const textures = Object.fromEntries(
    Object.keys(TEXTURES).map((name) => {
      const texture = new Texture();
      texture.wrapS = texture.wrapT = RepeatWrapping;
      texture.minFilter = texture.magFilter = LinearFilter;
      texture.generateMipmaps = false;
      // Bitmaps come as they are: their first row at the bottom, as the clone's KTX2 data
      texture.flipY = false;
      return [name, texture];
    }),
  );
  const ready = Promise.all(
    Object.entries(loadImages()).map(([name, image]) =>
      image.then((bitmap) => {
        if (disposed || !bitmap) return;
        textures[name].image = bitmap;
        textures[name].needsUpdate = true;
        renderer.initTexture(textures[name]);
      }),
    ),
  );

  const uniforms = {
    tIceCrack: { value: textures.crack },
    tIceTech: { value: textures.tech },
    tIceNoise: { value: textures.noise },
    uIceNoiseOffset: { value: new Vector2() },
    uIceProgress: { value: 0 },
    uIceAspect: { value: 1 },
    uIceSecond: { value: 0 },
    uIceSlope: { value: slope },
  };

  return {
    uniforms,
    ready,
    top: 0,
    tall: 1,
    get second() {
      return uniforms.uIceSecond.value > 0.5;
    },
    get progress() {
      return uniforms.uIceProgress.value;
    },
    get active() {
      return uniforms.uIceProgress.value > 0 && uniforms.uIceProgress.value < 1;
    },
    set(progress, { aspect, top, tall, second } = {}) {
      uniforms.uIceProgress.value = Math.min(Math.max(progress, 0), 1);
      if (aspect) uniforms.uIceAspect.value = aspect;
      if (top !== undefined) this.top = top;
      if (tall) this.tall = tall;
      if (second !== undefined) uniforms.uIceSecond.value = second ? 1 : 0;
    },
    // The clone's: a new place in the noise each frame, at random
    jitter() {
      uniforms.uIceNoiseOffset.value.set(Math.random() * 10, Math.random() * 12.5);
    },
    dispose() {
      disposed = true;
      Object.values(textures).forEach((texture) => texture.dispose());
    },
  };
}
