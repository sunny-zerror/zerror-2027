import {
  Color,
  CustomBlending,
  Data3DTexture,
  DataTexture,
  DataUtils,
  DoubleSide,
  FloatType,
  HalfFloatType,
  LinearFilter,
  Matrix4,
  MaxEquation,
  Mesh,
  NearestFilter,
  OrthographicCamera,
  Raycaster,
  RepeatWrapping,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  TextureLoader,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
} from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { glslFalloff } from "@/lib/webgl/glsl";
import { MOON } from "@/lib/webgl/planet/crystals";
import { fogBodyUniforms, glslFogBody } from "@/lib/webgl/planet/fog";
import { WIND_URL } from "@/lib/webgl/planet/night";
import { FINISH } from "@/lib/webgl/planet/post";

/*
 * The IGLOO clone's planet surface, as igloo.inc has it (the user, 2026-12-10: "use the same planet
 * surface that is used in the Igloo website"): its snow-covered ground — the mound the igloo stood
 * on and five more round it — its two ground patches and its five mountains in their haze, each
 * where its scene puts it, drawn with its own shaders (Ground.js, GroundSansIgloo.js, GroundPatch.js,
 * Mountain.js — verbatim): its baked snow, the blue glow of its ground under the gate, its intro
 * (the triangles' shockwave and the land coming in behind it, driven by brick-world/intro.js), the
 * mountains' fog. Its glow holds still (the user, 2026-12-10: "sometimes my surface becomes light,
 * sometimes dark"): the clone's glow breathing on a sine and following the pointer are left out.
 * Its wind's streaks of snow blowing over the ground are in (the user, 2026-12-10, late: "just add
 * that wind type snow movement" — its falling snow, SnowParticles.js, stays out). The night's fog
 * (NIGHT, FLOW) lies over it, holding still.
 *
 * One model holds it all (IGLOO_LAND: its meshes, decoded from the clone's Draco; its textures,
 * from its Basis KTX2, as WebP inside it; its scene's colour LUT, in its extras — baked by
 * E:/claude-scratch/hero-land/bake-igloo.mjs). Two changes, as the gate stands where the igloo did:
 * the ground under it is the clone's ground without the igloo's footprint (its sans-igloo colour —
 * the igloo's shadow ring was baked into the other), and the gate's own feet shade the snow round
 * them, the crystals' blue lying on it.
 *
 * The clone's finish is applied to it here — its frame's diagonal darkening and its LUT — and then
 * this hero's own finish (planet/post.js: exposure, AgX) undone, so what reaches the screen is the
 * surface as igloo.inc shows it; the hero's bloom, vignette and grain still lie over it.
 */

/**
 * The model (and a lighter one for phones: its textures at half the size); its frame in the hero's —
 * turned so the clone's camera looks across it the way the hero's does (`turn`), raised so the
 * floor the igloo stood on is the gate's ground (`lift`)
 */
export const IGLOO_LAND = {
  url: "/models/home/hero/igloo-land.glb",
  small: "/models/home/hero/igloo-land-small.glb",
  turn: Math.PI / 4,
  lift: 0.535,
};

/**
 * The model's meshes come quantized (KHR_mesh_quantization): a piece's `position` runs −1…1 and its
 * node carries the rest. The clone's wind reads heights in its own mesh units, so per kind of piece
 * (offset x, y, z, scale — read off the bake's nodes: the igloobase stands unturned at the origin,
 * terrainpatch1 unturned at its place) they're worked back out for it
 */
const QUANTIZED = {
  base: [0.24088, -0.168546, -0.666074, 11.442766],
  terrain: [0.24088, -0.168546, -0.666074, 11.442766],
  patch: [0, 0, 0, 0.5],
};

/** The gate's feet shading the snow round them (how far out, how dark); the crystals' blue on it (how strongly, per unit of a cluster's size) */
const SITE = { foot: [0.35, 0.5], crystals: 0.16 };

/**
 * Night (the user, 2026-12-10: "make the surface dark… a night theme… the smoky, foggy, dusky
 * flowing environment… flowing from left to right"): after the clone's grade the surface is
 * brought down to moonlight — `level` of its light, cooled by `tint` (linear, on the screen) — and
 * the clone's wind whitens the snow after that, not before (its own way, before its LUT, the night
 * swallows it): towards `wind.color` (moonlit snow, linear, on the screen) by its amount × `strength`
 * — not on the ground but on a see-through copy of it `wind.lift` units above (the user, 2026-12-10:
 * "too close to my ground surface, make it 50cm above"; 0.33 ≈ 50 cm at the clone's scale, where the
 * hero's eye, 0.6 over the gate's ground, stands ≈ 90 cm up — it must stay under the eye);
 * it lies under a night fog (planet/fog.js; the user, later that day: "make it look like real
 * fog… like real dust flowing"): its colour (linear, on the screen) where it hides everything,
 * `density` per unit of sightline at `base` height (the hero's world, the land at rest), thinning
 * `thins` per unit up, `glow` brighter towards the moon. It lies in billows along the wind over the
 * ground (FLOW): `stir` from its thinnest to its thickest; its three layers' sizes (per unit) —
 * drawn out along the wind (`stretch`). They used to flow (`speed` units a second, handing over
 * every `period` s); since the user's 2026-12-10 ask (no wind-type movement) they're read at one
 * fixed time and hold still. `noise` is the wind texture's mean and spread (linear) once the layers
 * are summed, to even it out to.
 */
const NIGHT = {
  level: 0.1,
  tint: [0.8, 0.9, 1.15],
  wind: { color: [0.32, 0.35, 0.44], strength: 6, lift: 0.5 },
  fog: {
    color: [0.09, 0.105, 0.15],
    density: 0.3,
    base: 0,
    thins: 3.5,
    glow: 0.8,
    stir: [0.1, 2.2],
    sizes: [0.11, 0.26, 0.6],
    stretch: 0.45,
    speed: 0.45,
    period: 2.6,
    noise: [0.207, 0.058],
  },
};

/**
 * The wind the fog rides (worked out once the land is in, from its heights seen from above):
 * over `area` (x, z, width, depth — the hero's world) at `size`² cells (`small` on phones), it blows
 * left to right, feeling the ground smoothed over `smooth` units; up a slope steeper than `steep[0]`
 * it gives up to `climb` of its climb by `steep[1]` and goes round instead, and it runs down into
 * the hollows (`drain`); a hollow is the ground below its mean over `broad` units. It parts round
 * what stands on the ground: the gate's piers (`pier`, of a footprint's half-diagonal) — as long as
 * they stand — and the crystal clusters (`crystal`: units, and per unit of a cluster's size). Over
 * `edge` cells at the area's edge it eases back to a plain left-to-right.
 */
/** The most crystal clusters the land knows of (their light on it, the fog parting round them) */
const CRYSTAL_MAX = 9;

