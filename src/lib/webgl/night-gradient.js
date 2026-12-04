import { Vector3 } from "three";
import { glslSimplexNoise3D } from "@/lib/webgl/glsl";

/*
 * The site's drifting night gradient — the backdrop fixed behind the expertise pages (ParticleVolume)
 * and behind the Home hero's sphere (brick-world): night above, a blue haze rising from the bottom
 * whose upper edge rolls in layered waves with a soft ribbon of light riding the crest, and two
 * lights wandering through it — the whole field folded twice through noise, so it flows like silk.
 * Driven by time alone; the colours (--color-night and --color-night-glow) mix in Oklab, so the
 * gradient stays smooth and even.
 */

/** How fast its noise field and its lights move: seconds × this is the shaders' time */
export const DRIFT_SPEED = 0.19;

/** A colour token's hex as sRGB 0–1, or null */
export function readHex(element, property) {
  const hex = getComputedStyle(element).getPropertyValue(property).trim().replace(/^#/, "");
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
  if (!/^[\da-f]{6}$/i.test(full)) return null;
  const value = parseInt(full, 16);
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

/** sRGB (0–1) → Oklab, to mix colours the way CSS color-mix(in oklab) does */
export function toOklab(rgb) {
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

/** The two colours, in Oklab, read from the CSS tokens on `element` */
export function nightColours(element) {
  const night = readHex(element, "--color-night") ?? [0, 0, 0];
  const glow = readHex(element, "--color-night-glow") ?? night;
  return { night: toOklab(night), glow: toOklab(glow) };
}

/**
 * GLSL: oklabToLinear(lab) → linear sRGB, and nightAmount(uv, aspect, time) → how far towards the
 * glow (0 night … 1 glow) the gradient is at a point of the screen (uv 0–1, y up)
 */
export const glslNightGradient = /* glsl */ `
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

  float nightAmount(vec2 uv, float aspect, float t) {
    // Square units, centred: x across −aspect/2…aspect/2, y from 0 (bottom) to 1 (top)
    vec2 p = vec2((uv.x - 0.5) * aspect, uv.y);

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
    vec2 a = vec2(0.32 * aspect * sin(t * 0.83), 0.12 + 0.08 * sin(t * 1.27));
    vec2 b = vec2(0.36 * aspect * cos(t * 0.61 + 2.0), 0.3 + 0.12 * cos(t * 0.97));
    vec2 da = (q - a) * vec2(1.6, 2.8);
    vec2 db = (q - b) * vec2(1.4, 3.2);
    float lights = 0.55 * exp(-dot(da, da)) + 0.35 * exp(-dot(db, db));

    return clamp(haze * 0.5 + ribbon + lights, 0.0, 1.0);
  }
`;
