import {
  Box3,
  CircleGeometry,
  Color,
  Data3DTexture,
  Matrix4,
  Mesh,
  NearestFilter,
  Raycaster,
  RepeatWrapping,
  RGBAFormat,
  ShaderMaterial,
  SRGBColorSpace,
  TextureLoader,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
} from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { IGLOO_LAND_FILES } from "@/lib/igloo-land";
import { glslFalloff } from "@/lib/webgl/glsl";
import { WIND_URL } from "@/lib/webgl/planet/night";
import { FINISH } from "@/lib/webgl/planet/post";

/*
 * The IGLOO clone's planet surface, as igloo.inc has it (the user, 2026-12-10: "use the same planet
 * surface that is used in the Igloo website"; 2026-12-11: "exactly similar to it… the exact texture…
 * the color will be dark… the snow type of movement should be exact similar"): its snow-covered
 * ground — the mound the igloo stood on and five more round it — its two ground patches and its five
 * mountains in their haze, each where its scene puts it, drawn with its own shaders (Ground.js,
 * GroundSansIgloo.js, GroundPatch.js, Mountain.js — verbatim): its baked snow, the glow of the ground
 * round the igloo, its wind's streaks of snow blowing over the ground, its fades at the pieces' edges,
 * its intro (the triangles' shockwave and the land coming in behind it, driven by
 * brick-world/intro.js), the mountains' fog. Nothing lies over it (no fog of our own, no falling
 * snow): what's on the screen is igloo.inc's surface, only at night (NIGHT).
 *
 * Three changes, as the gate stands where the igloo did: the mound under it is the clone's ground
 * without the igloo's footprint (its sans-igloo colour — the igloo's shadow ring was baked into the
 * other) and its wind blows over it as over the ground round it (GroundSansIgloo.js's: the igloo's
 * own kept its wind off the mound it stood on, the hero's whole foreground); its glow holds still
 * (the user, 2026-12-10: "sometimes my surface becomes light, sometimes dark" — the clone's glow
 * breathing on a sine and following the pointer are left out); and the gate's own feet shade the
 * snow round them, the crystals' blue lying on it.
 *
 * One model holds it all (IGLOO_LAND: its meshes, decoded from the clone's Draco; its textures,
 * from its Basis KTX2, as WebP inside it; its scene's colour LUT, in its extras — baked by
 * E:/claude-scratch/hero-land/bake-igloo.mjs).
 *
 * The clone's finish is applied to it here — its frame's diagonal darkening and its LUT — then the
 * night, and then this hero's own finish (planet/post.js: exposure, AgX) undone, so what reaches the
 * screen is the surface as igloo.inc shows it, at night; the hero's bloom, vignette and grain still
 * lie over it.
 */

/**
 * The model (and a lighter one for phones: its textures at half the size); its frame in the hero's —
 * turned so the clone's camera looks across it the way the hero's does (`turn`), raised so the
 * floor the igloo stood on is the gate's ground (`lift`)
 */
export const IGLOO_LAND = {
  url: IGLOO_LAND_FILES.url,
  small: IGLOO_LAND_FILES.small,
  turn: Math.PI / 4,
  lift: 0.535,
};

/**
 * The model's meshes come quantized (KHR_mesh_quantization): a piece's `position` runs −1…1 and its
 * node carries the rest. The clone's shaders read positions in its own mesh units (its wind's height
 * mask, the pieces' fades at their edges), so per kind of piece (offset x, y, z, scale — read off the
 * bake's nodes against the clone's places) they're worked back out for it
 */
const QUANTIZED = {
  base: [0.24088, -0.168546, -0.666074, 11.442766],
  terrain: [0.24088, -0.168546, -0.666074, 11.442766],
  patch: [0, 0, 0, 0.5],
  mountain: [0.504226, 1.453689, -1.695594, 11.302055],
};

/**
 * The gate's feet shading the snow round them (how far out, how dark); the crystals' blue on it —
 * how strongly per unit of a cluster's size, and how fast it falls away (over distances measured in
 * the cluster's size), so it pools round each cluster rather than tinting the whole snow
 */
const SITE = { foot: [0.35, 0.5], crystals: { strength: 0.16, falloff: 2.5 } };

/** The most crystal clusters the land knows of (their light on it) */
const CRYSTAL_MAX = 9;