const FLOW = {
  area: [-28, -44, 56, 54],
  size: 256,
  small: 128,
  smooth: 0.5,
  broad: 4,
  steep: [0.05, 0.6],
  climb: 0.9,
  drain: 0.5,
  pier: 1.05,
  crystal: [0.12, 0.13],
  edge: 8,
};

/**
 * glslFinishUndone on the CPU: the light that planet/post.js's finish (its exposure and AgX) turns
 * into `display` (linear rgb) — for colours other pieces mix in before that finish (the fog's)
 */
function lightFor(display) {
  // GLSL's mat3s, column by column
  const times = (m, v) => [0, 1, 2].map((r) => m[0][r] * v[0] + m[1][r] * v[1] + m[2][r] * v[2]);
  const fromRec2020Undone = [
    [0.62740944, 0.06912484, 0.01642336],
    [0.32926025, 0.91954861, 0.08804785],
    [0.04327189, 0.01132077, 0.89561671],
  ];
  const outsetUndone = [
    [0.89979696, 0.11142099, 0.11142099],
    [0.08719962, 0.87557559, 0.08719962],
    [0.01300342, 0.01300342, 0.80137939],
  ];
  const insetUndone = [
    [1.19744108, -0.19647463, -0.14655742],
    [-0.14426151, 1.35409513, -0.10828406],
    [-0.05317956, -0.15762051, 1.25484148],
  ];
  const toRec2020Undone = [
    [1.66051228, -0.12456346, -0.0181675],
    [-0.58770468, 1.13294912, -0.10055959],
    [-0.07286637, -0.00827236, 1.11871703],
  ];
  const [minEv, maxEv] = [-12.47393, 4.026069];
  const curve = (x) =>
    15.5 * x ** 6 - 40.14 * x ** 5 + 31.96 * x ** 4 - 6.868 * x ** 3 + 0.4298 * x ** 2 + 0.1191 * x - 0.00232;
  const curveUndone = (y) => {
    let [low, high] = [0, 1];
    for (let i = 0; i < 24; i++) {
      const middle = (low + high) / 2;
      if (curve(middle) < y) low = middle;
      else high = middle;
    }
    return (low + high) / 2;
  };
  let c = times(
    fromRec2020Undone,
    display.map((v) => Math.min(1, Math.max(0, v))),
  );
  c = times(
    outsetUndone,
    c.map((v) => Math.max(v, 0) ** (1 / 2.2)),
  );
  c = c.map((v) => 2 ** (curveUndone(v) * (maxEv - minEv) + minEv));
  return times(toRec2020Undone, times(insetUndone, c)).map((v) => Math.min(v / FINISH.exposure, BRIGHTEST));
}

/**
 * The most light the surface sends into the hero's finish (in its scene's units): AgX reaches its
 * last few percent of white only from light without end — held here (≈ sRGB 0.92 on the screen)
 */
const BRIGHTEST = 2.5;

/** The clone's 3D LUT colour grading (its shader chunks, verbatim) */
const glslLUT = /* glsl */ `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp sampler3D;
#else
precision mediump sampler3D;
#endif
vec3 LUTLinearTosRGB(in vec3 value){return mix(pow(value.rgb,vec3(0.41666))*1.055-vec3(0.055),value.rgb*12.92,vec3(lessThanEqual(value.rgb,vec3(0.0031308))));}vec3 LUTsRGBToLinear(in vec3 value){return mix(pow(value.rgb*0.9478672986+vec3(0.0521327014),vec3(2.4)),value.rgb*0.0773993808,vec3(lessThanEqual(value.rgb,vec3(0.04045))));}vec3 apply3DLUTTetrahedral(vec3 color,sampler3D lutTexture,float lutSize,float lutIntensity){float scale=lutSize-1.0;float offset=0.0;float texelSize=1.0/lutSize;vec3 col=LUTLinearTosRGB(color);vec3 rgb=clamp(col,0.0,1.0)*scale+offset;vec3 p=floor(rgb);vec3 f=rgb-p;vec3 v1=(p+0.5)*texelSize;vec3 v4=(p+1.5)*texelSize;vec3 v2,v3;vec3 frac;if(f.r>=f.g){if(f.g>f.b){frac=f.rgb;v2=vec3(v4.x,v1.y,v1.z);v3=vec3(v4.x,v4.y,v1.z);}else if(f.r>=f.b){frac=f.rbg;v2=vec3(v4.x,v1.y,v1.z);v3=vec3(v4.x,v1.y,v4.z);}else{frac=f.brg;v2=vec3(v1.x,v1.y,v4.z);v3=vec3(v4.x,v1.y,v4.z);}}else{if(f.b>f.g){frac=f.bgr;v2=vec3(v1.x,v1.y,v4.z);v3=vec3(v1.x,v4.y,v4.z);}else if(f.r>=f.b){frac=f.grb;v2=vec3(v1.x,v4.y,v1.z);v3=vec3(v4.x,v4.y,v1.z);}else{frac=f.gbr;v2=vec3(v1.x,v4.y,v1.z);v3=vec3(v1.x,v4.y,v4.z);}}vec4 n1=texture(lutTexture,v1);vec4 n2=texture(lutTexture,v2);vec4 n3=texture(lutTexture,v3);vec4 n4=texture(lutTexture,v4);vec4 weights=vec4(1.0-frac.x,frac.x-frac.y,frac.y-frac.z,frac.z);vec4 result=weights*mat4(vec4(n1.r,n2.r,n3.r,n4.r),vec4(n1.g,n2.g,n3.g,n4.g),vec4(n1.b,n2.b,n3.b,n4.b),vec4(1.0));return LUTsRGBToLinear(mix(col,result.rgb,lutIntensity));}`;

/**
 * planet/post.js's finish undone: the light that its exposure and AgX (contrast 1) turn into
 * `display` (linear) — each of AgX's steps backwards (its matrices inverted, its curve solved by
 * halving), exact to the last bit for any colour it can make
 */
