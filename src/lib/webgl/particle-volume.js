import {
  BlendFunction,
  BloomEffect,
  EffectComposer,
  EffectPass,
  RenderPass,
  SMAAEffect,
  SMAAPreset,
} from "postprocessing";
import {
  AddEquation,
  BufferAttribute,
  BufferGeometry,
  Color,
  CustomBlending,
  DataTexture,
  FloatType,
  HalfFloatType,
  MathUtils,
  Matrix4,
  Mesh,
  NearestFilter,
  PerspectiveCamera,
  Points,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  SrcAlphaFactor,
  SrcColorFactor,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { gsap } from "@/lib/gsap";
import { Fluid } from "@/lib/webgl/fluid";
import {
  glslBitangentNoise,
  glslFit,
  glslLinearStep,
  glslRotateY,
  glslSimplexNoise3D,
  glslTiming,
} from "@/lib/webgl/glsl";
import { createFullscreenTriangle, createPassMaterial, Pass } from "@/lib/webgl/pass";
import { shapes } from "@/lib/webgl/shapes";
import { createVoxelVolume } from "@/lib/webgl/voxels";

/*
 * The Igloo footer's volumetric particles (LinkVolumes in the IGLOO clone), line for line, with
 * three differences: the shape is a voxel gear, baked to the same kind of 3D distance field
 * (voxels.js); it holds still — face on, or turned as far as the page asks — where the footer's kept
 * turning around Y; and nothing fences the
 * particles in — the footer kept them in a cylinder — so a push can send them anywhere on screen.
 * The camera holds still, and the room around it is a night-blue gradient that drifts on its own
 * instead of the igloo's light room.
 *
 * 150k particles live in float textures and move on the GPU every frame: drawn back to where they
 * started and onto the surface of the shape, stirred by curl noise and by a fluid simulation the
 * pointer drives (fluid.js). They're drawn as lit beads in linear colour, then given the footer's
 * bloom and SMAA (pmndrs postprocessing) and encoded to sRGB.
 */
const IGLOO = {
  particles: 150000,
  /** Particles start anywhere in a cube this wide, and are drawn back to those spots */
  cubeSize: 0.65,
  /** The volume spans cubeSize / volumeScale — the footer's penguin, its first link, used 1.2 — and the shape fills 0.875 of it */
  volumeScale: 1.2,
  volumeFill: 0.875,
  /** Pixels across a bead 1 unit from the camera, on a 1300px-tall view */
  pointSize: 10,
  light: [-0.75, 1, -0.1],
  /** The links room's field of view */
  fov: 30,
  bloom: { levels: 6, luminanceThreshold: 0, luminanceSmoothing: 0.025, intensity: 1, radius: 0.85 },
};

/** This hero's framing: the share of the host's box the shape fills — its height, or its width on tall screens */
const FRAME = { heightShare: 0.66, widthShare: 0.92 };

/** The background's drift: how fast its noise field and its lights move (it follows nothing but time) */
const DRIFT_SPEED = 0.19;

/** The curl noise that keeps the settled particles wandering over the shape: half the footer's 0.0002, for a calmer surface */
const SHIMMER = 0.0001;

/** Frames to settle the particles when motion is reduced and one still frame is drawn */
const SETTLE_FRAMES = 200;

/** The particles are also drawn on this layer, alone, as the bloom's source */
const BLOOM_LAYER = 1;

/** CSS custom properties (globals.css) the colours are read from */
const COLOR_TOKENS = {
  uColorLight: "--color-particle",
  uColorDark: "--color-particle-shade",
  uColorFast: "--color-particle-spark",
  uColorInitial: "--color-particle-glow",
};

/** The footer's simulation pass, verbatim but for the turn and the cylinder (lerpFPS, curl noise from the Igloo engine's chunks) */
const simulationShader = /* glsl */ `
  #define outPos pc_fragColor
  uniform sampler2D tTexture1;

  layout(location = 1) out highp vec4 outVel;
  uniform sampler2D tTexture2;

  uniform sampler2D tOrig;
  uniform sampler2D tVel;

  uniform mat4 uProjMatrix;
  uniform mat4 uViewMatrix;
  uniform mat4 uModelMatrix;

  uniform float uCubeSize;
  uniform vec3 uLightPos;
  uniform float uAdditionalNoise;
  uniform float uShowNoise;
  uniform float uInteractForce;
  uniform float uShimmer;

  uniform sampler3D tVolume;
  uniform float uVolumeScale;

  uniform float time;
  uniform float dtRatio;

  ${glslTiming}
  ${glslBitangentNoise}

  // The footer read this from an attribute its full-screen quad never had: WebGL's default value
  const vec4 vRand = vec4(0.0, 0.0, 0.0, 1.0);

  void main() {
    ivec2 uv = ivec2(gl_FragCoord.xy);
    vec4 currentPos = texelFetch(tTexture1, uv, 0);
    vec4 currentVel = texelFetch(tTexture2, uv, 0);

    // sample volume (the shape holds still: the footer turned it around Y here)
    vec3 samplePos = (currentPos.xyz / uCubeSize) * uVolumeScale + 0.5;

    vec4 volData = texture(tVolume, samplePos);
    vec3 grad = normalize(volData.rgb * 2.0 - 1.0);
    float dist = (volData.a * 2.0 - 1.0) * 2.0;

    // fluid sim interaction
    float pushForce = 0.0005;
    vec4 wPos = uModelMatrix * vec4(currentPos.xyz, 1.0);
    vec4 vPos = uViewMatrix * wPos;
    vec4 posProjected = uProjMatrix * vPos;
    vec2 uvScreen = (posProjected.xy / posProjected.w + 1.0) * 0.5;
    vec3 vel = texture2D(tVel, uvScreen).xyz;
    vec3 up = vec3(uViewMatrix[0][1], uViewMatrix[1][1], uViewMatrix[2][1]);
    vec3 right = vec3(uViewMatrix[0][0], uViewMatrix[1][0], uViewMatrix[2][0]);
    // The push and the light below are the world's; brought into the shape's frame, which may be turned
    mat3 toShape = transpose(mat3(uModelMatrix));
    vec3 disp = toShape * (right * vel.x + up * vel.y);
    currentVel.xyz += disp * pushForce * dtRatio * uInteractForce;
    float invFluidStrength = 1.0 - length(vel) * 0.65 * uInteractForce;

    float additionalNoise = max(uAdditionalNoise, uShowNoise);

    // add curl noise (the footer's base was 0.0002; uShimmer halves it)
    float force1 = uShimmer * (0.7 + 0.3 * vRand.z) + 0.0004 * additionalNoise;
    currentVel.xyz += BitangentNoise4D(vec4((currentPos.xyz) * 7.0, time * (1.0 + 0.7 * vRand.y))) * force1 * dtRatio;

    // towards the original position
    vec4 origPos = texelFetch(tOrig, uv, 0);
    currentVel.xyz += (origPos.xyz - currentPos.xyz) * 0.001 * dtRatio * invFluidStrength;

    // towards the surface
    float force2 = 0.0015 * (0.7 + 0.3 * vRand.w);
    float signForce = mix(0.0, -0.3, sign(dist) + 1.0);
    currentVel.xyz += grad * force2 * signForce * dtRatio * invFluidStrength;

    // friction
    currentVel.xyz *= frictionFPS(0.9, dtRatio);

    // add vel to position — no walls: the footer clamped it to a cylinder here, but a push may now
    // carry it anywhere on screen, and the pulls above bring it back
    currentPos.xyz += currentVel.xyz * dtRatio;

    // wrapped diffuse light (GPU Gems 1, ch. 16) plus a little bounce
    vec3 lightPos = toShape * normalize(uLightPos);
    float wrap = 0.25;
    float dp = dot(lightPos, grad);
    float wrapDiffuse = max(0.0, (dp + wrap) / (1.0 + wrap));
    dp = -dp;
    wrapDiffuse += max(0.0, dp) * 0.1;

    // particles inside the volume are dark
    float targetShadow = mix(wrapDiffuse * 0.2, wrapDiffuse, smoothstep(-0.05, -0.001, dist));
    currentPos.a = mix(targetShadow, currentPos.a, additionalNoise);

    // the length of the velocity, smoothed, for the highlight and motion blur
    currentVel.a = lerpFPS(currentVel.a, length(currentVel.xyz), 0.035, dtRatio);

    outVel = currentVel;
    outPos = currentPos;
  }
`;

/** The footer's particle material, verbatim */
const particleVertexShader = /* glsl */ `
  uniform vec2 resolution;
  uniform sampler2D tTexture1;
  uniform sampler2D tTexture2;
  uniform float uSize;

  attribute vec2 texuv;

  varying float vShadow;
  varying float vVel;
  varying float vY;

  void main() {
    vec4 posData = texture2D(tTexture1, texuv);
    vec4 velData = texture2D(tTexture2, texuv);

    vec3 pos = posData.xyz;
    vec4 vPos = modelViewMatrix * vec4(pos, 1.0);
    float size = uSize;

    vShadow = posData.w;
    vVel = velData.w;
    vY = posData.y;

    gl_Position = projectionMatrix * vPos;
    gl_PointSize = size / length(vPos.xyz) * (resolution.y / 1300.0);
  }
`;

const particleFragmentShader = /* glsl */ `
  ${glslFit}
  ${glslRotateY}
  ${glslLinearStep}

  uniform vec3 uColorLight;
  uniform vec3 uColorDark;
  uniform vec3 uColorInitial;
  uniform vec3 uColorFast;

  uniform vec3 uLightPos;

  uniform float uVisible;
  uniform float uAlpha;
  uniform float uInitialGlow;
  uniform float uPresence;

  varying float vShadow;
  varying float vVel;
  varying float vY;

  void main() {
    float alpha = step(length(gl_PointCoord.xy - 0.5), 0.5) * uVisible;
    if (alpha < 0.001) discard;

    // calculate normal
    vec2 uv = 2.0 * gl_PointCoord.xy - 1.0;
    vec3 n = vec3(uv, sqrt(1.0 - clamp(dot(uv, uv), 0.0, 1.0)));
    n.y = 1.0 - n.y;

    // calculate light direction
    float lightShadow = max(0.0, dot(normalize(rotateY(3.1416) * uLightPos), normalize(n)));
    float ramp = lightShadow * vShadow;

    // base color
    vec3 color = mix(uColorDark, uColorLight, ramp);

    // highlight color for velocity
    color = mix(color, uColorFast, pow(fit(vVel, 0.003, 0.005, 0.0, 1.0), 2.0));

    // poor man's motion blur
    alpha *= max(uInitialGlow, pow(fit(vVel, 0.002, 0.007, 1.0, 0.0), 2.0) * 0.5 + 0.5);

    // fading in: white, then the initial colour, then the shading
    vec3 fadeInColor = mix(vec3(1.0), uColorInitial, linearstep(0.0, 1.0, uAlpha));
    color = mix(color, fadeInColor, uInitialGlow);

    // fading away (view.presence): this blending adds colour × alpha to the background × colour, so
    // the colour goes toward white (the background left as it is) while alpha keeps the colour's
    // own share of light — the two crossfade evenly, never brighter on the way; unchanged at 1
    color = clamp(color, 0.0, 1.0);
    vec3 faded = mix(vec3(1.0), color, uPresence);
    float light = uPresence * dot(color, vec3(1.0)) / max(dot(faded, vec3(1.0)), 0.001);

    gl_FragColor = vec4(faded, alpha * uAlpha * light);
  }
`;

/**
 * The hero's background, drawn here so the particles blend over it as the footer's did over its
 * room: night above, a blue haze rising from the bottom whose upper edge rolls in layered waves
 * with a soft ribbon of light riding the crest, and two lights wandering through it — the whole
 * field folded twice through noise, so it flows like silk. Driven by time alone; the colours
 * (--color-night and --color-night-glow) mix in Oklab, so the gradient stays smooth and even.
 */
const backgroundFragmentShader = /* glsl */ `
  uniform vec3 uNightLab;
  uniform vec3 uGlowLab;
  uniform float uTime;
  uniform float uAspect;

  varying vec2 vUv;

  ${glslSimplexNoise3D}

  vec3 oklabToLinear(vec3 c) {
    float l = c.x + 0.3963377774 * c.y + 0.2158037573 * c.z;
    float m = c.x - 0.1055613458 * c.y - 0.0638541728 * c.z;
    float s = c.x - 0.0894841775 * c.y - 1.2914855480 * c.z;
    l = l * l * l;
    m = m * m * m;
    s = s * s * s;
    return vec3(
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
    );
  }

  void main() {
    float t = uTime;
    // Square units, centred: x across −aspect/2…aspect/2, y from 0 (bottom) to 1 (top)
    vec2 p = vec2((vUv.x - 0.5) * uAspect, vUv.y);

    // The whole field drifts and folds — twice, the second fold riding the first, so it flows like silk
    vec2 w = p + 0.22 * vec2(snoise(vec3(p * 0.7, t)), snoise(vec3(p * 0.7 + 7.3, t + 2.1)));
    vec2 q = p + 0.18 * vec2(snoise(vec3(w * 1.1 + 3.1, t * 1.15)), snoise(vec3(w * 1.1 + 9.7, t * 1.15 + 4.3)));

    // The haze rising from the bottom, its upper edge rolling in long waves over shorter ones
    float horizon = 0.5
      + 0.08 * sin(q.x * 2.1 + t * 2.2)
      + 0.04 * sin(q.x * 4.3 - t * 1.7)
      + 0.1 * snoise(vec3(q.x * 0.9, 1.7, t * 1.2));
    float haze = smoothstep(horizon, -0.1, q.y);

    // A soft ribbon of light riding just under the crest
    float crest = (q.y - horizon + 0.06) * 6.0;
    float ribbon = 0.16 * exp(-crest * crest);

    // Two soft lights wandering through it
    vec2 a = vec2(0.32 * uAspect * sin(t * 0.83), 0.12 + 0.08 * sin(t * 1.27));
    vec2 b = vec2(0.36 * uAspect * cos(t * 0.61 + 2.0), 0.3 + 0.12 * cos(t * 0.97));
    vec2 da = (q - a) * vec2(1.6, 2.8);
    vec2 db = (q - b) * vec2(1.4, 3.2);
    float lights = 0.55 * exp(-dot(da, da)) + 0.35 * exp(-dot(db, db));

    float amount = clamp(haze * 0.5 + ribbon + lights, 0.0, 1.0);
    gl_FragColor = vec4(max(oklabToLinear(mix(uNightLab, uGlowLab, amount)), 0.0), 1.0);
  }
`;

/** The footer's bloom, fed the particles alone so the night sky doesn't glow with them */
class ParticleBloom extends BloomEffect {
  constructor(source, options) {
    super(options);
    this.source = source;
  }

  update(renderer, inputBuffer, deltaTime) {
    super.update(renderer, this.source, deltaTime);
  }
}

/** "#rrggbb" / "#rgb" custom property → [r, g, b] (sRGB, 0–1), or null */
function readHex(element, property) {
  const hex = getComputedStyle(element).getPropertyValue(property).trim().replace(/^#/, "");
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
  if (!/^[\da-f]{6}$/i.test(full)) return null;
  const value = parseInt(full, 16);
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

/** sRGB (0–1) → Oklab, to mix colours the way CSS color-mix(in oklab) does */
function toOklab(rgb) {
  const [r, g, b] = rgb.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return new Vector3(
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  );
}

function createDataTexture(data, size) {
  const texture = new DataTexture(data, size, size, RGBAFormat, FloatType);
  texture.needsUpdate = true;
  return texture;
}

class ParticleVolume {
  time = 0;
  aspect = 1;
  distance = 1.5;
  visible = true;
  still = false;
  /** Been on screen yet — and whether the entrance is waiting for that */
  seen = false;
  introPending = false;

  constructor(host, { shape = "gear", surface, view } = {}) {
    this.host = host;
    // The section around the canvas — the canvas reaches up behind whatever sits above the box in it
    this.section = host.parentElement ?? host;
    // Moving over any of this stirs the particles: the section, unless told otherwise
    this.surface = surface ?? this.section;
    // Where in the box the shape sits (see updateView); the page can change it at any time
    this.view = view ?? { left: 0, width: 1, scale: 1 };

    // Absolute, so the drawing buffer's size never feeds back into the layout; setSize() makes it
    // taller than its box, up behind the heading, so particles never meet an edge there
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;left:0;bottom:0;pointer-events:none";
    // Throws without WebGL 2 — createParticleVolume() catches it
    this.renderer = new WebGLRenderer({
      canvas,
      alpha: false,
      antialias: false,
      stencil: false,
      depth: false,
      powerPreference: "high-performance",
    });
    this.renderer.autoClear = false;
    this.renderer.setClearColor(0x000000, 0);
    host.append(canvas);

    const size = Math.max(Math.ceil(Math.sqrt(IGLOO.particles) / 4) * 4, 4);
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(IGLOO.fov, 1, 0.1, 100);
    this.pass = new Pass();
    this.fluid = new Fluid(this.renderer, this.pass);

    // Simulation: positions (xyz + shade) and velocities (xyz + smoothed speed), from anywhere in the cube
    const positions = new Float32Array(size * size * 4);
    const half = IGLOO.cubeSize * 0.5;
    for (let i = 0; i < IGLOO.particles; i++) {
      positions[i * 4] = MathUtils.lerp(-half, half, Math.random());
      positions[i * 4 + 1] = MathUtils.lerp(-half, half, Math.random());
      positions[i * 4 + 2] = MathUtils.lerp(-half, half, Math.random());
      positions[i * 4 + 3] = Math.random();
    }
    this.initial = {
      position: createDataTexture(positions, size),
      velocity: createDataTexture(new Float32Array(size * size * 4), size),
    };
    this.origin = createDataTexture(positions.slice(), size);
    this.read = { ...this.initial };

    // Float targets where the GPU can render to them (nearly all); half floats are coarser but work
    const type = this.renderer.extensions.has("EXT_color_buffer_float") ? FloatType : HalfFloatType;
    const createTarget = () =>
      new WebGLRenderTarget(size, size, {
        count: 2,
        type,
        format: RGBAFormat,
        minFilter: NearestFilter,
        magFilter: NearestFilter,
        depthBuffer: false,
      });
    this.targets = [createTarget(), createTarget()];
    this.current = 0;

    this.volume = createVoxelVolume(shapes[shape] ?? shapes.gear, { resolution: 64, fill: IGLOO.volumeFill });

    this.simulation = createPassMaterial({
      uniforms: {
        tTexture1: { value: null },
        tTexture2: { value: null },
        tOrig: { value: this.origin },
        tVel: { value: null },
        uViewMatrix: { value: new Matrix4() },
        uModelMatrix: { value: new Matrix4() },
        uProjMatrix: { value: new Matrix4() },
        uCubeSize: { value: IGLOO.cubeSize },
        tVolume: { value: this.volume },
        uVolumeScale: { value: IGLOO.volumeScale },
        uLightPos: { value: new Vector3(...IGLOO.light) },
        uInteractForce: { value: 0 },
        uShimmer: { value: SHIMMER },
        uAdditionalNoise: { value: 0 },
        uShowNoise: { value: 1 },
        time: { value: 0 },
        dtRatio: { value: 1 },
      },
      fragmentShader: simulationShader,
    });

    // Particles: one point per particle, reading its texel of the simulation textures
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(IGLOO.particles * 3), 3));
    const texuv = new Float32Array(IGLOO.particles * 2);
    for (let i = 0; i < IGLOO.particles; i++) {
      texuv[i * 2] = (i % size) / size + 0.5 / size;
      texuv[i * 2 + 1] = Math.floor(i / size) / size + 0.5 / size;
    }
    geometry.setAttribute("texuv", new BufferAttribute(texuv, 2));

    this.material = new ShaderMaterial({
      uniforms: {
        resolution: { value: new Vector2(1, 1) },
        tTexture1: { value: null },
        tTexture2: { value: null },
        // Linear values from the CSS tokens' sRGB hex (read below), as THREE.Color holds them
        uColorInitial: { value: new Color(1, 1, 1) },
        uColorLight: { value: new Color(1, 1, 1) },
        uColorDark: { value: new Color(1, 1, 1) },
        uColorFast: { value: new Color(1, 1, 1) },
        uSize: { value: IGLOO.pointSize },
        uLightPos: { value: new Vector3(...IGLOO.light) },
        uVisible: { value: 0 },
        uAlpha: { value: 0 },
        uInitialGlow: { value: 1 },
        uPresence: { value: 1 },
      },
      vertexShader: particleVertexShader,
      fragmentShader: particleFragmentShader,
      depthTest: true,
      depthWrite: true,
      transparent: true,
      blending: CustomBlending,
      blendEquation: AddEquation,
      blendDst: SrcColorFactor,
      blendSrc: SrcAlphaFactor,
    });
    Object.entries(COLOR_TOKENS).forEach(([uniform, property]) => {
      const rgb = readHex(host, property);
      if (rgb) this.material.uniforms[uniform].value.setRGB(...rgb, SRGBColorSpace);
    });

    this.points = new Points(geometry, this.material);
    this.points.frustumCulled = false;
    this.points.layers.enable(BLOOM_LAYER);
    this.scene.add(this.points);

    this.background = this.createBackground();
    this.scene.add(this.background);

    // With the shape away (view.presence 0), the background alone: soft all over, so it's drawn at
    // half the resolution and stretched over the canvas — a quarter of the work, and none of the
    // post-processing — then encoded to sRGB and dithered as the last pass does
    this.backgroundTarget = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
    this.backgroundCopy = new Mesh(
      createFullscreenTriangle(),
      new ShaderMaterial({
        uniforms: { tBackground: { value: this.backgroundTarget.texture } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = vec4(position.xy, 0.0, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          #include <common>
          #include <dithering_pars_fragment>
          uniform sampler2D tBackground;
          varying vec2 vUv;
          void main() {
            gl_FragColor = texture2D(tBackground, vUv);
            #include <colorspace_fragment>
            #include <dithering_fragment>
          }
        `,
        depthTest: false,
        depthWrite: false,
        dithering: true,
      }),
    );
    this.backgroundCopy.frustumCulled = false;
    // In a scene of its own, its shader built now rather than on the first frame without the shape
    this.backgroundCopyScene = new Scene().add(this.backgroundCopy);
    this.renderer.compile(this.backgroundCopyScene, this.camera);

    // The footer's post-processing: its bloom, then SMAA, encoded to sRGB at the end — dithered, as
    // 8-bit colour would band in a gradient this dark
    this.bloomSource = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
    this.composer = new EffectComposer(this.renderer, { frameBufferType: HalfFloatType });
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(
      new EffectPass(
        this.camera,
        new ParticleBloom(this.bloomSource, { blendFunction: BlendFunction.SCREEN, mipmapBlur: true, ...IGLOO.bloom }),
      ),
    );
    const finalPass = new EffectPass(this.camera, new SMAAEffect({ preset: SMAAPreset.HIGH }));
    finalPass.dithering = true;
    this.composer.addPass(finalPass);

    this.tick = this.tick.bind(this);
    this.listen();

    // Motion on, the footer as it plays — its entrance the first time the shape is on screen, as a
    // page may build it ahead of time (the hero's is on screen at once); motion reduced, one settled
    // still frame
    this.motion = gsap.matchMedia();
    this.motion.add(
      { animate: "(prefers-reduced-motion: no-preference)", reduce: "(prefers-reduced-motion: reduce)" },
      ({ conditions }) => {
        if (conditions.reduce) return this.showStill();
        if (this.seen) this.playIntro();
        else this.introPending = true;
        gsap.ticker.add(this.tick);
        return () => {
          this.introPending = false;
          gsap.ticker.remove(this.tick);
        };
      },
    );
  }

  createBackground() {
    const night = readHex(this.host, "--color-night") ?? [0, 0, 0];
    const glow = readHex(this.host, "--color-night-glow") ?? night;
    const mesh = new Mesh(
      createFullscreenTriangle(),
      new ShaderMaterial({
        uniforms: {
          uNightLab: { value: toOklab(night) },
          uGlowLab: { value: toOklab(glow) },
          uTime: { value: 0 },
          uAspect: { value: 1 },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = vec4(position.xy, 0.0, 1.0);
          }
        `,
        fragmentShader: backgroundFragmentShader,
        depthTest: false,
        depthWrite: false,
      }),
    );
    mesh.frustumCulled = false;
    mesh.renderOrder = -1;
    return mesh;
  }

  listen() {
    // The pointer stirs the particles (through the fluid); nothing else follows it
    this.onPointerMove = (event) => {
      const rect = this.renderer.domElement.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = 1 - (event.clientY - rect.top) / rect.height;
      this.fluid.pointer.position.set(x, y);
    };
    this.onClick = () => this.shiver();
    this.surface.addEventListener("pointermove", this.onPointerMove, { passive: true });
    this.surface.addEventListener("click", this.onClick);

    this.setSize(this.host.clientWidth, this.host.clientHeight);
    this.resizeObserver = new ResizeObserver(([entry]) => {
      this.setSize(entry.contentRect.width, entry.contentRect.height);
    });
    this.resizeObserver.observe(this.host);

    // Off screen, nothing is simulated or drawn; the first time on screen, the entrance plays. A busy
    // moment can bring several changes at once, oldest first: the last is where it is now
    this.intersectionObserver = new IntersectionObserver((entries) => {
      this.visible = entries.at(-1).isIntersecting;
      if (!this.visible) return;
      this.seen = true;
      if (this.introPending) {
        this.introPending = false;
        this.playIntro();
      }
    });
    this.intersectionObserver.observe(this.host);
  }

  /** `width` × `height`: the host's box, which the shape is centred in */
  setSize(width, height) {
    if (!width || !height) return;

    // The canvas reaches from the box's bottom up to the top of the section, behind the heading
    const lift = Math.max(0, this.host.getBoundingClientRect().top - this.section.getBoundingClientRect().top);
    const canvasHeight = height + lift;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(pixelRatio);
    // Sizes the canvas (CSS too: a canvas doesn't stretch between left / right like a box would)
    this.composer.setSize(width, canvasHeight);
    this.bloomSource.setSize(Math.round(width * pixelRatio), Math.round(canvasHeight * pixelRatio));
    this.backgroundTarget.setSize(
      Math.max(1, Math.round((width * pixelRatio) / 2)),
      Math.max(1, Math.round((canvasHeight * pixelRatio) / 2)),
    );
    this.aspect = width / canvasHeight;

    // The canvas is the top of a taller view, centred on the box, the part below unseen
    const fullHeight = height + 2 * lift;
    this.box = { width, height, fullHeight, canvasHeight };
    this.updateView();

    // The footer's point size reads the height its field of view spans
    this.material.uniforms.resolution.value.set(width * pixelRatio, fullHeight * pixelRatio);
    this.background.material.uniforms.uAspect.value = this.aspect;

    if (this.still) {
      this.updateCamera();
      this.render();
    }
  }

  /**
   * Fits the shape into its part of the box — `view.left` across `view.width` (shares of the box's
   * width), `view.scale` times its usual size where that part leaves room — centres the view on it,
   * and turns it `view.turn` radians about its upright axis (+ faces it to the screen's right). Only
   * the particles move: the background fills the canvas wherever the shape is. As `view.presence`
   * falls from 1 the particles fade; at 0 they aren't drawn at all — the background alone — and
   * hold still till they're back.
   */
  updateView() {
    if (!this.box) return;
    const { width, height, fullHeight, canvasHeight } = this.box;
    const { left = 0, width: share = 1, scale = 1, turn = 0, presence = 1 } = this.view;

    this.points.visible = presence > 0;
    this.material.uniforms.uPresence.value = MathUtils.clamp(presence, 0, 1);

    // Turned whole, particles and all, so it stays crisp; the simulation reads the turn from matrixWorld
    this.points.rotation.y = turn;
    this.points.updateMatrixWorld();

    // A share of the box's height, or of the part's width when that's narrower
    const shapeSize = (IGLOO.cubeSize / IGLOO.volumeScale) * IGLOO.volumeFill;
    const pixelsPerUnit = Math.min(FRAME.heightShare * height * scale, FRAME.widthShare * share * width) / shapeSize;
    this.distance = fullHeight / pixelsPerUnit / 2 / Math.tan(MathUtils.degToRad(IGLOO.fov / 2));

    // Sliding the visible window the other way puts the shape at the part's centre
    const offset = (left + share / 2 - 0.5) * width;
    this.camera.aspect = width / fullHeight;
    this.camera.setViewOffset(width, fullHeight, -offset, 0, width, canvasHeight);
  }

  /**
   * The footer's entrance, 2 seconds in all (the footer's took about 5): the particles gather
   * unseen for a moment, glow in white as they shimmer onto the shape, then settle into its
   * shading — and from then on the pointer can stir them. The shimmer calms half a second before
   * the end, so the particles have landed by then.
   */
  playIntro() {
    const { uVisible, uAlpha, uInitialGlow } = this.material.uniforms;
    const { uShowNoise, uInteractForce } = this.simulation.uniforms;
    gsap
      .timeline({ delay: 0.3 })
      .set(uVisible, { value: 1 }, 0)
      .fromTo(uAlpha, { value: 0 }, { value: 1, duration: 1.1, ease: "power2.inOut" }, 0)
      .fromTo(uShowNoise, { value: 1 }, { value: 0, duration: 0.6, ease: "power1.inOut" }, 0.6)
      .fromTo(uInitialGlow, { value: 1 }, { value: 0, duration: 0.5, ease: "power1.inOut" }, 1.2)
      .fromTo(uInteractForce, { value: 0 }, { value: 1, duration: 0.5, ease: "power1.inOut" }, 1.2);
  }

  /** Reduced motion: settle the particles on the shape, face on, and draw them — and the background — once */
  showStill() {
    this.still = true;
    this.material.uniforms.uVisible.value = 1;
    this.material.uniforms.uAlpha.value = 1;
    this.material.uniforms.uInitialGlow.value = 0;
    this.simulation.uniforms.uShowNoise.value = 0;
    this.simulation.uniforms.uInteractForce.value = 0;
    this.updateCamera();
    for (let i = 0; i < SETTLE_FRAMES; i++) this.simulate(1);
    this.render();
    // Once more when SMAA's lookup images (loaded on their own) are in
    gsap.delayedCall(0.5, () => this.render());

    // The page can still move the shape: then it's drawn once more, where it now sits — one step
    // of the simulation relights it for its new turn
    let drawn = "";
    const redrawMoved = () => {
      const { left, width, scale, turn, presence } = this.view;
      const place = `${left} ${width} ${scale} ${turn} ${presence}`;
      if (place === drawn) return;
      drawn = place;
      this.updateCamera();
      if (this.points.visible) this.simulate(1);
      this.render();
    };
    gsap.ticker.add(redrawMoved);
    return () => {
      this.still = false;
      gsap.ticker.remove(redrawMoved);
    };
  }

  /** A click: the burst of noise the footer's particles gave when it switched links */
  shiver() {
    if (this.still) return;
    gsap.fromTo(
      this.simulation.uniforms.uAdditionalNoise,
      { value: 1 },
      { value: 0, duration: 0.5, ease: "power2.inOut", overwrite: true },
    );
  }

  tick(_time, deltaTime) {
    // Off screen, or covered (the page sets view.hidden), nothing is simulated or drawn
    if (!this.visible || this.view.hidden) return;
    // In 60fps frames, capped (as the Igloo engine's) so a long pause doesn't fling the particles
    const ratio = Math.min(deltaTime / (1000 / 60), 5);
    this.time += deltaTime / 1000;
    this.updateCamera();
    // Particles away (view.presence 0): the background drifts on alone, nothing else is simulated
    if (this.points.visible) {
      this.fluid.step(this.time, ratio, this.aspect);
      this.simulate(ratio);
    }
    this.render(deltaTime / 1000);
  }

  /**
   * A fixed camera on the shape's −z side, as in the footer (world −x is screen right). The
   * footer's leaned toward the pointer and drifted; this one only follows the view, when the page
   * moves the shape.
   */
  updateCamera() {
    this.updateView();
    this.camera.position.set(0, 0, -this.distance);
    this.camera.lookAt(0, 0, 0);
    this.camera.updateMatrixWorld();
  }

  simulate(ratio) {
    const { uniforms } = this.simulation;
    const target = this.targets[this.current];
    uniforms.tTexture1.value = this.read.position;
    uniforms.tTexture2.value = this.read.velocity;
    uniforms.tVel.value = this.fluid.texture;
    uniforms.uModelMatrix.value.copy(this.points.matrixWorld);
    uniforms.uViewMatrix.value.copy(this.camera.matrixWorldInverse);
    uniforms.uProjMatrix.value.copy(this.camera.projectionMatrix);
    uniforms.time.value = this.time;
    uniforms.dtRatio.value = ratio;
    this.pass.render(this.renderer, this.simulation, target);

    const [position, velocity] = target.textures;
    this.read = { position, velocity };
    this.material.uniforms.tTexture1.value = position;
    this.material.uniforms.tTexture2.value = velocity;
    this.current = 1 - this.current;

    // The starting cube is only ever read once
    if (this.initial) {
      this.initial.position.dispose();
      this.initial.velocity.dispose();
      this.initial = null;
    }
  }

  render(deltaSeconds = 0) {
    const { renderer, camera } = this;
    this.background.material.uniforms.uTime.value = this.time * DRIFT_SPEED;

    // No particles drawn (view.presence 0): the background alone, at half the resolution (see backgroundTarget)
    if (!this.points.visible) {
      renderer.setRenderTarget(this.backgroundTarget);
      renderer.render(this.background, camera);
      renderer.setRenderTarget(null);
      renderer.render(this.backgroundCopyScene, camera);
      return;
    }

    // The particles alone, for the bloom to glow from
    camera.layers.set(BLOOM_LAYER);
    renderer.setRenderTarget(this.bloomSource);
    renderer.clear();
    renderer.render(this.scene, camera);
    camera.layers.set(0);

    this.composer.render(deltaSeconds);
  }

  dispose() {
    this.motion.revert();
    gsap.ticker.remove(this.tick);
    gsap.killTweensOf([this.simulation.uniforms.uAdditionalNoise]);
    this.surface.removeEventListener("pointermove", this.onPointerMove);
    this.surface.removeEventListener("click", this.onClick);
    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();

    this.composer.dispose();
    this.bloomSource.dispose();
    this.backgroundTarget.dispose();
    this.fluid.dispose();
    this.pass.dispose();
    this.targets.forEach((target) => target.dispose());
    [this.initial?.position, this.initial?.velocity, this.origin, this.volume].forEach((texture) => texture?.dispose());
    [this.points, this.background, this.backgroundCopy].forEach(({ geometry, material }) => {
      geometry.dispose();
      material.dispose();
    });
    this.simulation.dispose();
    this.renderer.dispose();
    // Free the GPU context now rather than whenever the browser gets to it
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}

/** Starts a particle shape in `host` (an element that fills its section) — null without WebGL 2 */
export function createParticleVolume(host, options) {
  try {
    return new ParticleVolume(host, options);
  } catch (error) {
    console.warn("ParticleVolume could not start:", error);
    return null;
  }
}
