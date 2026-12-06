import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Matrix3,
  Matrix4,
  Mesh,
  OrthographicCamera,
  Points,
  Quaternion,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector4,
} from "three";
import { createFullscreenTriangle } from "@/lib/webgl/pass";

/*
 * The night sky behind the gate — the designer's backplate (assets/home/01-hero/options/portal/sky/
 * backplate.py: the NASA Milky Way seen as a wide night photo, its core in the doorway): a band
 * texture with the render's navy haze under it (public/images/home/hero/sky.webp) and its stars as
 * points, drawn crisp at any size (public/models/home/stars.bin). Both are made from
 * sky_backplate.exr by the asset script.
 *
 * Like the backplate, it's fixed to the hero camera's view at rest: where the camera turns or widens
 * from there, the sky follows by `PARALLAX` of it — farther than the land, it moves less. A world
 * whose camera travels (About's walk) passes a parallax of 1: the sky stays put as it turns.
 */

/** The backplate's frame (2880 × 1800) and the room the asset script padded around it, as shares of it */
const PLATE = { aspect: 1.6, pad: { left: 0.14, top: 0.24, right: 0.14, bottom: 0.1 } };

/** How much of the camera's turn and zoom the sky follows */
const PARALLAX = { turn: 0.5, zoom: 0.6 };

/** Each star, as floats: u, v (in the padded texture, v down), brightness (0–1), r, g, b */
const STAR_STRIDE = 6;

const _q = new Quaternion();
const _identity = new Quaternion();
const _m4 = new Matrix4();

/** The mapping both share: a direction in the current camera ↔ the backplate's uv (v down) */
const glslSkyMap = /* glsl */ `
  uniform mat3 uDelta;      // the camera's turn from its rest view, eased by the parallax
  uniform vec2 uTan;        // the current view's half-extents in tan space, eased by the parallax
  uniform vec2 uPlateTan;   // the backplate's half-extents in the rest view's tan space
  uniform vec4 uPad;        // left, top, right, bottom padding, as shares of the backplate
  uniform float uOpacity;
`;

export function createSky({ onLoad, parallax = PARALLAX }) {
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const shared = {
    uDelta: { value: new Matrix3() },
    uTan: { value: new Vector2(1, 1) },
    uPlateTan: { value: new Vector2(1, 1) },
    uPad: { value: new Vector4(PLATE.pad.left, PLATE.pad.top, PLATE.pad.right, PLATE.pad.bottom) },
    uOpacity: { value: 0 },
  };

  const band = new Mesh(
    createFullscreenTriangle(),
    new ShaderMaterial({
      uniforms: { ...shared, tBand: { value: null } },
      depthTest: false,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        ${glslSkyMap}
        uniform sampler2D tBand;
        varying vec2 vUv;
        void main() {
          // This pixel's direction in the camera, then in the rest view, then on the backplate
          vec3 rest = uDelta * normalize(vec3((vUv * 2.0 - 1.0) * uTan, -1.0));
          vec2 t = rest.xy / max(-rest.z, 1e-3);
          vec2 plate = vec2(0.5 + 0.5 * t.x / uPlateTan.x, 0.5 - 0.5 * t.y / uPlateTan.y);
          vec2 uv = (plate + uPad.xy) / (1.0 + uPad.xy + uPad.zw);
          gl_FragColor = vec4(texture2D(tBand, vec2(uv.x, 1.0 - uv.y)).rgb * uOpacity, 1.0);
        }
      `,
    }),
  );
  band.frustumCulled = false;
  scene.add(band);

  const starMaterial = new ShaderMaterial({
    uniforms: { ...shared, uPixel: { value: 1 }, uTime: { value: 0 } },
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      ${glslSkyMap}
      uniform float uPixel;
      uniform float uTime;
      attribute vec2 aPlate;
      attribute vec4 aStar; // brightness, r, g, b
      varying vec3 vColor;
      void main() {
        // From the padded texture back to the rest view's tan space, then into the camera
        vec2 plate = aPlate * (1.0 + uPad.xy + uPad.zw) - uPad.xy;
        vec2 t = vec2((plate.x - 0.5) * 2.0 * uPlateTan.x, (0.5 - plate.y) * 2.0 * uPlateTan.y);
        vec3 dir = transpose(uDelta) * normalize(vec3(t, -1.0));
        float b = aStar.x;
        float twinkle = 0.86 + 0.14 * sin(uTime * (1.3 + fract(b * 97.0) * 2.0) + plate.x * 400.0);
        vColor = (0.65 + 0.35 * aStar.yzw) * clamp(pow(b, 0.5) * 1.6, 0.035, 1.2) * twinkle * uOpacity;
        gl_PointSize = (1.6 + 2.6 * pow(b, 0.5)) * uPixel;
        // Behind the camera (never, within the turns the hero makes): off screen
        gl_Position = dir.z < 0.0 ? vec4(dir.xy / -dir.z / uTan, 0.0, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4(vColor * exp(-d * d * 5.0), 1.0);
      }
    `,
  });

  let stars = null;
  let pending = 2;
  const loaded = () => {
    pending -= 1;
    if (pending === 0) onLoad?.();
  };

  new TextureLoader().load(
    "/images/home/hero/sky.webp",
    (texture) => {
      texture.colorSpace = SRGBColorSpace;
      band.material.uniforms.tBand.value = texture;
      loaded();
    },
    undefined,
    loaded,
  );

  fetch("/models/home/stars.bin")
    .then((response) => response.arrayBuffer())
    .then((buffer) => {
      const data = new Float32Array(buffer);
      const count = data.length / STAR_STRIDE;
      const plate = new Float32Array(count * 2);
      const star = new Float32Array(count * 4);
      for (let i = 0; i < count; i++) {
        plate.set(data.subarray(i * STAR_STRIDE, i * STAR_STRIDE + 2), i * 2);
        star.set(data.subarray(i * STAR_STRIDE + 2, i * STAR_STRIDE + 6), i * 4);
      }
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
      geometry.setAttribute("aPlate", new BufferAttribute(plate, 2));
      geometry.setAttribute("aStar", new BufferAttribute(star, 4));
      stars = new Points(geometry, starMaterial);
      stars.frustumCulled = false;
      scene.add(stars);
    })
    .catch(() => {})
    .finally(loaded);

  /** Aims the sky for this frame: the camera's turn from its rest view, its current and rest half-extents in tan space */
  function update({ quaternion, restQuaternion, tan, restTan, pixelRatio, time, opacity }) {
    _q.copy(restQuaternion).invert().multiply(quaternion);
    _q.slerpQuaternions(_identity, _q, parallax.turn);
    shared.uDelta.value.setFromMatrix4(_m4.makeRotationFromQuaternion(_q));
    shared.uTan.value.set(
      restTan.x + (tan.x - restTan.x) * parallax.zoom,
      restTan.y + (tan.y - restTan.y) * parallax.zoom,
    );
    // The backplate covers the rest view, whatever the screen's shape
    const plateY = Math.max(restTan.y, restTan.x / PLATE.aspect);
    shared.uPlateTan.value.set(plateY * PLATE.aspect, plateY);
    shared.uOpacity.value = opacity;
    starMaterial.uniforms.uPixel.value = pixelRatio;
    starMaterial.uniforms.uTime.value = time;
  }

  return {
    scene,
    camera,
    update,
    dispose() {
      band.geometry.dispose();
      band.material.uniforms.tBand.value?.dispose();
      band.material.dispose();
      stars?.geometry.dispose();
      starMaterial.dispose();
    },
  };
}