const glslFinishUndone = /* glsl */ `
  uniform float uExposure;
  uniform float uBrightest;
  float agxCurve(float x) {
    float x2 = x * x;
    float x4 = x2 * x2;
    return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
  }
  float agxCurveUndone(float y) {
    float low = 0.0;
    float high = 1.0;
    for (int i = 0; i < 16; i++) {
      float middle = 0.5 * (low + high);
      if (agxCurve(middle) < y) low = middle;
      else high = middle;
    }
    return 0.5 * (low + high);
  }
  vec3 finishUndone(vec3 display) {
    const mat3 fromRec2020Undone = mat3(vec3(0.62740944, 0.06912484, 0.01642336), vec3(0.32926025, 0.91954861, 0.08804785), vec3(0.04327189, 0.01132077, 0.89561671));
    const mat3 outsetUndone = mat3(vec3(0.89979696, 0.11142099, 0.11142099), vec3(0.08719962, 0.87557559, 0.08719962), vec3(0.01300342, 0.01300342, 0.80137939));
    const mat3 insetUndone = mat3(vec3(1.19744108, -0.19647463, -0.14655742), vec3(-0.14426151, 1.35409513, -0.10828406), vec3(-0.05317956, -0.15762051, 1.25484148));
    const mat3 toRec2020Undone = mat3(vec3(1.66051228, -0.12456346, -0.0181675), vec3(-0.58770468, 1.13294912, -0.10055959), vec3(-0.07286637, -0.00827236, 1.11871703));
    const float minEv = -12.47393;
    const float maxEv = 4.026069;
    vec3 c = fromRec2020Undone * clamp(display, 0.0, 1.0);
    c = outsetUndone * pow(max(c, 0.0), vec3(1.0 / 2.2));
    c = vec3(agxCurveUndone(c.r), agxCurveUndone(c.g), agxCurveUndone(c.b));
    c = exp2(c * (maxEv - minEv) + minEv);
    // AgX only reaches its brightest, purest colours from light without end: held at uBrightest, so
    // the clone's white-hot intro blues and the wind's whitest streaks don't bloom into a blaze
    return min(toRec2020Undone * (insetUndone * c) / uExposure, vec3(uBrightest));
  }
`;

/**
 * The night's fog (NIGHT, FLOW; its body: planet/fog.js), for a pixel at `at` (the hero's world,
 * the land at rest): the wind over the ground there, the two places its noise is read for the two
 * copies of it carried along that wind, and how thick its billows are there
 */
const glslFog = /* glsl */ `
  ${glslFogBody}

  uniform float time;
  uniform float uWorld;
  uniform sampler2D tFog;
  uniform vec4 uFog;
  uniform vec4 uFogDrift;
  uniform vec3 uFogSizes;
  uniform sampler2D tFlow;
  uniform vec4 uFlowArea;
  uniform vec4 uObstacles[${2 + CRYSTAL_MAX}];

  // The wind over the ground (x, z: the ground's own, baked — FLOW — then parted round the piers
  // and the crystals, each a cylinder in an even stream: z its reach, w how much it stands) and how
  // deep a hollow this is (z)
  vec3 groundWind(vec3 at) {
    vec4 flow = texture2D(tFlow, (at.xz - uFlowArea.xy) * uFlowArea.zw);
    vec2 around = vec2(0.0);
    for (int i = 0; i < ${2 + CRYSTAL_MAX}; i++) {
      vec2 r = at.xz - uObstacles[i].xy;
      float reach = uObstacles[i].z * uObstacles[i].z * uObstacles[i].w;
      float d2 = max(dot(r, r), 1e-4);
      vec2 n = r * inversesqrt(d2);
      around -= reach / max(d2, reach + 1e-4) * (2.0 * dot(flow.xy, n) * n - flow.xy);
    }
    return vec3(flow.xy + around, flow.z);
  }

  // Where its two copies read the noise (xy, zw): each carried along the wind a period from where it
  // starts — a fresh start each time — handing over to the other as it ends
  vec4 fogPlaces(vec3 at, vec2 wind) {
    float cycle = uFogDrift.w / uFogDrift.y;
    vec2 travel = wind * uFogDrift.x * uFogDrift.y;
    vec2 stretch = vec2(uFogDrift.z, 1.0);
    vec2 a = (at.xz - travel * fract(cycle)) * stretch + floor(cycle) * vec2(5.3, 2.9);
    vec2 b = (at.xz - travel * fract(cycle + 0.5)) * stretch + floor(cycle + 0.5) * vec2(5.3, 2.9) + vec2(9.1, 4.3);
    return vec4(a, b);
  }

  // Its three layers of the wind's noise, evened out (its mean 0, its spread 1)
  float fogLayers(vec2 at) {
    float layers = texture2D(tFog, at * uFogSizes.x).r * 0.4;
    layers += texture2D(tFog, at * uFogSizes.y + vec2(0.31, 0.17)).r * 0.35;
    layers += texture2D(tFog, at * uFogSizes.z + vec2(0.67, 0.53)).r * 0.25;
    return (layers - uFog.z) / uFog.w;
  }

  // How thick its billows are (from its thinnest, uFog.x, to its thickest, uFog.y): the two copies
  // blended — kept as contrasty as either, so it never breathes
  float fogStir(vec4 places) {
    float w = abs(fract(uFogDrift.w / uFogDrift.y) * 2.0 - 1.0);
    float drift = mix(fogLayers(places.xy), fogLayers(places.zw), w) * inversesqrt(w * w + (1.0 - w) * (1.0 - w));
    return mix(uFog.x, uFog.y, smoothstep(-1.4, 1.6, drift));
  }
`;

/**
 * What every piece shares: the clone's globals (resolution, time — its UBO's names), our side of it
 * (the world falling away, the gate's feet and the crystals' light, `vSitePos` the hero's world less
 * the land's sink), and the screen it ends on: the clone's finish (its diagonal darkening — faded
 * in by the intro, `uGrade` — and its LUT), ours undone
 */
const glslShared = /* glsl */ `
  ${glslLUT}
  ${glslFinishUndone}

  ${glslFog}

  uniform vec2 resolution;
  uniform float uGrade;
  uniform sampler3D tLUT;
  uniform float uLUTSize;
  uniform vec4 uFootprint;
  uniform vec2 uFoot;
  uniform vec4 uCrystals[${CRYSTAL_MAX}];
  uniform vec3 uCrystalColor;
  uniform vec4 uNight;
  uniform vec3 uFogColor;
  uniform float uSink;
  uniform vec4 uSnowWind;
  varying vec3 vSitePos;

  // How far the clone's wind whitens the snow here (its ground pieces set it; NIGHT.wind)
  float snowWind = 0.0;

  // The gate's piers shading the snow round their feet
  vec3 onSite(vec3 color) {
    vec2 q = vec2(abs(vSitePos.x) - uFootprint.x, vSitePos.z);
    vec2 d = abs(q) - uFootprint.yz;
    float dist = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
    return color * (1.0 - uFoot.y * (1.0 - smoothstep(0.0, uFoot.x, dist)));
  }

  // The fog between the eye and here: its body (planet/fog.js), in billows laid along the wind over
  // the ground — held still (uFogDrift.w: a fixed time) — and lying deeper in the hollows
  vec3 underFog(vec3 shown) {
    vec3 at = vSitePos + vec3(0.0, uSink, 0.0);
    vec3 wind = groundWind(vSitePos);
    float stir = fogStir(fogPlaces(vSitePos, wind.xy)) * clamp(1.0 + wind.z * 0.8, 0.5, 1.5);
    return mix(shown, uFogColor * fogGlow(at), fogThrough(at, stir));
  }

  vec3 onScreen(vec3 color) {
    vec2 screenUv = gl_FragCoord.xy / resolution;
    float gradient = mix(1.0, mix(0.8, 1.0, (screenUv.x + screenUv.y) * 0.5), uGrade);
    // The clone's grade, then night: moonlight, the crystals' blue on the snow, the fog
    vec3 shown = apply3DLUTTetrahedral(color * gradient, tLUT, uLUTSize, 1.0) * uNight.x * uNight.yzw;
    for (int i = 0; i < ${CRYSTAL_MAX}; i++) {
      vec3 toCrystal = uCrystals[i].xyz - vSitePos;
      shown += uCrystalColor * uCrystals[i].w / (1.0 + dot(toCrystal, toCrystal) * 6.0);
    }
    return finishUndone(underFog(shown));
  }

  // What a ground piece draws: the snow — or, as the wind's sheet (WIND_SHEET, NIGHT.wind.lift above
  // it), only the wind's streaks of snow, moonlit, in the fog
  vec4 landColor(vec3 color, vec3 introColor, float alpha) {
  #ifdef WIND_SHEET
    float streak = clamp(snowWind * uSnowWind.w, 0.0, 1.0) * clamp(alpha, 0.0, 1.0);
    if (streak < 0.004) discard;
    return vec4(finishUndone(underFog(uSnowWind.rgb)), streak * uWorld);
  #else
    return vec4(onScreen(onSite(color)) + clamp(introColor, 0.0, 1.0), alpha * uWorld);
  #endif
  }
`;

