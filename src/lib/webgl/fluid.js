import { HalfFloatType, LinearFilter, NearestFilter, RGBAFormat, Vector2, Vector3, WebGLRenderTarget } from "three";
import { createPassMaterial } from "@/lib/webgl/pass";

/*
 * A small stable-fluids simulation (velocity only) that the pointer stirs. Its velocity texture,
 * in screen space, is what pushes the particles around. Its settings (first ported from the IGLOO clone's footer):
 * no vorticity, no borders, a wide soft brush.
 */
const SETTINGS = {
  resolution: 128,
  splatRadius: 0.22,
  splatForce: 35,
  velocityDissipation: 0.98,
  pressureDissipation: 0.86,
  pressureIterations: 3,
  /** A new stroke starts when the pointer rests this long (s): its first move doesn't splat */
  strokeGap: 0.15,
};

/** Samples the four neighbours of each texel */
const neighboursVertexShader = /* glsl */ `
  uniform vec2 texelSize;

  varying vec2 vUv;
  varying vec2 vL;
  varying vec2 vR;
  varying vec2 vT;
  varying vec2 vB;

  void main() {
    vUv = uv;
    vL = uv - vec2(texelSize.x, 0.0);
    vR = uv + vec2(texelSize.x, 0.0);
    vT = uv + vec2(0.0, texelSize.y);
    vB = uv - vec2(0.0, texelSize.y);
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const neighbours = /* glsl */ `
  varying vec2 vUv;
  varying vec2 vL;
  varying vec2 vR;
  varying vec2 vT;
  varying vec2 vB;