/** The intro played out: every wave through, the land all in, the clone's darkening on (intro.js's end) */
const INTRO_DONE = { grade: 1, wave: 1, wave2: 1, near: 1, far: 1 };

/**
 * Night (the user, 2026-12-10: "make the surface dark… a night theme"; 2026-12-11: "the color will
 * be dark theme as my website is a night theme"): after the clone's grade the surface is brought down
 * to moonlight — `level` of its light, cooled by `tint` (linear, on the screen) — every shade of it
 * kept, so its snow reads as igloo.inc's does
 */
const NIGHT = { level: 0.16, tint: [0.8, 0.9, 1.15] };

/**
 * The most light the surface sends into the hero's finish (in its scene's units): AgX reaches its
 * last few percent of white only from light without end — held here (≈ sRGB 0.92 on the screen)
 */
export const BRIGHTEST = 2.5;

/** The clone's 3D LUT colour grading (its shader chunks, verbatim) — the gate's bricks are graded by it too (bricks.js) */
export const glslLUT = /* glsl */ `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp sampler3D;
#else
precision mediump sampler3D;
#endif
vec3 LUTLinearTosRGB(in vec3 value){return mix(pow(value.rgb,vec3(0.41666))*1.055-vec3(0.055),value.rgb*12.92,vec3(lessThanEqual(value.rgb,vec3(0.0031308))));}vec3 LUTsRGBToLinear(in vec3 value){return mix(pow(value.rgb*0.9478672986+vec3(0.0521327014),vec3(2.4)),value.rgb*0.0773993808,vec3(lessThanEqual(value.rgb,vec3(0.04045))));}vec3 apply3DLUTTetrahedral(vec3 color,sampler3D lutTexture,float lutSize,float lutIntensity){float scale=lutSize-1.0;float offset=0.0;float texelSize=1.0/lutSize;vec3 col=LUTLinearTosRGB(color);vec3 rgb=clamp(col,0.0,1.0)*scale+offset;vec3 p=floor(rgb);vec3 f=rgb-p;vec3 v1=(p+0.5)*texelSize;vec3 v4=(p+1.5)*texelSize;vec3 v2,v3;vec3 frac;if(f.r>=f.g){if(f.g>f.b){frac=f.rgb;v2=vec3(v4.x,v1.y,v1.z);v3=vec3(v4.x,v4.y,v1.z);}else if(f.r>=f.b){frac=f.rbg;v2=vec3(v4.x,v1.y,v1.z);v3=vec3(v4.x,v1.y,v4.z);}else{frac=f.brg;v2=vec3(v1.x,v1.y,v4.z);v3=vec3(v4.x,v1.y,v4.z);}}else{if(f.b>f.g){frac=f.bgr;v2=vec3(v1.x,v1.y,v4.z);v3=vec3(v1.x,v4.y,v4.z);}else if(f.r>=f.b){frac=f.grb;v2=vec3(v1.x,v4.y,v1.z);v3=vec3(v4.x,v4.y,v1.z);}else{frac=f.gbr;v2=vec3(v1.x,v4.y,v1.z);v3=vec3(v1.x,v4.y,v4.z);}}vec4 n1=texture(lutTexture,v1);vec4 n2=texture(lutTexture,v2);vec4 n3=texture(lutTexture,v3);vec4 n4=texture(lutTexture,v4);vec4 weights=vec4(1.0-frac.x,frac.x-frac.y,frac.y-frac.z,frac.z);vec4 result=weights*mat4(vec4(n1.r,n2.r,n3.r,n4.r),vec4(n1.g,n2.g,n3.g,n4.g),vec4(n1.b,n2.b,n3.b,n4.b),vec4(1.0));return LUTsRGBToLinear(mix(col,result.rgb,lutIntensity));}`;

/**
 * planet/post.js's finish undone: the light that its exposure and AgX (contrast 1) turn into
 * `display` (linear) — each of AgX's steps backwards (its matrices inverted; its curve solved from a
 * first guess — a fit of its inverse in √y — by three Newton steps, exact to a few parts in a
 * billion of the light, on every channel at once: solving it by halving, 16 times a channel, cost
 * the hero ~2.6 ms a frame once the ground filled most of the screen)
 */
