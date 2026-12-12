import {
  AdditiveBlending,
  CylinderGeometry,
  DoubleSide,
  Group,
  ImageLoader,
  Mesh,
  PlaneGeometry,
  RepeatWrapping,
  ShaderMaterial,
  SRGBColorSpace,
  Texture,
} from "three";

/*
 * The IGLOO clone's links room round its shapes, over its footer floor (igloo-floor.js): the
 * forcefield — an open cylinder of triangles rising from the floor round the shape, rippling with
 * noise, fading up its height, at its rim and towards the eye (scenes/entry/Forcefield.js) — and
 * the ring of light hung over it, turning slowly and breathing (RoomRing.js). Their shaders and
 * numbers as they are, in the floor's frame: its top at the origin, in the shapes' model units
 * (the clone's shapes are the same size as ours, its room in the same units). A part of a
 * particle-volume.js landing, as its floor is.
 */

/** The forcefield's triangles (the clone's igloo/triangles_tiling, as the Home hero's intro has it) */
const TRIANGLES_URL = "/images/home/hero/igloo-triangles.webp";

/**
 * Where the clone has them, from its floor's top (−10.13 in its room, where the forcefield stands):
 * the forcefield a cylinder 3 tall and 1 round, raised to stand on its foot, at 0.28 of that; the
 * ring a 1 × 1 plane laid flat, raised 1.5, on a mesh 0.13 below the floor's top, at 0.57 — its light
 * 0.725 over the floor, 0.38 over the shape's middle. Hung `drop` lower here: seen from the shape's
 * middle as the clone sees it, the ring's near arc is off the top of the screen and its far arc
 * just under the top edge — where the site's header sits (the clone has none there) — so lowered
 * 0.1 its far arc shows under the header, as the clone's does at the top of its room.
 */
const ROOM = {
  forcefield: { height: 3, segments: 64, rings: 6, scale: 0.28, y: 0 },
  ring: { raise: 1.5, scale: 0.57, y: -0.13, drop: 0.1 },
};

/** The clone's layered sine noise (shaders/chunks.js sinenoise1) */
const glslSineNoise = /* glsl */ `
  #define sinlayer(frX, frY, frZ) val += sin(dot(p, vec3(frX, frY, frZ)));
  float sinenoise1(vec3 p) {
    float val = 0.0;
    sinlayer(1.5, 3.4598, 1.234);
    sinlayer(3.12, -3.234, 4.221);
    sinlayer(0.355, 2.3, -1.375);
    sinlayer(-0.156, -3.34, -0.4566);
    sinlayer(-4.1235, -0.485, -1.45);
    sinlayer(2.54, -0.879, -2.123);
    return val / 6.0;
  }
`;