/**
 * Where a vertex is: in the clone's world (its effects are worked out there — the wind's sheet reads
 * them off the ground under it) and in ours (the gate's, the crystals', the fog's — the sheet's own
 * height); `placed` puts it on the screen, the sheet `uWindLift` up
 */
const glslPlace = /* glsl */ `
  uniform mat4 uLandInverse;
  uniform float uSink;
  uniform float uWindLift;
  varying vec3 vSitePos;
  vec3 cloneWorld(vec3 position) {
    return (uLandInverse * modelMatrix * vec4(position, 1.0)).xyz;
  }
  vec3 siteWorld(vec3 position) {
    vec3 at = (modelMatrix * vec4(position, 1.0)).xyz - vec3(0.0, uSink, 0.0);
  #ifdef WIND_SHEET
    at.y += uWindLift;
  #endif
    return at;
  }
  vec4 placed(vec3 position) {
    vec4 at = modelMatrix * vec4(position, 1.0);
  #ifdef WIND_SHEET
    at.y += uWindLift;
  #endif
    return projectionMatrix * viewMatrix * at;
  }
`;

/**
 * The clone's intro: its triangles' shockwave and the land coming in behind it (each of its ground
 * shaders, verbatim — but for its light: kept aside, `introColor`, and added after the clone's
 * finish rather than through it, as this hero always showed it: its LUT and AgX would wash the
 * blue to white)
 */
const glslGroundIntro = /* glsl */ `
                    if (uProgress2 < 1.0) {
                        // reduce alpha to zero so we can composite layers onto it
                        alpha *= 0.0;

                        // create input textures and values
                        float noise = texture2D(tNoise, vWorldPos.xz * 0.07).r;
                        float triangles = texture2D(tTriangles, vWorldPos.xz * 0.25).r;
                        vec3 blue = vec3(0.3, 0.45, 1.0);
                        float inputGradient = length(vWorldPos.xz);
                        inputGradient += noise * 3.5;

                        // terrain layer
                        vec3 terrainShockwaveColor = vec3(0.0);
                        float terrainShockwaveAlpha = 0.0;
                        float terrainFalloff = 1.0 - falloffsmooth(inputGradient, 0.0, 32.0, 8.0, uProgress2);
                        float terrainFalloff2 = 1.0 - falloffsmooth(inputGradient, 0.0, 32.0, 3.0, uProgress2);
                        terrainShockwaveColor += terrainFalloff * triangles * blue * 3.0;
                        terrainShockwaveColor += terrainFalloff2 * blue;
                        terrainShockwaveAlpha += falloff(inputGradient, -0.1, 31.9, 0.1, uProgress2);

                        // triangle layer
                        vec3 triangleShockwaveColor = vec3(0.0);
                        float triangleShockwaveAlpha = 0.0;
                        float triangleFalloff = 1.0 - falloffsmooth(inputGradient, 0.0, 32.0, 10.0, uProgress);
                        triangleShockwaveColor += blue;
                        triangleShockwaveAlpha += falloff(inputGradient, 1.0, 33.0, 0.1, uProgress);
                        triangleShockwaveAlpha *= triangleFalloff;
                        triangleShockwaveAlpha *= triangles;

                        // composite layers
                        introColor += terrainShockwaveColor;
                        alpha += terrainShockwaveAlpha;

                        introColor += triangleShockwaveColor * (1.0 - terrainShockwaveAlpha);
                        alpha += triangleShockwaveAlpha * (1.0 - terrainShockwaveAlpha);
                    }
`;

const glslGroundUniforms = /* glsl */ `
                uniform sampler2D tMap;
                uniform sampler2D tTriangles;
                uniform sampler2D tNoise;

                uniform float uProgress;
                uniform float uProgress2;
                uniform float uTriangleAlpha;
                uniform float uAlpha;
                uniform sampler2D tWind;
                uniform vec4 uLocal;
`;

/**
 * Ground.js — the mound under the gate: its glow (held at its mean, not breathing on a sine nor
 * following the pointer), its wind's streaks of snow, its intro
 */
const BASE = {
  vertexShader: /* glsl */ `
                ${glslPlace}

                varying vec2 vUv;
                varying vec3 vPos;
                varying vec3 vWorldPos;

                uniform float uProgress;
                uniform float uProgress2;
                uniform sampler2D tNoise;

                void main() {
                    vUv = uv;
                    vPos = position;
                    vWorldPos = cloneWorld(position);
                    vSitePos = siteWorld(position);

                    vec3 pos = position;

                    gl_Position = placed(pos);
                }
            `,
  fragmentShader: /* glsl */ `
                ${glslShared}
                ${glslFalloff}

                varying vec2 vUv;
                varying vec3 vPos;
                varying vec3 vWorldPos;

                ${glslGroundUniforms}
                uniform sampler2D tGroundGlow;

                void main() {
                    float alpha = 1.0;

                    vec3 terrainColor = texture2D(tMap, vUv).rgb;

                    // ground glow
                    vec3 glow = texture2D(tGroundGlow, vUv).rgb;
                    terrainColor += glow * 0.5 * terrainColor.r;

                    // wind
                    float t = time;
                    float verticalGrad = (1.0 - clamp((vPos.y * uLocal.w + uLocal.y) * 0.3 + 1.1, 0.0, 1.0));
                    float wind = texture2D(tWind, vWorldPos.xz * 0.15 + vUv * 0.1 + vec2(-t * 0.15, -t * 0.15)).r;
                    wind *= texture2D(tWind, vWorldPos.xz * 0.17 + vUv * 0.1 + vec2(-t * 0.15, -t * 0.15)).r;
                    wind *= verticalGrad;
                    snowWind = wind * 4.0;

                    vec3 color = terrainColor;
                    vec3 introColor = vec3(0.0);

                    // intro animation
                    ${glslGroundIntro}

                    // fade at edges
                    alpha *= 1.0 - smoothstep(0.8, 1.0, length(vPos.xz) * 0.1085);

                    // color safety
                    alpha = clamp(alpha, 0.0, 1.0);
                    color = clamp(color, vec3(0.0), vec3(1.0));

                    // global fade
                    alpha *= uAlpha;

                    gl_FragColor = landColor(color, introColor, alpha);
                }
            `,
};