export const glslFinishUndone = /* glsl */ `
  uniform float uExposure;
  uniform float uBrightest;
  vec3 agxCurveUndone(vec3 y) {
    vec3 s = sqrt(max(y, 0.0));
    vec3 x = clamp(((((((25.227338 * s - 72.692257) * s + 79.405571) * s - 39.32042) * s + 7.486954) * s + 0.892732) * s - 0.016395), 0.0, 1.0);
    for (int i = 0; i < 3; i++) {
      vec3 x2 = x * x;
      vec3 x4 = x2 * x2;
      vec3 value = 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
      // Never under 0.106 on 0…1
      vec3 slope = 93.0 * x4 * x - 200.7 * x4 + 127.84 * x2 * x - 20.604 * x2 + 0.8596 * x + 0.1191;
      x = clamp(x - (value - y) / slope, 0.0, 1.0);
    }
    return x;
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
    c = agxCurveUndone(c);
    c = exp2(c * (maxEv - minEv) + minEv);
    // AgX only reaches its brightest, purest colours from light without end: held at uBrightest, so
    // the clone's white-hot intro blues don't bloom into a blaze
    return min(toRec2020Undone * (insetUndone * c) / uExposure, vec3(uBrightest));
  }
`;

/**
 * What every piece shares: the clone's globals (resolution, time — its UBO's names), our side of it
 * (the world falling away, the gate's feet and the crystals' light, `vSitePos` the hero's world less
 * the land's sink), and the screen it ends on: the clone's finish (its diagonal darkening — faded
 * in by the intro, `uGrade` — and its LUT), the night, ours undone
 */
const glslShared = /* glsl */ `
  ${glslLUT}
  ${glslFinishUndone}

  uniform vec2 resolution;
  uniform float time;
  uniform float uWorld;
  uniform float uGrade;
  uniform sampler3D tLUT;
  uniform float uLUTSize;
  uniform vec4 uFootprint;
  uniform vec2 uFoot;
  uniform vec4 uCrystals[${CRYSTAL_MAX}];
  uniform vec3 uCrystalColor;
  uniform vec2 uCrystalLight;
  uniform vec4 uNight;
  varying vec3 vSitePos;

  // The gate's piers shading the snow round their feet
  vec3 onSite(vec3 color) {
    vec2 q = vec2(abs(vSitePos.x) - uFootprint.x, vSitePos.z);
    vec2 d = abs(q) - uFootprint.yz;
    float dist = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
    return color * (1.0 - uFoot.y * (1.0 - smoothstep(0.0, uFoot.x, dist)));
  }

  vec3 onScreen(vec3 color) {
    vec2 screenUv = gl_FragCoord.xy / resolution;
    float gradient = mix(1.0, mix(0.8, 1.0, (screenUv.x + screenUv.y) * 0.5), uGrade);
    // The clone's grade, then night: moonlight, and the crystals' blue pooling on the snow round them
    vec3 shown = apply3DLUTTetrahedral(color * gradient, tLUT, uLUTSize, 1.0) * uNight.x * uNight.yzw;
    for (int i = 0; i < ${CRYSTAL_MAX}; i++) {
      vec3 toCrystal = (uCrystals[i].xyz - vSitePos) / max(uCrystals[i].w, 1e-3);
      shown += uCrystalColor * uCrystalLight.x * uCrystals[i].w * exp(-dot(toCrystal, toCrystal) * uCrystalLight.y);
    }
    return finishUndone(shown);
  }

  vec4 landColor(vec3 color, vec3 introColor, float alpha) {
    return vec4(onScreen(onSite(color)) + clamp(introColor, 0.0, 1.0), alpha * uWorld);
  }
`;

/**
 * Where a vertex is: in the clone's world (its effects are worked out there) and in ours (the
 * gate's feet, the crystals')
 */
