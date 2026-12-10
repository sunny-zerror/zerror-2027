import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  CustomBlending,
  DoubleSide,
  Euler,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PMREMGenerator,
  PointLight,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import { glslFogBody } from "@/lib/webgl/planet/fog";
import { seededRandom } from "@/lib/webgl/noise";

/*
 * The quartz at the gate's feet (portal13.py, quartz()): three clusters of six-sided crystals with
 * pointed tips, tilted every way, deep blue glass lit from inside near the ground — each cluster
 * with a blue light of its own that glows on the piers and the dust around it. About's lake has
 * two clusters of its own on its far bank (lake2.py).
 *
 * The Home hero's are polished (`glass`): the brand's blue, clear-coated and reflective — the
 * night sky's lights in their facets (createCrystalEnvironment) and the moon glinting off them —
 * and still lit from inside near the ground.
 */

/** Clusters: where (x, z in front of the gate), how big, how many crystals — the hero script's three */
export const CLUSTERS = [
  { x: -1.25, z: 0.5, size: 1.45, count: 6 },
  { x: 1.4, z: 0.6, size: 1.05, count: 5 },
  { x: -0.4, z: 1.5, size: 0.65, count: 3 },
];

/** The lights inside: colour (the script's 0.1, 0.3, 1.0), strength and reach per unit of cluster size, and how high in it */
export const CRYSTAL_LIGHT = { color: [0.1, 0.3, 1.0], intensity: 1.6, distance: 3.2, lift: 0.08 };

/** The hero's moon, which glints on the facets */
export const MOON = new Vector3(0.269, 0.218, -0.937).normalize();