`;

function createTarget(filter) {
  const { resolution } = SETTINGS;
  return new WebGLRenderTarget(resolution, resolution, {
    type: HalfFloatType,
    format: RGBAFormat,
    minFilter: filter,
    magFilter: filter,
    depthBuffer: false,
  });
}

/** A read / write pair of render targets, swapped after every pass */
function createPingPong(filter) {
  const pair = {
    read: createTarget(filter),
    write: createTarget(filter),
    swap() {
      [pair.read, pair.write] = [pair.write, pair.read];
    },
    dispose() {
      pair.read.dispose();
      pair.write.dispose();
    },
  };
  return pair;
}

export class Fluid {
  /** The pointer, 0–1 across the canvas with y up — set `position`, the rest is bookkeeping */
  pointer = { position: new Vector2(0.5, 0.5), previous: new Vector2(0.5, 0.5), lastSplat: -1, lastUpdate: -1 };

  constructor(renderer, pass) {
    this.renderer = renderer;
    this.pass = pass;
    this.velocity = createPingPong(LinearFilter);
    this.pressure = createPingPong(NearestFilter);
    this.divergence = createTarget(NearestFilter);

    const texelSize = { value: new Vector2().setScalar(1 / SETTINGS.resolution) };

    this.splat = createPassMaterial({
      uniforms: {
        uTarget: { value: null },
        aspectRatio: { value: 1 },
        color: { value: new Vector3() },
        point: { value: new Vector2() },
        prevPoint: { value: new Vector2() },
        radius: { value: SETTINGS.splatRadius },
      },
      fragmentShader: /* glsl */ `
        uniform sampler2D uTarget;
        uniform float aspectRatio;
        uniform vec3 color;
        uniform vec2 point;
        uniform vec2 prevPoint;
        uniform float radius;

        varying vec2 vUv;

        // Distance to the segment the pointer swept this frame
        float line(vec2 uv, vec2 a, vec2 b) {
          vec2 pa = uv - a;
          vec2 ba = b - a;
          pa.x *= aspectRatio;
          ba.x *= aspectRatio;
          float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-8), 0.0, 1.0);
          return length(pa - ba * h);
        }

        void main() {
          float strength = clamp(1.0 - line(vUv, prevPoint, point) / radius, 0.0, 1.0);
          vec3 splat = strength * strength * strength * color;
          gl_FragColor = vec4(texture2D(uTarget, vUv).xyz + splat, 1.0);
        }
      `,
    });

    this.divergenceMaterial = createPassMaterial({
      uniforms: { texelSize, uVelocity: { value: null } },
      vertexShader: neighboursVertexShader,
      fragmentShader: /* glsl */ `
        uniform sampler2D uVelocity;
        ${neighbours}

        void main() {
          float L = texture2D(uVelocity, vL).x;
          float R = texture2D(uVelocity, vR).x;
          float T = texture2D(uVelocity, vT).y;
          float B = texture2D(uVelocity, vB).y;
          gl_FragColor = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
        }
      `,
    });

    this.fade = createPassMaterial({
      uniforms: { uTexture: { value: null }, value: { value: 1 } },
      fragmentShader: /* glsl */ `
        uniform sampler2D uTexture;
        uniform float value;

        varying vec2 vUv;

        void main() {
          gl_FragColor = vec4(value * texture2D(uTexture, vUv).rgb, 1.0);
        }
      `,
    });

    this.pressureMaterial = createPassMaterial({
      uniforms: { texelSize, uPressure: { value: null }, uDivergence: { value: null } },
      vertexShader: neighboursVertexShader,
      fragmentShader: /* glsl */ `
        uniform sampler2D uPressure;
        uniform sampler2D uDivergence;
        ${neighbours}

        void main() {
          float L = texture2D(uPressure, vL).x;
          float R = texture2D(uPressure, vR).x;
          float T = texture2D(uPressure, vT).x;
          float B = texture2D(uPressure, vB).x;
          float divergence = texture2D(uDivergence, vUv).x;
          gl_FragColor = vec4((L + R + B + T - divergence) * 0.25, 0.0, 0.0, 1.0);
        }
      `,
    });

    this.gradientSubtract = createPassMaterial({
      uniforms: { texelSize, uPressure: { value: null }, uVelocity: { value: null } },
      vertexShader: neighboursVertexShader,
      fragmentShader: /* glsl */ `
        uniform sampler2D uPressure;
        uniform sampler2D uVelocity;
        ${neighbours}

        void main() {
          float L = texture2D(uPressure, vL).x;
          float R = texture2D(uPressure, vR).x;
          float T = texture2D(uPressure, vT).x;
          float B = texture2D(uPressure, vB).x;
          vec2 velocity = texture2D(uVelocity, vUv).xy - vec2(R - L, T - B);
          gl_FragColor = vec4(velocity, 0.0, 1.0);
        }
      `,
    });

    this.advection = createPassMaterial({
      uniforms: { texelSize, uVelocity: { value: null }, dt: { value: 1 }, dissipation: { value: 1 } },
      fragmentShader: /* glsl */ `
        uniform sampler2D uVelocity;
        uniform vec2 texelSize;
        uniform float dt;
        uniform float dissipation;

        varying vec2 vUv;

        void main() {
          vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
          gl_FragColor = vec4(texture2D(uVelocity, coord).rgb * dissipation, 1.0);
        }
      `,
    });
  }

  /** The current velocity field: xy in texels per frame, screen space */
  get texture() {
    return this.velocity.read.texture;
  }

  /** `time` in seconds, `delta` in 60fps frames, `aspect` of the canvas */
  step(time, delta, aspect) {
    const { renderer, pass, pointer } = this;

    // The pointer's path since the last update becomes a stroke of velocity
    if (time - pointer.lastUpdate >= 0.016) {
      const moveX = pointer.position.x - pointer.previous.x;
      const moveY = pointer.position.y - pointer.previous.y;
      if (moveX || moveY) {
        const newStroke = time - pointer.lastSplat > SETTINGS.strokeGap;
        const { uniforms } = this.splat;
        uniforms.uTarget.value = this.velocity.read.texture;
        uniforms.aspectRatio.value = aspect;
        uniforms.point.value.copy(pointer.position);
        uniforms.prevPoint.value.copy(newStroke ? pointer.position : pointer.previous);
        uniforms.color.value.set(moveX * aspect, moveY, 0).multiplyScalar(newStroke ? 0 : SETTINGS.splatForce);
        pass.render(renderer, this.splat, this.velocity.write);
        this.velocity.swap();
        pointer.lastSplat = time;
      }
      pointer.lastUpdate = time;
      pointer.previous.copy(pointer.position);
    }

    // Keep it incompressible: divergence → pressure → subtract its gradient
    this.divergenceMaterial.uniforms.uVelocity.value = this.velocity.read.texture;
    pass.render(renderer, this.divergenceMaterial, this.divergence);

    this.fade.uniforms.uTexture.value = this.pressure.read.texture;
    this.fade.uniforms.value.value = SETTINGS.pressureDissipation ** delta;
    pass.render(renderer, this.fade, this.pressure.write);
    this.pressure.swap();

    this.pressureMaterial.uniforms.uDivergence.value = this.divergence.texture;
    for (let i = 0; i < SETTINGS.pressureIterations; i++) {
      this.pressureMaterial.uniforms.uPressure.value = this.pressure.read.texture;
      pass.render(renderer, this.pressureMaterial, this.pressure.write);
      this.pressure.swap();
    }

    this.gradientSubtract.uniforms.uPressure.value = this.pressure.read.texture;
    this.gradientSubtract.uniforms.uVelocity.value = this.velocity.read.texture;
    pass.render(renderer, this.gradientSubtract, this.velocity.write);
    this.velocity.swap();

    // Carry the velocity along itself, fading out
    this.advection.uniforms.uVelocity.value = this.velocity.read.texture;
    this.advection.uniforms.dt.value = delta;
    this.advection.uniforms.dissipation.value = SETTINGS.velocityDissipation ** delta;
    pass.render(renderer, this.advection, this.velocity.write);
    this.velocity.swap();
  }

  dispose() {
    this.velocity.dispose();
    this.pressure.dispose();
    this.divergence.dispose();
    [
      this.splat,
      this.divergenceMaterial,
      this.fade,
      this.pressureMaterial,
      this.gradientSubtract,
      this.advection,
    ].forEach((material) => material.dispose());
  }
}
