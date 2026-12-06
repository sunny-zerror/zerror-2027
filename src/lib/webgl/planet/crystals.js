import { BufferAttribute, BufferGeometry, Euler, Mesh, PointLight, ShaderMaterial, Vector3 } from "three";
import { seededRandom } from "@/lib/webgl/noise";

/*
 * The quartz at the gate's feet (portal13.py, quartz()): three clusters of six-sided crystals with
 * pointed tips, tilted every way, deep blue glass lit from inside near the ground — each cluster
 * with a blue light of its own that glows on the piers and the dust around it. About's lake has
 * two clusters of its own on its far bank (lake2.py).
 */

/** Clusters: where (x, z in front of the gate), how big, how many crystals — the hero script's three */
const CLUSTERS = [
  { x: -1.25, z: 0.5, size: 1.45, count: 6 },
  { x: 1.4, z: 0.6, size: 1.05, count: 5 },
  { x: -0.4, z: 1.5, size: 0.65, count: 3 },
];

/** The lights inside: colour (the script's 0.1, 0.3, 1.0), strength and reach per unit of cluster size, and how high in it */
export const CRYSTAL_LIGHT = { color: [0.1, 0.3, 1.0], intensity: 1.6, distance: 3.2, lift: 0.08 };

/** The hero's moon, which glints on the facets */
const MOON = new Vector3(0.269, 0.218, -0.937).normalize();

function crystalGeometry(random, clusters, ground) {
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
      const base = new Vector3(cluster.x + (random() - 0.5) * 0.24, floor, cluster.z + (random() - 0.5) * 0.24);
      crystal(base, height, radius);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("aHeight", new BufferAttribute(new Float32Array(heights), 1));
  geometry.setAttribute("aSeed", new BufferAttribute(new Float32Array(seeds), 1));
  return geometry;
}

/** The crystals and their lights. `ground(x, y)` (y is −z) puts each cluster on the land */
export function createCrystals({ ground, clusters = CLUSTERS, moon = MOON, light = {}, seed = 9 }) {
  const random = seededRandom(seed);
  const geometry = crystalGeometry(random, clusters, ground);
  const uniforms = {
    uWorld: { value: 1 },
    uMoon: { value: moon.clone().normalize() },
    uTime: { value: 0 },
  };
  const material = new ShaderMaterial({
    uniforms,
    transparent: true,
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
        vec3 color = deep
          + glow * (0.08 + 1.1 * inner) * (0.35 + 0.65 * facet)
          + vec3(0.2, 0.4, 1.0) * fresnel * 0.55
          + vec3(0.8, 0.9, 1.0) * glint * 3.0 * (0.6 + 0.4 * sin(uTime * 1.3 + vSeed * 40.0));
        gl_FragColor = vec4(min(color, vec3(24.0)), uWorld);
      }
    `,
  });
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
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