/** Forcefield.js's material, verbatim (its global clock as `time`) */
function createForcefield(triangles) {
  const { height, segments, rings, scale, y } = ROOM.forcefield;
  const geometry = new CylinderGeometry(1, 1, height, segments, rings, true);
  geometry.translate(0, height * 0.5, 0);
  const material = new ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      uAlpha: { value: 0 },
      uHeight: { value: height },
      tTriangles: { value: triangles },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vPos;
      varying vec3 vNormal;
      varying vec3 vEye;

      void main() {
        vUv = uv;

        vec3 pos = position;
        vPos = (modelMatrix * vec4(position, 1.0)).xyz;

        // for fresnel
        vNormal = normalMatrix * normal;
        vEye = -(modelViewMatrix * vec4(position, 1.0)).xyz;

        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      ${glslSineNoise}

      varying vec2 vUv;
      varying vec3 vPos;
      varying vec3 vNormal;
      varying vec3 vEye;

      uniform float time;
      uniform float uAlpha;
      uniform sampler2D tTriangles;

      void main() {
        vec2 uv = vUv;

        // correct aspect for cylinder
        uv.x *= 2.0;

        vec3 pos = vPos;
        float t = time * 0.5;

        // animated noise
        float noise = sinenoise1(pos * 4.0 + vec3(0.0, t * 0.45, -t * 0.13)) * 0.5 + 0.5;
        noise *= sinenoise1(pos * 2.0 + vec3(t * 0.3, -t * 0.27, t * 0.2)) * 0.5 + 0.5;
        noise = sin(noise * 15.0 - t * 7.0) * 0.5 + 0.5;
        noise = pow(noise, 4.0);

        // triangle texture, distorted with above noise
        float triangles = texture2D(tTriangles, uv * 6.0 + vec2(noise * 0.05)).r;

        // fade at top, edges, slight fresnel
        float fresnel = 1.0 - max(0.0, dot(normalize(vNormal), normalize(vEye)));
        float softedge = 1.0 - smoothstep(0.65, 0.99, fresnel);
        fresnel = mix(fresnel, 1.0, 0.25);
        float fadetop = 1.0 - smoothstep(0.5, 1.0, vUv.y);

        // composite final alpha
        float alpha = (noise * triangles * 2.0 + noise * 0.03) * fresnel * softedge * fadetop;

        // animate on scroll
        alpha *= uAlpha;

        vec3 color = vec3(1.0);

        gl_FragColor = vec4(color, alpha);
      }
    `,
    side: DoubleSide,
    transparent: true,
    blending: AdditiveBlending,
  });
  const mesh = new Mesh(geometry, material);
  mesh.position.y = y;
  mesh.scale.setScalar(scale);
  mesh.renderOrder = 15;
  mesh.frustumCulled = false;
  return mesh;
}

/** RoomRing.js's material, verbatim (its global clock as `time`) */
function createRing() {
  const { raise, scale, y, drop } = ROOM.ring;
  const geometry = new PlaneGeometry(1, 1);
  geometry.rotateX(Math.PI * 0.5);
  geometry.translate(0, raise, 0);
  const material = new ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      uAlpha: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float time;

      varying vec2 vUv;

      vec2 rotate(vec2 v, float a) {
        float s = sin(a);
        float c = cos(a);
        mat2 m = mat2(c, s, -s, c);
        return m * v;
      }

      void main() {
        vUv = uv;

        vec3 pos = position;
        pos.xz = rotate(pos.xz, -time * 0.2);

        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float time;
      uniform float uAlpha;

      varying vec2 vUv;

      void main() {
        vec3 color = vec3(2.0);

        // draw ring
        float dist = length(vUv - 0.5);
        float alpha = smoothstep(0.5, 0.3, dist);
        alpha *= smoothstep(0.3, 0.4, dist);
        alpha *= smoothstep(0.03, 0.1, abs(vUv.x - 0.5));

        // subtle animation
        alpha *= mix(1.0, 0.8, sin(time * 2.0 + dist + vUv.x * 2.0 + vUv.y) * 0.5 + 0.5);

        // (here, faded in and out with its floor)
        gl_FragColor = vec4(color, alpha * uAlpha);
      }
    `,
    transparent: true,
    blending: AdditiveBlending,
  });
  const mesh = new Mesh(geometry, material);
  mesh.position.y = y - drop;
  mesh.scale.setScalar(scale);
  mesh.renderOrder = 3;
  mesh.frustumCulled = false;
  return mesh;
}

/**
 * The room, `group` placed by its owner at the floor's top, reaching `height` over it:
 * `update(time, presence)` before each draw — its clock (seconds) and how present it is (0–1, with
 * its floor)
 */
export class IglooRoom {
  constructor(triangles) {
    this.triangles = triangles;
    this.forcefield = createForcefield(triangles);
    this.ring = createRing();
    this.meshes = [this.forcefield, this.ring];
    this.group = new Group();
    this.group.add(...this.meshes);
    // How high it reaches over the floor: the forcefield's top
    this.height = ROOM.forcefield.height * ROOM.forcefield.scale + ROOM.forcefield.y;
  }

  update(time, presence = 1) {
    for (const { material } of this.meshes) {
      material.uniforms.time.value = time;
      material.uniforms.uAlpha.value = presence;
    }
  }

  dispose() {
    for (const { geometry, material } of this.meshes) {
      geometry.dispose();
      material.dispose();
    }
    this.triangles.dispose();
  }
}

/** The triangles' image, fetched and decoded once a visit, as the floor's files are (igloo-floor.js) */
let image = null;
function trianglesImage() {
  image ??= new ImageLoader().loadAsync(TRIANGLES_URL).catch((error) => {
    image = null;
    throw error;
  });
  return image;
}

/** Fetches the room's image ahead of the page that shows it */
export function preloadIglooRoom() {
  trianglesImage().catch(() => {});
}

/** Loads the room (its triangles) — null if they can't load */
export async function loadIglooRoom({ anisotropy = 1 } = {}) {
  try {
    const triangles = new Texture(await trianglesImage());
    triangles.needsUpdate = true;
    // As the clone's KTX2: sRGB, repeating, read top row first
    triangles.colorSpace = SRGBColorSpace;
    triangles.flipY = false;
    triangles.wrapS = triangles.wrapT = RepeatWrapping;
    triangles.anisotropy = anisotropy;
    return new IglooRoom(triangles);
  } catch (error) {
    console.warn("IglooRoom could not load:", error);
    return null;
  }
}
