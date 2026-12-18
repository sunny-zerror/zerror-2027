import { AdditiveBlending, BackSide, Color, CylinderGeometry, Group, Mesh, ShaderMaterial } from "three";

/*
 * The air over What we do's stage (stage-floor.js), as the designer's renders have it
 * (zerror-dev-handoff assets/home/03-what-we-do): the black thinning to a pale haze low behind the
 * stage, rising off its far rim — the depth between the stage and the night. Made in code, no texture.
 * (The room this replaces, 2026-12-18, stood a forcefield round the shape and hung a ring of light
 * over it; the renders have neither, so neither is here.)
 *
 * A part of a particle-volume.js landing, as its floor is: `group` placed by its owner on the floor's
 * top, in the shapes' model units; `update(time, presence)` before each draw — its clock (seconds)
 * and how present it is (0–1, after its floor).
 */

/**
 * The haze: the inside of a round wall `radius` out from the stage's middle and `height` tall (model
 * units), seen only across the stage — its far side, past the floor's far rim — `strength` of
 * `color` (linear) at its foot, thinning upward over `rise`, eased in over `foot`
 */
const HAZE = {
  radius: 1.22,
  height: 0.7,
  segments: 96,
  color: [0.55, 0.62, 0.86],
  strength: 0.014,
  rise: 0.16,
  foot: 0.03,
};

function createHaze() {
  const { radius, height, segments, color, strength, rise, foot } = HAZE;
  const geometry = new CylinderGeometry(radius, radius, height, segments, 1, true);
  geometry.translate(0, height / 2, 0);
  const material = new ShaderMaterial({
    uniforms: {
      uColor: { value: new Color(...color).multiplyScalar(strength) },
      uAlpha: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying float vUp;
      varying vec3 vNormal;
      varying vec3 vEye;

      void main() {
        vUp = position.y;
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalMatrix * normal;
        vEye = -view.xyz;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uAlpha;

      varying float vUp;
      varying vec3 vNormal;
      varying vec3 vEye;

      void main() {
        // Thinning upward from its foot; gone where the wall turns edge on (its sides), so it has no outline
        float haze = exp(-vUp / ${rise.toFixed(3)}) * smoothstep(0.0, ${foot.toFixed(3)}, vUp) * smoothstep(${height.toFixed(3)}, ${(height * 0.5).toFixed(3)}, vUp);
        float facing = abs(dot(normalize(vNormal), normalize(vEye)));
        haze *= smoothstep(0.05, 0.7, facing) * uAlpha;
        gl_FragColor = vec4(uColor * haze, 1.0);
      }
    `,
    // Its inside: from outside the wall, only the far side's
    side: BackSide,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const mesh = new Mesh(geometry, material);
  // Before the particles, after the floor (which hides its foot)
  mesh.renderOrder = -0.25;
  mesh.frustumCulled = false;
  return mesh;
}

export class StageRoom {
  constructor() {
    this.haze = createHaze();
    this.meshes = [this.haze];
    // Nothing of it glows in the bloom: it's air, not light
    this.glowing = [];
    this.group = new Group();
    this.group.add(...this.meshes);
    // How high it reaches over the floor
    this.height = HAZE.height;
  }

  update(time, presence = 1) {
    for (const { material } of this.meshes) material.uniforms.uAlpha.value = presence;
  }

  dispose() {
    for (const { geometry, material } of this.meshes) {
      geometry.dispose();
      material.dispose();
    }
  }
}

/** The room (see StageRoom) — null if it can't be made */
export async function loadStageRoom() {
  try {
    return new StageRoom();
  } catch (error) {
    console.warn("StageRoom could not be made:", error);
    return null;
  }
}