function crystalGeometry(random, clusters, ground, spread = 1) {
  const positions = [];
  const heights = [];
  const seeds = [];
  const _a = new Vector3();
  const tilt = new Euler();

  const crystal = (base, height, radius) => {
    tilt.set((random() - 0.5) * 0.9, random() * 6, (random() - 0.5) * 0.9);
    const turn = random();
    const tip = radius * (1.4 + random() * 0.5);
    const seed = random();
    const point = (x, y, z) => _a.set(x, y, z).applyEuler(tilt).add(base).toArray();
    const ring = [];
    const top = [];
    for (let k = 0; k < 6; k++) {
      const a = ((k + turn) * Math.PI) / 3;
      ring.push(point(Math.cos(a) * radius, -0.04, Math.sin(a) * radius));
      const s = 0.97 + random() * 0.03;
      top.push(point(Math.cos(a) * radius * s, height - tip, Math.sin(a) * radius * s));
    }
    const apex = point((random() - 0.5) * 0.24 * radius, height, (random() - 0.5) * 0.24 * radius);
    const push = (p, h) => {
      positions.push(...p);
      heights.push(h);
      seeds.push(seed);
    };
    const hTop = (height - tip) / height;
    for (let k = 0; k < 6; k++) {
      const n = (k + 1) % 6;
      // The side, then the facet up to the point (wound to face out)
      push(ring[k], 0);
      push(top[k], hTop);
      push(ring[n], 0);
      push(ring[n], 0);
      push(top[k], hTop);
      push(top[n], hTop);
      push(top[k], hTop);
      push(apex, 1);
      push(top[n], hTop);
    }
  };

  for (const cluster of clusters) {
    const floor = ground(cluster.x, -cluster.z);
    for (let j = 0; j < cluster.count; j++) {
      const height = (j === 0 ? 0.55 : 0.18 + random() * 0.24) * cluster.size;
      const radius = height * (0.13 + random() * 0.05);
      const jitter = [(random() - 0.5) * 0.24 * spread, (random() - 0.5) * 0.24 * spread];
      const [dx, dz] = j === 0 && cluster.lead ? cluster.lead : jitter;
      const base = new Vector3(cluster.x + dx, floor, cluster.z + dz);
      crystal(base, height, radius);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("aHeight", new BufferAttribute(new Float32Array(heights), 1));
  geometry.setAttribute("aSeed", new BufferAttribute(new Float32Array(seeds), 1));
  return geometry;
}

/**
 * What polished crystals reflect (a PMREM environment): the night — black overhead, a deep blue
 * glow round the horizon — the moon behind the gate, and a pale band of the Milky Way — `size` texels
 * a face (the hero's 256; smaller is quicker to make). Returns { texture, dispose }.
 */
export function createCrystalEnvironment(renderer) {
  const scene = new Scene();
  const sky = new Mesh(
    new SphereGeometry(10, 32, 16),
    new ShaderMaterial({
      side: BackSide,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          float horizon = exp(-abs(vDir.y) * 5.0);
          float band = exp(-pow(dot(vDir, normalize(vec3(0.62, -0.5, 0.6))), 2.0) * 30.0);
          vec3 color = vec3(0.0, 0.012, 0.09) * horizon * 3.0 + vec3(0.25, 0.3, 0.55) * band * 0.6;
          gl_FragColor = vec4(color, 1.0);
        }
      `,
    }),
  );
  const moon = new Mesh(new SphereGeometry(0.7, 16, 8), new MeshBasicMaterial({ color: new Color(6, 6.6, 8) }));
  moon.position.copy(MOON).multiplyScalar(8);
  const glow = new Mesh(new SphereGeometry(1.6, 16, 8), new MeshBasicMaterial({ color: new Color(0.6, 0.75, 1.6) }));
  glow.position.set(-6, 1.5, 5);
  scene.add(sky, moon, glow);
  const pmrem = new PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.02, 0.1, 100);
  pmrem.dispose();
  scene.traverse((object) => {
    object.geometry?.dispose();
    object.material?.dispose();
  });
  return { texture: target.texture, dispose: () => target.dispose() };
}

/** A polished crystal's look: its colour (sRGB, the brand's blue), how much of the sky it reflects, its inner light */
const GLASS = { metalness: 0.3, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, reflect: 2.4, glow: 0.9 };

/**
 * Polished crystals (MeshPhysicalMaterial): `color` (sRGB 0–1), the night in their facets
 * (`envMap`), the moon's glint — each facet flat, its normal worked out once on the CPU (a sliver
 * of a facet gets an upright one rather than none: a NaN would spread through the bloom) — and
 * their inner light, strongest at the foot (aHeight)
 */
function createGlassMaterial(geometry, { color, envMap, fog }, uniforms) {
  geometry.computeVertexNormals();
  const normal = geometry.attributes.normal;
  for (let i = 0; i < normal.count; i++) {
    if (Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)) < 1e-6) normal.setXYZ(i, 0, 1, 0);
  }
  const tint = new Color().setRGB(...color, "srgb");
  const material = new MeshPhysicalMaterial({
    color: tint,
    metalness: GLASS.metalness,
    roughness: GLASS.roughness,
    clearcoat: GLASS.clearcoat,
    clearcoatRoughness: GLASS.clearcoatRoughness,
    envMap,
    envMapIntensity: GLASS.reflect,
    emissive: tint,
    emissiveIntensity: GLASS.glow,
    transparent: true,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWorld = uniforms.uWorld;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float aHeight;\nvarying float vCrystalHeight;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvCrystalHeight = aHeight;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uWorld;\nvarying float vCrystalHeight;")
      .replace(
        "#include <emissivemap_fragment>",
        /* glsl */ `#include <emissivemap_fragment>
        // Lit from inside, near the ground
        totalEmissiveRadiance *= 0.25 + 1.6 * pow(max(1.0 - vCrystalHeight, 0.0), 2.0);`,
      )
      .replace("#include <dithering_fragment>", "#include <dithering_fragment>\ngl_FragColor.a *= uWorld;");
    if (!fog) return;
    // In the night's fog (planet/fog.js: the hero land's)
    Object.assign(shader.uniforms, fog);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vFogAt;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvFogAt = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vFogAt;\n${glslFogBody}`)
      .replace(
        "#include <dithering_fragment>",
        "#include <dithering_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uFogLight * fogGlow(vFogAt), fogThrough(vFogAt, 1.0));",
      );
  };
  return material;
}

/**
 * The crystals and their lights. `ground(x, y)` (y is −z) puts each cluster on the land; `glass`
 * ({ color, envMap, fog? } — fog: planet/fog.js's uniforms) polishes them (the Home hero's); `clear` makes them the script's clear quartz
 * (Home's closing call); `spread` scatters each cluster's crystals that many times wider (the script's
 * Join us land: 2.2)
 */
export function createCrystals({
  ground,
  clusters = CLUSTERS,
  moon = MOON,
  light = {},
  seed = 9,
  glass = null,
  clear = false,
  spread = 1,
}) {
  const random = seededRandom(seed);
  const geometry = crystalGeometry(random, clusters, ground, spread);
  const uniforms = {
    uWorld: { value: 1 },
    uMoon: { value: moon.clone().normalize() },
    uTime: { value: 0 },
  };
  const material = glass ? createGlassMaterial(geometry, glass, uniforms) : createQuartzMaterial(uniforms, clear);
  const mesh = new Mesh(geometry, material);

  // Each cluster's light, low inside it
  const settings = { ...CRYSTAL_LIGHT, ...light };
  const lights = clusters.map((cluster) => {
    const core = new PointLight(0xffffff, 0, settings.distance * cluster.size, 2);
    core.color.setRGB(...settings.color);
    core.userData.strength = settings.intensity * cluster.size;
    core.position.set(cluster.x, ground(cluster.x, -cluster.z) + settings.lift * cluster.size + 0.05, cluster.z);
    return core;
  });

  return {
    mesh,
    lights,
    uniforms,
    clusters: clusters.map((cluster, index) => ({ ...cluster, light: lights[index] })),
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

/**
 * The quartz: deep blue glass, each facet flat, lit from inside near the ground, the moon glinting —
 * or `clear`, as the script's is (transmission, a blue absorption, the light inside): the land seen
 * through each face, its edges catching the light, the blue rising from its foot (premultiplied, so
 * what's behind shows dimmed by its body)
 */
function createQuartzMaterial(uniforms, clear = false) {
  return new ShaderMaterial({
    uniforms,
    transparent: true,
    ...(clear && {
      defines: { CLEAR: "" },
      side: DoubleSide,
      depthWrite: false,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
    }),
    vertexShader: /* glsl */ `
      attribute float aHeight;
      attribute float aSeed;
      varying vec3 vWorld;
      varying float vHeight;
      varying float vSeed;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vHeight = aHeight;
        vSeed = aSeed;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uWorld;
      uniform vec3 uMoon;
      uniform float uTime;
      varying vec3 vWorld;
      varying float vHeight;
      varying float vSeed;
      void main() {
        // Each facet flat, as cut glass (a sliver of a facet can have no area on screen: no NaN from it)
        vec3 across = cross(dFdx(vWorld), dFdy(vWorld));
        float area = length(across);
        vec3 normal = area > 1e-10 ? across / area : vec3(0.0, 1.0, 0.0);
        vec3 view = normalize(cameraPosition - vWorld);
        if (dot(normal, view) < 0.0) normal = -normal;
        float facing = abs(dot(normal, view));
        // pow() of a hair below zero is NaN, which the bloom would spread
        float fresnel = pow(max(1.0 - facing, 0.0), 3.0);
        float facet = fract(sin(dot(floor(normal * 7.0) + vSeed * 13.0, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        float glint = pow(max(dot(reflect(-uMoon, normal), view), 0.0), 48.0);
        float inner = pow(max(1.0 - vHeight, 0.0), 2.2);
        vec3 deep = vec3(0.002, 0.008, 0.06);
        vec3 glow = vec3(0.04, 0.16, 1.0);
        float twinkle = 0.6 + 0.4 * sin(uTime * 1.3 + vSeed * 40.0);
        #ifdef CLEAR
          // See-through at the face, denser towards its edges and its glowing foot; the light inside
          // rising to its point, where the facets gather it
          float body = 0.2 + 0.5 * fresnel + 0.25 * inner;
          float tip = smoothstep(0.72, 1.0, vHeight);
          vec3 color = glow * (0.01 + 0.18 * inner + 0.16 * tip) * (0.4 + 0.6 * facet)
            + vec3(0.25, 0.4, 0.9) * fresnel * 0.12
            + vec3(0.8, 0.9, 1.0) * glint * 2.0 * twinkle;
          gl_FragColor = vec4(min(color, vec3(24.0)) * uWorld, clamp(body, 0.0, 1.0) * uWorld);
        #else
          vec3 color = deep
            + glow * (0.08 + 1.1 * inner) * (0.35 + 0.65 * facet)
            + vec3(0.2, 0.4, 1.0) * fresnel * 0.55
            + vec3(0.8, 0.9, 1.0) * glint * 3.0 * twinkle;
          gl_FragColor = vec4(min(color, vec3(24.0)), uWorld);
        #endif
      }
    `,
  });
}