/** GroundSansIgloo.js — the ground round it: its wind's streaks of snow, its intro (GroundPatch.js is the same but for how it fades at its edge) */
const terrain = (edge) => ({
  vertexShader: /* glsl */ `
                ${glslPlace}

                varying vec2 vUv;
                varying vec3 vPos;
                varying vec3 vWorldPos;

                uniform float uProgress;
                uniform float uProgress2;
                uniform sampler2D tNoise;

                void main() {
                    vUv = uv;
                    vPos = position;
                    vWorldPos = cloneWorld(position);
                    vSitePos = siteWorld(position);

                    vec3 pos = position;

                    gl_Position = placed(pos);
                }
            `,
  fragmentShader: /* glsl */ `
                ${glslShared}
                ${glslFalloff}

                varying vec2 vUv;
                varying vec3 vPos;
                varying vec3 vWorldPos;

                ${glslGroundUniforms}

                void main() {
                    vec3 color = texture2D(tMap, vUv).rgb;
                    vec3 introColor = vec3(0.0);
                    float alpha = 1.0;

                    // wind
                    float t = time;
                    float wind = texture2D(tWind, vWorldPos.xz * 0.1 + vWorldPos.xy * 0.1 + vec2(-t * 0.25, -t * 0.3)).r;
                    float verticalGrad = (1.0 - clamp((vPos.y * uLocal.w + uLocal.y) * 0.5 + 0.75, 0.0, 1.0));
                    wind *= texture2D(tWind, vWorldPos.xz * 0.15 + vWorldPos.xy * 0.15 + vec2(-t * 0.18, -t * 0.225)).r;
                    wind *= verticalGrad;
                    wind *= color.r;
                    wind *= 2.0;
                    snowWind = wind;

                    // intro animation
                    ${glslGroundIntro}

                    // fade at edges
                    alpha = clamp(alpha, 0.0, 1.0);
                    alpha *= ${edge};

                    alpha *= uAlpha;

                    color = clamp(color, vec3(0.0), vec3(1.0));

                    gl_FragColor = landColor(color, introColor, alpha);
                }
            `,
});
const TERRAIN = terrain("1.0 - smoothstep(0.85, 1.0, length(vPos.xz) * 0.1085)");
const PATCH = terrain("1.0 - smoothstep(0.3, 0.48, length(vPos.xz))");

/** Mountain.js — the mountains in their haze (its fog), the intro leaving the far ones be */
const MOUNTAIN = {
  vertexShader: /* glsl */ `
                ${glslPlace}

                varying vec2 vUv;
                varying vec3 vPos;
                varying vec3 vWorldPos;
                varying vec4 vMvPos;

                uniform float uProgress;
                uniform float uProgress2;

                void main() {
                    vUv = uv;
                    vPos = position;
                    vMvPos = modelViewMatrix * vec4(position, 1.0);
                    vWorldPos = cloneWorld(position);
                    vSitePos = siteWorld(position);

                    gl_Position = projectionMatrix * vMvPos;
                }
            `,
  fragmentShader: /* glsl */ `
                ${glslShared}
                ${glslFalloff}

                varying vec2 vUv;
                varying vec3 vPos;
                varying vec4 vMvPos;
                varying vec3 vWorldPos;

                uniform vec3 uColor1;
                uniform vec3 uColor2;
                uniform sampler2D tMap;
                uniform sampler2D tTriangles;
                uniform sampler2D tNoise;

                uniform float uProgress;
                uniform float uProgress2;
                uniform float uTriangleAlpha;
                uniform float uAlpha;

                void main() {
                    // fog gradient
                    vec2 screenUv = gl_FragCoord.xy / resolution;
                    float grad = (screenUv.x + screenUv.y) * 0.5;
                    grad = pow(grad, 2.0);
                    vec3 color1 = uColor1;
                    vec3 color2 = uColor2;
                    vec3 fogColor = mix(color2, color1, grad);

                    vec3 color = texture2D(tMap, vUv).rgb;
                    vec3 introColor = vec3(0.0);
                    float alpha = 1.0;

                    float distanceFog = clamp(-vMvPos.z * 0.005, 0.0, 1.0);
                    float fog = clamp(1.0 - vWorldPos.y * 0.05 - 0.5, 0.0, 1.0);
                    fog += distanceFog * 0.75;

                    // intro animation
                    if (uProgress2 < 1.0) {
                        vec3 originalColor = color;

                        // create input textures and values
                        float noise = texture2D(tNoise, vWorldPos.xz * 0.07).r;
                        float triangles = texture2D(tTriangles, vWorldPos.xz * 0.25).r;
                        vec3 blue = vec3(0.3, 0.45, 1.0);
                        float inputGradient = length(vWorldPos.xz);
                        inputGradient += noise * 3.5;

                        // mask background mountains from effects, so they're always visible
                        float backgroundMountainsMask = smoothstep(32.0, 36.0, inputGradient);
                        float invBackgroundMountainsMask = 1.0 - backgroundMountainsMask;

                        // reduce alpha to zero so we can composite layers onto it
                        alpha = backgroundMountainsMask * uAlpha;

                        // terrain layer
                        vec3 terrainShockwaveColor = vec3(0.0);
                        float terrainShockwaveAlpha = 0.0;
                        float terrainFalloff = 1.0 - falloffsmooth(inputGradient, 0.0, 32.0, 8.0, uProgress2);
                        float terrainFalloff2 = 1.0 - falloffsmooth(inputGradient, 0.0, 32.0, 3.0, uProgress2);
                        terrainShockwaveColor += terrainFalloff * triangles * blue * 3.0;
                        terrainShockwaveColor += terrainFalloff2 * blue;
                        terrainShockwaveAlpha += falloff(inputGradient, -0.1, 31.9, 0.1, uProgress2);

                        // triangle layer
                        vec3 triangleShockwaveColor = vec3(0.0);
                        float triangleShockwaveAlpha = 0.0;
                        float triangleFalloff = 1.0 - falloffsmooth(inputGradient, 0.0, 32.0, 10.0, uProgress);
                        triangleShockwaveColor += blue;
                        triangleShockwaveAlpha += falloff(inputGradient, 1.0, 33.0, 0.1, uProgress);
                        triangleShockwaveAlpha *= triangleFalloff;
                        triangleShockwaveAlpha *= triangles;

                        // composite layers
                        introColor += terrainShockwaveColor * invBackgroundMountainsMask;
                        alpha += terrainShockwaveAlpha * invBackgroundMountainsMask;

                        introColor += triangleShockwaveColor * (1.0 - terrainShockwaveAlpha) * invBackgroundMountainsMask;
                        alpha += triangleShockwaveAlpha * (1.0 - terrainShockwaveAlpha) * invBackgroundMountainsMask;

                        // prevent snapping color at end of animation
                        float endmix = smoothstep(0.8, 1.0, uProgress2);
                        color = mix(color, originalColor, endmix);
                        introColor *= 1.0 - endmix;
                    }

                    // fade at edges
                    alpha = clamp(alpha, 0.0, 1.0);
                    alpha *= 1.0 - smoothstep(0.7, 0.9, length(vPos.xz) * 0.1085);

                    color = clamp(color, vec3(0.0), vec3(1.0));

                    // fog
                    color = mix(color, fogColor * 1.1 + smoothstep(0.5, 1.0, color.r), fog);

                    gl_FragColor = vec4(onScreen(onSite(color)) + clamp(introColor, 0.0, 1.0), alpha * uWorld);
                }
            `,
};

