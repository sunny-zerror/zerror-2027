import { BufferAttribute, BufferGeometry, Mesh, NoBlending, OrthographicCamera, Scene, ShaderMaterial } from "three";

/** One triangle that covers the whole viewport (uv 0–1 across the visible part) */
export function createFullscreenTriangle() {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  return geometry;
}

export const passVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/** A material that computes every texel of a render target — no blending, no depth */
export function createPassMaterial({ uniforms, fragmentShader, vertexShader = passVertexShader }) {
  return new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    blending: NoBlending,
    depthTest: false,
    depthWrite: false,
  });
}

/** Runs pass materials over render targets: the GPU-side "for every pixel" loop */
export class Pass {
  constructor() {
    this.scene = new Scene();
    this.camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.mesh = new Mesh(createFullscreenTriangle());
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
  }

  render(renderer, material, target) {
    this.mesh.material = material;
    renderer.setRenderTarget(target);
    renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.mesh.geometry.dispose();
  }
}
