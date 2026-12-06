import { HalfFloatType, Matrix4, PerspectiveCamera, Plane, Vector3, Vector4, WebGLRenderTarget } from "three";

/*
 * A level mirror — the lake's still water, the room's glossy floor: the world drawn again from the
 * camera reflected in the plane at `height`, into a texture the surface reads back where it sits
 * on screen (three's Reflector, addons/objects/Reflector.js, with its oblique clip plane, so
 * nothing below the surface shows in it). The world calls `update(camera)`, renders into `target`
 * with `camera` (the mirrored one), then the surface's material samples it through `matrix`.
 */

/** Pushes the clip plane a touch below the surface, so the waterline doesn't flicker */
const CLIP_BIAS = 0.003;

const _normal = new Vector3(0, 1, 0);
const _point = new Vector3();
const _eye = new Vector3();
const _view = new Vector3();
const _look = new Vector3();
const _target = new Vector3();
const _rotation = new Matrix4();
const _plane = new Plane();
const _clip = new Vector4();
const _q = new Vector4();

/** Projected texture lookups: clip space −1…1 to texture 0…1 */
const BIAS = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

export function createMirror({ height, scale = 0.5 }) {
  const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
  const camera = new PerspectiveCamera();
  const matrix = new Matrix4();

  /** Places the mirrored camera for `main`; false when the camera is below the surface (nothing to see) */
  function update(main) {
    _point.set(0, height, 0);
    _eye.setFromMatrixPosition(main.matrixWorld);
    _view.subVectors(_point, _eye);
    if (_view.dot(_normal) > 0) return false;

    // The eye, and where it looks, reflected in the plane
    _view.reflect(_normal).negate().add(_point);
    _rotation.extractRotation(main.matrixWorld);
    _look.set(0, 0, -1).applyMatrix4(_rotation).add(_eye);
    _target.subVectors(_point, _look).reflect(_normal).negate().add(_point);
    camera.position.copy(_view);
    camera.up.set(0, 1, 0).applyMatrix4(_rotation).reflect(_normal);
    camera.lookAt(_target);
    camera.far = main.far;
    camera.updateMatrixWorld();
    camera.projectionMatrix.copy(main.projectionMatrix);

    matrix.copy(BIAS).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);

    // The near plane tilted onto the surface (Lengyel's oblique clipping)
    _plane.setFromNormalAndCoplanarPoint(_normal, _point).applyMatrix4(camera.matrixWorldInverse);
    _clip.set(_plane.normal.x, _plane.normal.y, _plane.normal.z, _plane.constant);
    const p = camera.projectionMatrix.elements;
    _q.set((Math.sign(_clip.x) + p[8]) / p[0], (Math.sign(_clip.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
    _clip.multiplyScalar(2 / _clip.dot(_q));
    p[2] = _clip.x;
    p[6] = _clip.y;
    p[10] = _clip.z + 1 - CLIP_BIAS;
    p[14] = _clip.w;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    return true;
  }

  return {
    height,
    target,
    camera,
    matrix,
    update,
    setSize(width, height_) {
      target.setSize(Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height_ * scale)));
    },
    dispose() {
      target.dispose();
    },
  };
}

/**
 * Lets a lit material (MeshStandardMaterial) reflect a mirror: its own shading, plus what the
 * mirror sees, by the Fresnel term — blurred upward a little, as a rough floor smears it.
 * `uniforms.uMirror` scales it (0 while the mirror isn't drawn).
 */
export function reflectInMaterial(material, mirror, { strength = 1, blur = 0.004, base = 0.04 } = {}) {
  const uniforms = {
    tMirror: { value: mirror.target.texture },
    uMirrorMatrix: { value: mirror.matrix },
    uMirror: { value: 0 },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform mat4 uMirrorMatrix;\nvarying vec4 vMirrorUv;")
      .replace(
        "#include <worldpos_vertex>",
        "#include <worldpos_vertex>\nvMirrorUv = uMirrorMatrix * modelMatrix * vec4(transformed, 1.0);",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform sampler2D tMirror;\nuniform float uMirror;\nvarying vec4 vMirrorUv;",
      )
      .replace(
        "#include <opaque_fragment>",
        /* glsl */ `
        {
          vec2 uv = vMirrorUv.xy / vMirrorUv.w;
          vec3 seen = vec3(0.0);
          for (int i = 0; i < 5; i++) seen += texture2D(tMirror, uv + vec2(0.0, float(i) * ${blur.toFixed(4)})).rgb;
          float facing = clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
          float fresnel = ${base.toFixed(3)} + (1.0 - ${base.toFixed(3)}) * pow(1.0 - facing, 5.0);
          outgoingLight += seen * 0.2 * fresnel * uMirror * ${strength.toFixed(3)};
        }
        #include <opaque_fragment>`,
      );
  };
  material.customProgramCacheKey = () => `mirror-${strength}-${blur}-${base}`;
  return uniforms;
}