/**
 * The ground's height (the hero's world, raised by HEIGHT_FLOOR: the target is cleared to 0) and
 * how much of the piece shows there (its shader's fade at its edge: from `uEdge.y` to `uEdge.z` of
 * its position's distance from its middle, scaled by `uEdge.x`), drawn from straight above — the
 * most of each where pieces overlap
 */
const HEIGHT_FLOOR = 100;
const HEIGHT_EDGES = { base: [0.1085, 0.8, 1], terrain: [0.1085, 0.85, 1], patch: [1, 0.3, 0.48] };
const HEIGHT_SHADER = {
  vertexShader: /* glsl */ `
    varying float vHeight;
    varying vec2 vPos;
    void main() {
      vHeight = (modelMatrix * vec4(position, 1.0)).y;
      vPos = position.xz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 uEdge;
    varying float vHeight;
    varying vec2 vPos;
    void main() {
      float shows = 1.0 - smoothstep(uEdge.y, uEdge.z, length(vPos) * uEdge.x);
      gl_FragColor = vec4(vHeight + ${HEIGHT_FLOOR.toFixed(1)}, 0.0, 0.0, shows);
    }
  `,
};

/**
 * The ground over FLOW's area, `n`² cells, rows from its far z to its near: `group`'s ground
 * `meshes` drawn from above by `renderer` and read back — `heights` (the topmost where they
 * overlap; where there's none, the nearest: fillGaps) and how much of it `shows` (0–1: its pieces'
 * fades at their edges)
 */
function bakeHeights(renderer, group, meshes, n) {
  const [x0, z0, width, depth] = FLOW.area;
  const camera = new OrthographicCamera(-width / 2, width / 2, depth / 2, -depth / 2, 1, 200);
  // Looking straight down, the image's right +x and its top −z
  camera.position.set(x0 + width / 2, 100, z0 + depth / 2);
  camera.up.set(0, 0, -1);
  camera.lookAt(x0 + width / 2, 0, z0 + depth / 2);
  camera.updateMatrixWorld();
  const target = new WebGLRenderTarget(n, n, { type: FloatType, minFilter: NearestFilter, magFilter: NearestFilter });
  const materials = Object.fromEntries(
    Object.entries(HEIGHT_EDGES).map(([kind, edge]) => [
      kind,
      new ShaderMaterial({
        ...HEIGHT_SHADER,
        uniforms: { uEdge: { value: new Vector3(...edge) } },
        side: DoubleSide,
        depthTest: false,
        depthWrite: false,
        blending: CustomBlending,
        blendEquation: MaxEquation,
      }),
    ]),
  );
  const scene = new Scene();
  const held = meshes.map((mesh) => [mesh, mesh.material, mesh.visible]);
  const clear = { color: renderer.getClearColor(new Color()), alpha: renderer.getClearAlpha() };
  const before = renderer.getRenderTarget();
  const pixels = new Float32Array(n * n * 4);
  try {
    meshes.forEach((mesh) => {
      if (mesh.userData.kind === "mountain") mesh.visible = false;
      else mesh.material = materials[mesh.userData.kind];
    });
    scene.add(group);
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target, 0, 0, n, n, pixels);
  } finally {
    scene.remove(group);
    held.forEach(([mesh, original, visible]) => {
      mesh.material = original;
      mesh.visible = visible;
    });
    renderer.setRenderTarget(before);
    renderer.setClearColor(clear.color, clear.alpha);
    target.dispose();
    Object.values(materials).forEach((material) => material.dispose());
  }

  const heights = new Float32Array(n * n).fill(NaN);
  const shows = new Float32Array(n * n);
  for (let row = 0; row < n; row++)
    for (let column = 0; column < n; column++) {
      // The image's bottom row is the area's near z… its top row's its far: flipped
      const pixel = ((n - 1 - row) * n + column) * 4;
      shows[row * n + column] = pixels[pixel + 3];
      if (pixels[pixel + 3] > 0.001) heights[row * n + column] = pixels[pixel] - HEIGHT_FLOOR;
    }
  return { heights: fillGaps(heights, n), shows };
}

/**
 * Where there's no ground (`NaN`), the nearest ground's height along its row and its column (the
 * nearer weighing more) — so the ground's rim isn't a cliff the wind would bend round
 */
function fillGaps(heights, n) {
  const filled = heights.slice();
  const sum = new Float32Array(n * n);
  const weight = new Float32Array(n * n);
  const sweep = (index) => {
    for (let line = 0; line < n; line++)
      for (const [start, end, step] of [
        [0, n, 1],
        [n - 1, -1, -1],
      ]) {
        let last = NaN;
        let lastAt = 0;
        for (let k = start; k !== end; k += step) {
          const i = index(line, k);
          if (!Number.isNaN(heights[i])) {
            last = heights[i];
            lastAt = k;
          } else if (!Number.isNaN(last)) {
            const w = 1 / Math.abs(k - lastAt);
            sum[i] += last * w;
            weight[i] += w;
          }
        }
      }
  };
  sweep((row, column) => row * n + column);
  sweep((column, row) => row * n + column);
  for (let i = 0; i < filled.length; i++) if (Number.isNaN(filled[i])) filled[i] = weight[i] ? sum[i] / weight[i] : 0;
  // Then eased into one another (the ground itself left be), so where rows and columns meet isn't a seam
  for (let round = 0; round < 40; round++)
    for (let row = 1; row < n - 1; row++)
      for (let column = 1; column < n - 1; column++) {
        const i = row * n + column;
        if (Number.isNaN(heights[i])) filled[i] = (filled[i - 1] + filled[i + 1] + filled[i - n] + filled[i + n]) / 4;
      }
  return filled;
}

