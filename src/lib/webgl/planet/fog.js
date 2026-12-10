import { Vector3, Vector4 } from "three";

/*
 * The Home hero's night fog as a body of air (the user, 2026-12-10: "make it look like real fog"):
 * thickest at the ground and thinning as it rises, so it fills the hollows and the hills stand up
 * out of it, and how much of anything it hides is all of it between the eye and that thing — a
 * veil right in front of the eye, a wall towards the horizon, the gate's and the crystals' feet in
 * it. It glows towards the moon (moonlight scattered forward through it). Every piece standing in
 * it reads it the same way: the land (planet/igloo-land.js, which also stirs it into drifting
 * billows along the wind over the ground), the gate's bricks and the crystals.
 */

/**
 * `uFogBody`: how dense it is at the ground (x, per unit of sightline), how fast it thins upwards
 * (y, per unit up), the height it's measured from (z — the hero's world, so it sinks with the land)
 * and how much brighter it glows looking at the moon (w); `uFogMoon` towards the moon; `uFogLight` its
 * colour as light, for what's drawn before the hero's finish (the land mixes its own on the screen)
 */
export const glslFogBody = /* glsl */ `
  uniform vec4 uFogBody;
  uniform vec3 uFogMoon;
  uniform vec3 uFogLight;

  // How much of what's at \`at\` (the hero's world) the fog hides: its density summed along the
  // sightline from the eye — \`stir\` times as dense as its mean there
  float fogThrough(vec3 at, float stir) {
    vec3 ray = at - cameraPosition;
    float dist = length(ray);
    float rise = ray.y * uFogBody.y;
    float along = abs(rise) < 1e-3 ? dist : dist * (1.0 - exp(-rise)) / rise;
    float depth = uFogBody.x * stir * exp(-(cameraPosition.y - uFogBody.z) * uFogBody.y) * along;
    return 1.0 - exp(-depth);
  }

  // How much brighter it is looking towards \`at\`: the moonlight it scatters forward
  float fogGlow(vec3 at) {
    return 1.0 + uFogBody.w * pow(max(dot(normalize(at - cameraPosition), uFogMoon), 0.0), 4.0);
  }
`;

/** The uniforms glslFogBody reads — no fog until they're set (the land sets them: igloo-land.js) */
export function fogBodyUniforms() {
  return {
    uFogBody: { value: new Vector4() },
    uFogMoon: { value: new Vector3(0, 0, -1) },
    uFogLight: { value: new Vector3() },
  };
}