const glslPlace = /* glsl */ `
  uniform mat4 uLandInverse;
  uniform float uSink;
  varying vec3 vSitePos;
  vec3 cloneWorld(vec3 position) {
    return (uLandInverse * modelMatrix * vec4(position, 1.0)).xyz;
  }
  vec3 siteWorld(vec3 position) {
    return (modelMatrix * vec4(position, 1.0)).xyz - vec3(0.0, uSink, 0.0);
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

/**
 * GroundSansIgloo.js — the snow round the igloo: its wind's streaks of snow, its intro, its fade at
 * its edge (`edge`, on `local`: the position in its mesh units — GroundPatch.js is the same but for
 * that). `glow`: the mound the igloo stood on (Ground.js) — the glow of its snow too, held at its mean
 */
const ground = ({ edge, glow = false }) => ({
  vertexShader: /* glsl */ `
                ${glslPlace}

                varying vec2 vUv;
                varying vec3 vPos;
                varying vec3 vWorldPos;

                void main() {
                    vUv = uv;
                    vPos = position;
                    vWorldPos = cloneWorld(position);
                    vSitePos = siteWorld(position);

                    vec3 pos = position;

                    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
                }
            `,
  fragmentShader: /* glsl */ `
                ${glslShared}
                ${glslFalloff}

                varying vec2 vUv;
                varying vec3 vPos;
                varying vec3 vWorldPos;

                uniform sampler2D tMap;
                uniform sampler2D tWind;
                uniform vec2 uWindAmount;
                uniform sampler2D tTriangles;
                uniform sampler2D tNoise;
                ${glow ? "uniform sampler2D tGroundGlow;\nuniform float uGroundGlow;" : ""}

                uniform float uProgress;
                uniform float uProgress2;
                uniform float uTriangleAlpha;
                uniform float uAlpha;
                uniform vec4 uLocal;

                void main() {
                    vec3 local = vPos * uLocal.w + uLocal.xyz;
                    vec3 color = texture2D(tMap, vUv).rgb;
                    vec3 introColor = vec3(0.0);
                    float alpha = 1.0;
                    ${glow ? "color += texture2D(tGroundGlow, vUv).rgb * 0.5 * color.r * uGroundGlow;" : ""}

                    // wind
                    float t = time;
                    float wind = texture2D(tWind, vWorldPos.xz * 0.1 + vWorldPos.xy * 0.1 + vec2(-t * 0.25, -t * 0.3)).r;
                    float verticalGrad = (1.0 - clamp(local.y * 0.5 + 0.75, 0.0, 1.0));
                    wind *= texture2D(tWind, vWorldPos.xz * 0.15 + vWorldPos.xy * 0.15 + vec2(-t * 0.18, -t * 0.225)).r;
                    wind *= mix(verticalGrad, 1.0, uWindAmount.y);
                    wind *= color.r;
                    wind *= 2.0 * uWindAmount.x;
                    color += wind;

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
const BASE = ground({ edge: "1.0 - smoothstep(0.8, 1.0, length(local.xz) * 0.1085)", glow: true });
const TERRAIN = ground({ edge: "1.0 - smoothstep(0.85, 1.0, length(local.xz) * 0.1085)" });
const PATCH = ground({ edge: "1.0 - smoothstep(0.3, 0.48, length(local.xz))" });

/** Mountain.js — the mountains in their haze (its fog), the intro leaving the far ones be */
const MOUNTAIN = {
  vertexShader: /* glsl */ `
                ${glslPlace}

                varying vec2 vUv;
                varying vec3 vPos;
                varying vec3 vWorldPos;
                varying vec4 vMvPos;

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
                uniform vec4 uLocal;
                uniform float uEdgeFade;
                uniform float uFogAmount;

                void main() {
                    vec3 local = vPos * uLocal.w + uLocal.xyz;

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
                    fog *= uFogAmount;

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
                    alpha *= mix(1.0, 1.0 - smoothstep(0.7, 0.9, length(local.xz) * 0.1085), uEdgeFade);

                    color = clamp(color, vec3(0.0), vec3(1.0));

                    // fog
                    color = mix(color, fogColor * 1.1 + smoothstep(0.5, 1.0, color.r), fog);

                    gl_FragColor = landColor(color, introColor, alpha);
                }
            `,
};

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
 * The surface, once its model is in. `intro` holds the clone's triangles and mosaic (intro.js);
 * `footprint` the gate's piers ({ inner, outer, depth }: their inner and outer faces' distance from
 * the middle and their half-depth — bricks.js). Both are the hero's: without them it's the land
 * alone, its intro over (the night world's — night-world.js). Without `glow`, the mound's snow
 * doesn't glow: the light the igloo gave it, with nothing standing there to give it. `mountains`: the
 * names of the clone's five mountains to keep (mountain1–5), all of them if not given; `mountainHeight`
 * how tall they stand, of their own height, their feet where they were; without `mountainFade` they
 * don't fade out towards their edges (the clone's pale sky took that fade; a night sky shows it as a
 * mountain ending in mid-air). `horizon`: the planet going on under the land to the horizon — a
 * floor `color` on the screen (linear) at clone height `y`, one even tone (mottled, or with the wind's
 * streaks, it read as mud — the user) — so wherever the land runs out there is ground, not sky. `mountainFog`: how
 * much of the clone's haze lies on its mountains (lowered, they'd sink into it and lose their texture).
 * `moreGround`: more of the clone's own ground pieces round it, as its GroundSansIgloo sets five
 * ([{ position: [x, y, z], turn (radians about y), scale }], clone frame) — the same snow out to the
 * horizon where the land ran short; with `piece` (a kept mountain's name) a copy of that mountain
 * instead, where it stands turned `turn` about the land's middle, `scale` times as far and as big,
 * `height` of its own height, moved by `position`. `windAmount`: the wind's streaks of snow `strength` times the
 * clone's, and `spread` (0–1) of the way from its hollows-only mask to everywhere. Add `group` to
 * the scene; `setCrystals(…)` once they stand on it; `update(…)` each frame (`standing`: how much of
 * the gate still stands on its feet, 0–1 — its piers' shade on the snow goes with it); `heightAt(x, z)` is the
 * ground's height there (the hero's world), for what stands on it. Rejects if the model won't load.
 */
export async function createIglooLand({
  small = false,
  intro = null,
  footprint = null,
  glow = true,
  mountains = null,
  mountainHeight = 1,
  mountainFade = true,
  horizon = null,
  mountainFog = 1,
  moreGround = null,
  windAmount = { strength: 1, spread: 0 },
  signal,
}) {
  const gltf = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync(small ? IGLOO_LAND.small : IGLOO_LAND.url);
  const group = gltf.scene;
  const meshes = [];
  group.traverse((object) => object.isMesh && meshes.push(object));
  // Only the mountains asked for (their geometry and texture are the kept ones' too: left be)
  if (mountains) {
    for (const mesh of meshes.filter((m) => m.userData.kind === "mountain" && !mountains.includes(m.name))) {
      mesh.removeFromParent();
      meshes.splice(meshes.indexOf(mesh), 1);
    }
  }
  // Lower, from their feet: each node's height scaled about the lowest point of its mountain
  if (mountainHeight !== 1) {
    const box = new Box3();
    for (const mesh of meshes.filter((m) => m.userData.kind === "mountain")) {
      mesh.geometry.computeBoundingBox();
      mesh.updateMatrix();
      const feet = box.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrix).min.y;
      mesh.position.y = feet + (mesh.position.y - feet) * mountainHeight;
      mesh.scale.y *= mountainHeight;
    }
  }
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
      value: footprint
        ? new Vector4(
            (footprint.inner + footprint.outer) / 2,
            (footprint.outer - footprint.inner) / 2,
            footprint.depth,
            0,
          )
        : new Vector4(),
    },
    // No gate, no feet to shade the snow
    uFoot: { value: new Vector2(SITE.foot[0], footprint ? SITE.foot[1] : 0) },
    // Unlit until setCrystals fills them (a Vector4's w is 1 by default: a light of its own at the middle)
    uCrystals: { value: Array.from({ length: CRYSTAL_MAX }, () => new Vector4(0, 0, 0, 0)) },
    uCrystalColor: { value: new Vector3() },
    uCrystalLight: { value: new Vector2(SITE.crystals.strength, SITE.crystals.falloff) },
    uNight: { value: new Vector4(NIGHT.level, ...NIGHT.tint) },
    tWind: { value: wind },
    // The wind's streaks: how strong (× the clone's), and how far they spread from the hollows up the slopes (0 the clone's)
    uWindAmount: { value: new Vector2(windAmount.strength, windAmount.spread) },
    uLandInverse: { value: new Matrix4() },
    uSink: { value: 0 },
    tTriangles: { value: intro?.triangles ?? null },
    tNoise: { value: intro?.mosaic ?? null },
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
        uLocal: { value: new Vector4(...QUANTIZED[kind]) },
        ...(kind === "base" && {
          tGroundGlow: { value: glow ? loaded.emissiveMap : null },
          uGroundGlow: { value: glow ? 1 : 0 },
        }),
        ...(kind === "mountain" && {
          uEdgeFade: { value: mountainFade ? 1 : 0 },
          uFogAmount: { value: mountainFog },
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

  // The planet on to the horizon, under all the land (only seen where it runs out), in with the far land
  let floor = null;
  if (horizon) {
    floor = new Mesh(
      new CircleGeometry(600, 96),
      new ShaderMaterial({
        uniforms: {
          uExposure: shared.uExposure,
          uBrightest: shared.uBrightest,
          uWorld: shared.uWorld,
          uAlpha: far,
          uColor: { value: new Vector3(...horizon.color) },
        },
        vertexShader: /* glsl */ `
          void main() {
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          ${glslFinishUndone}
          uniform float uWorld;
          uniform float uAlpha;
          uniform vec3 uColor;
          void main() {
            // One even tone: far off under hills of the land's own snow, only its rim at the horizon shows
            vec3 snow = uColor;
            gl_FragColor = vec4(finishUndone(snow), uAlpha * uWorld);
          }
        `,
        transparent: true,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = horizon.y;
    // Drawn before the land, which lies over it wherever it is
    floor.renderOrder = -11;
    group.add(floor);
  }

  // More of its ground round it: copies of one of its own pieces at its own size (terrain5: its
  // shape, its snow, its wind; or a mountain) — each node carrying the model's quantization (QUANTIZED) as the bake's do
  for (const { position = [0, 0, 0], turn = 0, scale = 1, piece: name = "terrain5", height = 1 } of moreGround ?? []) {
    const piece = meshes.find((mesh) => mesh.name === name);
    if (!piece) continue;
    const copy = new Mesh(piece.geometry, piece.material);
    copy.userData = { ...piece.userData };
    copy.renderOrder = piece.renderOrder;
    if (piece.userData.kind === "mountain") {
      const up = new Vector3(0, 1, 0);
      copy.position
        .copy(piece.position)
        .applyAxisAngle(up, turn)
        .multiplyScalar(scale)
        .add(new Vector3(...position));
      copy.quaternion.setFromAxisAngle(up, turn).multiply(piece.quaternion);
      copy.scale.copy(piece.scale).multiplyScalar(scale);
      copy.scale.y *= height;
      piece.parent.add(copy);
      continue;
    }
    const [qx, qy, qz, qs] = QUANTIZED[piece.userData.kind];
    copy.rotation.y = turn;
    copy.scale.set(qs * scale, qs * scale * height, qs * scale);
    copy.position
      .set(qx, qy, qz)
      .multiplyScalar(scale)
      .applyAxisAngle(new Vector3(0, 1, 0), turn)
      .add(new Vector3(...position));
    group.add(copy);
  }
  group.updateMatrixWorld(true);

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
    /** The ground's height at (x, z) in the hero's world, the land at rest */
    heightAt,
    /**
     * The crystals: [{ position, size }] (CRYSTAL_MAX at most) — their light on the snow round them
     * (SITE.crystals) and its colour
     */
    setCrystals(lights, colour) {
      lights.forEach(({ position, size }, index) => {
        shared.uCrystals.value[index]?.set(position.x, position.y, position.z, size);
      });
      shared.uCrystalColor.value.set(...colour);
    },
    /**
     * A frame: the time (s), how much of the world is there and how far it's sunk, the intro's state
     * (its waves, the near and far land, the clone's darkening — played out, if not given), the
     * canvas's size (px)
     */
    update({ time, world = 1, sink = 0, intro: state = INTRO_DONE, width, height, standing = 1 }) {
      shared.time.value = time;
      // The piers' shade round their feet, as much of the gate as still stands there (0 once it's come apart)
      shared.uFoot.value.y = footprint ? SITE.foot[1] * standing : 0;
      shared.resolution.value.set(width, height);
      shared.uWorld.value = world;
      shared.uGrade.value = state.grade;
      shared.uProgress.value = state.wave;
      shared.uProgress2.value = state.wave2;
      near.value = state.near;
      far.value = state.far;
      place(sink);
      group.visible = world > 0.001;
    },
    dispose() {
      meshes.forEach((mesh) => mesh.geometry.dispose());
      materials.forEach((material) => material.dispose());
      textures.forEach((texture) => texture?.dispose());
      wind.dispose();
      floor?.geometry.dispose();
      floor?.material.dispose();
      lut.dispose();
    },
  };
}