/** `values` (`n`², rows) box-blurred `rx` cells across and `rz` along, twice (near enough a Gaussian) */
function blur(values, n, rx, rz) {
  let from = values.slice();
  let to = new Float32Array(values.length);
  const pass = (radius, line) => {
    for (let a = 0; a < n; a++)
      for (let b = 0; b < n; b++) {
        let sum = 0;
        for (let k = -radius; k <= radius; k++) sum += from[line(a, Math.min(n - 1, Math.max(0, b + k)))];
        to[line(a, b)] = sum / (2 * radius + 1);
      }
    [from, to] = [to, from];
  };
  for (let round = 0; round < 2; round++) {
    pass(rx, (row, column) => row * n + column);
    pass(rz, (column, row) => row * n + column);
  }
  return from;
}

/**
 * The wind over the ground (FLOW) from its `heights` (`n`², bakeHeights): per cell, its x and z
 * (units a second at a speed of 1) and how deep a hollow it lies in, as the RGBA half-float texture
 * the land's shaders read (its piers and crystals are parted round in the shader: groundWind)
 */
function windTexture(heights, n) {
  const [, , width, depth] = FLOW.area;
  const cell = [width / n, depth / n];
  const cells = (units, along) => Math.max(1, Math.round(units / cell[along] / 2));
  const ground = blur(heights, n, cells(FLOW.smooth, 0), cells(FLOW.smooth, 1));
  const broad = blur(heights, n, cells(FLOW.broad, 0), cells(FLOW.broad, 1));
  const at = (row, column) => ground[Math.min(n - 1, Math.max(0, row)) * n + Math.min(n - 1, Math.max(0, column))];
  const data = new Uint16Array(n * n * 4);
  for (let row = 0; row < n; row++)
    for (let column = 0; column < n; column++) {
      const gx = (at(row, column + 1) - at(row, column - 1)) / (2 * cell[0]);
      const gz = (at(row + 1, column) - at(row - 1, column)) / (2 * cell[1]);
      const slope = Math.hypot(gx, gz);
      let x = 1;
      let z = 0;
      // Up a slope it gives up its climb and goes round…
      if (slope > 1e-5) {
        const t = Math.min(1, Math.max(0, (slope - FLOW.steep[0]) / (FLOW.steep[1] - FLOW.steep[0])));
        const climb = (Math.max(0, (x * gx + z * gz) / slope) * FLOW.climb * t * t * (3 - 2 * t)) / slope;
        x -= gx * climb;
        z -= gz * climb;
      }
      // …and it runs down into the hollows
      x -= gx * FLOW.drain;
      z -= gz * FLOW.drain;
      let hollow = broad[row * n + column] - ground[row * n + column];
      // A plain left-to-right at the area's edge (where the texture's last cells reach on beyond it)
      const edge = Math.min(1, Math.min(row, column, n - 1 - row, n - 1 - column) / FLOW.edge);
      x = 1 + (x - 1) * edge;
      z *= edge;
      hollow *= edge;
      const i = (row * n + column) * 4;
      data[i] = DataUtils.toHalfFloat(x);
      data[i + 1] = DataUtils.toHalfFloat(z);
      data[i + 2] = DataUtils.toHalfFloat(hollow);
      data[i + 3] = DataUtils.toHalfFloat(1);
    }
  const texture = new DataTexture(data, n, n, RGBAFormat, HalfFloatType);
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** The LUT from the model's extras (32³, RGB, a byte each) as the 3D texture its tetrahedral lookup reads */
function lutTexture({ size, rgb8 }) {
  const bytes = Uint8Array.from(atob(rgb8), (char) => char.charCodeAt(0));
  const data = new Uint8Array(size ** 3 * 4);
  for (let i = 0; i < size ** 3; i++) {
    data.set(bytes.subarray(i * 3, i * 3 + 3), i * 4);
    data[i * 4 + 3] = 255;
  }
  const texture = new Data3DTexture(data, size, size, size);
  texture.format = RGBAFormat;
  texture.type = UnsignedByteType;
  texture.minFilter = texture.magFilter = NearestFilter;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}

/**
 * The surface, once its model is in. `renderer` works out the wind over it (FLOW); `intro` holds
 * the clone's triangles and mosaic (intro.js); `footprint` the gate's piers ({ inner, outer, depth }:
 * their inner and outer faces' distance from the middle and their half-depth — bricks.js). Add
 * `group` to the scene; `setCrystals(…)` once they stand on it; `update(…)` each frame;
 * `heightAt(x, z)` is the ground's height there (the hero's world), for what stands on it. Rejects
 * if the model won't load.
 */
export async function createIglooLand({ renderer, small = false, intro, footprint, signal }) {
  const gltf = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync(small ? IGLOO_LAND.small : IGLOO_LAND.url);
  const group = gltf.scene;
  const meshes = [];
  group.traverse((object) => object.isMesh && meshes.push(object));
  if (signal?.aborted) {
    meshes.forEach((mesh) => {
      mesh.geometry.dispose();
      mesh.material.map?.dispose();
      mesh.material.emissiveMap?.dispose();
      mesh.material.dispose();
    });
    return null;
  }

  const wind = new TextureLoader().load(WIND_URL);
  wind.wrapS = wind.wrapT = RepeatWrapping;
  wind.colorSpace = SRGBColorSpace;
  const lut = lutTexture(group.userData.lut);
  const { fog } = NIGHT;
  const [x0, z0, width, depth] = FLOW.area;
  const pier = {
    x: (footprint.inner + footprint.outer) / 2,
    reach: FLOW.pier * Math.hypot((footprint.outer - footprint.inner) / 2, footprint.depth),
  };

  // The fog's body (planet/fog.js): read by the gate and the crystals too
  const fogBody = fogBodyUniforms();
  fogBody.uFogBody.value.set(fog.density, fog.thins, fog.base, fog.glow);
  fogBody.uFogMoon.value.copy(MOON);
  fogBody.uFogLight.value.set(...lightFor(fog.color));

  // What every piece's shader reads (the same objects, so one update moves them all)
  const shared = {
    resolution: { value: new Vector2(1, 1) },
    time: { value: 0 },
    uWorld: { value: 1 },
    uGrade: { value: 0 },
    tLUT: { value: lut },
    uLUTSize: { value: group.userData.lut.size },
    uExposure: { value: FINISH.exposure },
    uBrightest: { value: BRIGHTEST },
    uFootprint: {
      value: new Vector4(pier.x, (footprint.outer - footprint.inner) / 2, footprint.depth, 0),
    },
    uFoot: { value: new Vector2(...SITE.foot) },
    uCrystals: { value: Array.from({ length: CRYSTAL_MAX }, () => new Vector4()) },
    uCrystalColor: { value: new Vector3() },
    uNight: { value: new Vector4(NIGHT.level, ...NIGHT.tint) },
    uSnowWind: { value: new Vector4(...NIGHT.wind.color, NIGHT.wind.strength) },
    uWindLift: { value: NIGHT.wind.lift },
    tFog: { value: wind },
    tWind: { value: wind },
    uFogColor: { value: new Vector3(...fog.color) },
    uFog: { value: new Vector4(...fog.stir, ...fog.noise) },
    uFogDrift: { value: new Vector4(fog.speed, fog.period, fog.stretch, 0) },
    uFogSizes: { value: new Vector3(...fog.sizes) },
    ...fogBody,
    tFlow: { value: null },
    uFlowArea: { value: new Vector4(x0, z0, 1 / width, 1 / depth) },
    // The piers (standing while the gate does), then the crystal clusters (setCrystals)
    uObstacles: {
      value: [
        new Vector4(-pier.x, 0, pier.reach, 1),
        new Vector4(pier.x, 0, pier.reach, 1),
        ...Array.from({ length: CRYSTAL_MAX }, () => new Vector4()),
      ],
    },
    uLandInverse: { value: new Matrix4() },
    uSink: { value: 0 },
    tTriangles: { value: intro.triangles },
    tNoise: { value: intro.mosaic },
    uProgress: { value: 1 },
    uProgress2: { value: 1 },
    uTriangleAlpha: { value: 1 },
  };
  const near = { value: 1 };
  const far = { value: 1 };
  const materials = [];
  const textures = new Set();
  for (const mesh of meshes) {
    const { kind, order } = mesh.userData;
    const loaded = mesh.material;
    textures.add(loaded.map);
    if (loaded.emissiveMap) textures.add(loaded.emissiveMap);
    const shader = { base: BASE, terrain: TERRAIN, patch: PATCH, mountain: MOUNTAIN }[kind];
    const material = new ShaderMaterial({
      uniforms: {
        ...shared,
        tMap: { value: loaded.map },
        uAlpha: kind === "mountain" ? far : near,
        ...(kind === "base" && { tGroundGlow: { value: loaded.emissiveMap } }),
        ...(kind !== "mountain" && { uLocal: { value: new Vector4(...QUANTIZED[kind]) } }),
        ...(kind === "mountain" && {
          uColor1: { value: new Color("#d1d6e3") },
          uColor2: { value: new Color("#afb6c7") },
        }),
      },
      ...shader,
      transparent: true,
    });
    loaded.dispose();
    mesh.material = material;
    // Before anything else see-through in the hero (as the planet's land was), in the clone's order among themselves
    mesh.renderOrder = -10 + order;
    materials.push(material);
  }

  // Its frame: turned and raised (IGLOO_LAND), sunk with the world
  group.rotation.y = IGLOO_LAND.turn;
  group.position.y = IGLOO_LAND.lift;
  const place = (sink) => {
    group.position.y = IGLOO_LAND.lift + sink;
    group.updateMatrixWorld(true);
    shared.uLandInverse.value.copy(group.matrixWorld).invert();
    shared.uSink.value = sink;
  };
  place(0);

  // The wind the fog rides, from the ground's heights
  const cells = small ? FLOW.small : FLOW.size;
  const { heights } = bakeHeights(renderer, group, meshes, cells);
  const flow = windTexture(heights, cells);
  shared.tFlow.value = flow;

  // The wind's sheet: each ground piece again, NIGHT.wind.lift above it, drawing only the wind's
  // streaks (made after the bake, which reads every mesh in the group)
  const sheets = meshes
    .filter((mesh) => mesh.userData.kind !== "mountain")
    .map((mesh) => {
      const { vertexShader, fragmentShader, uniforms } = mesh.material;
      const sheet = new Mesh(
        mesh.geometry,
        new ShaderMaterial({
          vertexShader,
          fragmentShader,
          uniforms,
          defines: { WIND_SHEET: "" },
          transparent: true,
          depthWrite: false,
        }),
      );
      // Lifted in the shader, past the piece's bounds
      sheet.frustumCulled = false;
      // After the crystals and the sky (so it lies over what stands behind it), before the plexus
      sheet.renderOrder = 10 + mesh.userData.order;
      mesh.add(sheet);
      return sheet;
    });

  const raycaster = new Raycaster();
  const ground = meshes.filter((mesh) => mesh.userData.kind !== "mountain");
  const down = new Vector3(0, -1, 0);
  const from = new Vector3();
  const heightAt = (x, z) => {
    raycaster.set(from.set(x, 50, z), down);
    const hit = raycaster.intersectObjects(ground, false)[0];
    return hit ? hit.point.y - shared.uSink.value : 0;
  };

  return {
    group,
    uniforms: shared,
    /** The fog's body (planet/fog.js's uniforms), for what else stands in it */
    fog: fogBody,
    /** The ground's height at (x, z) in the hero's world, the land at rest */
    heightAt,
    /**
     * The crystals: [{ position, size }] (CRYSTAL_MAX at most) — their light on the snow and its
     * colour (at SITE's strength per unit of size), and the fog parting round them (FLOW)
     */
    setCrystals(lights, colour) {
      lights.forEach(({ position, size }, index) => {
        shared.uCrystals.value[index]?.set(position.x, position.y, position.z, SITE.crystals * size);
        shared.uObstacles.value[2 + index]?.set(position.x, position.z, FLOW.crystal[0] + FLOW.crystal[1] * size, 1);
      });
      shared.uCrystalColor.value.set(...colour);
    },
    /**
     * A frame: the time (s), how much of the world is there and how far it's sunk, how much of the
     * gate still stands on it (the fog parts round its piers), the intro's state (its waves, the near
     * and far land, the clone's darkening, its smoke — the fog coming in), the canvas's size (px)
     */
    update({ time, world, sink, gate, intro: state, width, height }) {
      shared.time.value = time;
      shared.resolution.value.set(width, height);
      shared.uWorld.value = world;
      shared.uGrade.value = state.grade;
      shared.uProgress.value = state.wave;
      shared.uProgress2.value = state.wave2;
      // The fog comes in with the clone's smoke (its intro), goes with the world and sinks with the land
      fogBody.uFogBody.value.x = fog.density * state.smoke * world;
      fogBody.uFogBody.value.z = fog.base + sink;
      shared.uObstacles.value[0].w = shared.uObstacles.value[1].w = gate;
      near.value = state.near;
      far.value = state.far;
      place(sink);
      group.visible = world > 0.001;
    },
    dispose() {
      meshes.forEach((mesh) => mesh.geometry.dispose());
      materials.forEach((material) => material.dispose());
      sheets.forEach((sheet) => sheet.material.dispose());
      textures.forEach((texture) => texture?.dispose());
      wind.dispose();
      flow.dispose();
      lut.dispose();
    },
  };
}
