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
  OneMinusConstantAlphaFactor,
  PMREMGenerator,
  PointLight,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SrcColorFactor,
  Vector3,
  ZeroFactor,
} from "three";
import { seededRandom } from "@/lib/webgl/noise";
import { LIGHTS } from "@/lib/webgl/planet/night";

/*
 * The quartz at the gate's feet (portal13.py, quartz()): three clusters of six-sided crystals with
 * pointed tips, tilted every way, deep blue glass lit from inside near the ground — each cluster
 * with a blue light of its own that glows on the piers and the dust around it. About's lake has
 * two clusters of its own on its far bank (lake2.py).
 *
 * `glass`: the brand's blue, clear-coated and reflective — the night sky's lights in their facets
 * (createCrystalEnvironment) and the moon glinting off them — and still lit from inside near the
 * ground (the Home hero's till 2026-12-14). The night world's (the pages' calls and the contact
 * page) and now the Home hero's are `solid`: the brand's blue as cut stone, opaque, every facet polished.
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
  // Each corner's place in its triangle, and which of the triangle's edges are the crystal's own
  // (solid crystals light them: createSolidMaterial)
  const corners = [];
  const edges = [];
  // Each crystal's cluster, as a number 0–1 of its own (the solid ones' shine keeps time by it) —
  // worked out from the cluster's place in the list, so the crystals' random shapes stay as they were
  const groups = [];
  const _a = new Vector3();
  const tilt = new Euler();

  const crystal = (base, height, radius, group) => {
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
    // A triangle: its corners, each with its height up the crystal, and whether each edge (the one
    // across from each corner) is one of the crystal's — not a side's diagonal, nor its foot
    const triangle = (points, own) => {
      points.forEach(([p, h], i) => {
        positions.push(...p);
        heights.push(h);
        seeds.push(seed);
        groups.push(group);
        corners.push(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0);
        edges.push(...own);
      });
    };
    const hTop = (height - tip) / height;
    for (let k = 0; k < 6; k++) {
      const n = (k + 1) % 6;
      // The side — its edge up the crystal, then its shoulder and its other edge — then the facet
      // up to the point (wound to face out)
      triangle(
        [
          [ring[k], 0],
          [top[k], hTop],
          [ring[n], 0],
        ],
        [0, 0, 1],
      );
      triangle(
        [
          [ring[n], 0],
          [top[k], hTop],
          [top[n], hTop],
        ],
        [1, 1, 0],
      );
      triangle(
        [
          [top[k], hTop],
          [apex, 1],
          [top[n], hTop],
        ],
        [1, 1, 1],
      );
    }
  };

  clusters.forEach((cluster, index) => {
    const floor = ground(cluster.x, -cluster.z);
    const group = (Math.sin((index + 1) * 12.9898) * 43758.5453) % 1;
    for (let j = 0; j < cluster.count; j++) {
      const height = (j === 0 ? 0.55 : 0.18 + random() * 0.24) * cluster.size;
      const radius = height * (0.13 + random() * 0.05);
      const jitter = [(random() - 0.5) * 0.24 * spread, (random() - 0.5) * 0.24 * spread];
      const [dx, dz] = j === 0 && cluster.lead ? cluster.lead : jitter;
      const base = new Vector3(cluster.x + dx, floor, cluster.z + dz);
      crystal(base, height, radius, Math.abs(group));
    }
  });

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("aHeight", new BufferAttribute(new Float32Array(heights), 1));
  geometry.setAttribute("aSeed", new BufferAttribute(new Float32Array(seeds), 1));
  geometry.setAttribute("aCluster", new BufferAttribute(new Float32Array(groups), 1));
  geometry.setAttribute("aCorner", new BufferAttribute(new Float32Array(corners), 3));
  geometry.setAttribute("aEdges", new BufferAttribute(new Float32Array(edges), 3));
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
 * Each facet flat: its normal worked out once on the CPU (a sliver of a facet gets an upright one
 * rather than none: a NaN would spread through the bloom)
 */
function flatNormals(geometry) {
  geometry.computeVertexNormals();
  const normal = geometry.attributes.normal;
  for (let i = 0; i < normal.count; i++) {
    if (Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)) < 1e-6) normal.setXYZ(i, 0, 1, 0);
  }
}

/**
 * Polished crystals (MeshPhysicalMaterial): `color` (sRGB 0–1), the night in their facets
 * (`envMap`), the moon's glint — each facet flat (flatNormals) — and their inner light, strongest
 * at the foot (aHeight)
 */
function createGlassMaterial(geometry, { color, envMap }, uniforms) {
  flatNormals(geometry);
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
  };
  return material;
}

/**
 * A solid crystal's look (the night world's — the user, 2026-12-11: "not translucent… solid, hard
 * and shiny", "glassy… shiny… every 5 to 8 seconds", "the color should match my brand blue"). Each
 * facet is a shade of the brand's blue as it reaches the screen — worked out as it's to be shown,
 * and drawn so the finish leaves it be (alpha over 1: planet/post.js; AgX turns any blue light
 * cyan-ish, and can't make the brand's from any amount of it): the
 * blue itself where the night's light meets it, deeper where a facet turns away, a lighter blue of
 * the same hue (`pale`: that far towards white) where the light or the night's glow it mirrors
 * catches it. Its `lit`: a base, the fill from behind the eye, the moon behind it (planet/night.js's
 * LIGHTS), a little more or less for each facet (`facets`), and the brightness of the night it
 * mirrors (`mirror` times; `reflect` of it face on, all of it at a graze). Its edges, polished bevels
 * (`bevel`), and its rim where its facets turn away (`rim`) take the lighter blue. Over that, glass:
 * the moon and the fill glint on the facets that catch them (`glint`: [moon, fill]; `sharp`), and now
 * and then a shine — a band of light sweeping up through a cluster (`shine`: every `every` s, each
 * cluster at its own pace in that range, out of step with the rest, taking `sweep` s, `width` of a
 * crystal's height wide)
 */
const SOLID = {
  lit: { base: 0.7, fill: 0.5, moon: 0.4 },
  facets: 0.4,
  mirror: 6,
  reflect: 0.4,
  pale: 0.3,
  glint: [24, 10],
  sharp: 360,
  bevel: 0.6,
  rim: 0.6,
  shine: { every: [5, 8], sweep: 0.9, width: 0.06, strength: 4 },
};

/**
 * Solid crystals: cut stone of `color` (sRGB 0–1), opaque, each facet flat (flatNormals) and
 * polished — the night in it worked out in the shader (createCrystalEnvironment's: black overhead, a
 * deep blue glow round the horizon, the Milky Way's pale band, the moon — and the moonlit snow below
 * the horizon), so there's no environment to make, nor any light to add, before it can be drawn
 */
function createSolidMaterial(geometry, { color, look: own = {} }, uniforms) {
  // The night world's look, but for what `own` changes (the Home hero's: seen further off, more of it)
  const look = { ...SOLID, ...own, lit: { ...SOLID.lit, ...own.lit }, shine: { ...SOLID.shine, ...own.shine } };
  flatNormals(geometry);
  const light = ({ color: rgb, intensity }) => new Vector3(...rgb).multiplyScalar(intensity);
  Object.assign(uniforms, {
    uColor: { value: new Color().setRGB(...color, "srgb") },
    uPale: { value: new Color().setRGB(...color.map((c) => c + (1 - c) * look.pale), "srgb") },
    uFill: {
      value: new Vector3(...LIGHTS.skyFill.from).sub(new Vector3(...LIGHTS.skyFill.to)).normalize(),
    },
    uMoonLight: { value: light(LIGHTS.moon) },
    uFillLight: { value: light(LIGHTS.skyFill) },
    // The shine sweeping through them now and then — off for a still frame (reduced motion)
    uShine: { value: 1 },
  });
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute float aHeight;
      attribute float aSeed;
      attribute vec3 aCorner;
      attribute vec3 aEdges;
      attribute float aCluster;
      varying vec3 vWorld;
      varying vec3 vNormal;
      varying float vHeight;
      varying float vSeed;
      varying vec3 vCorner;
      varying vec3 vEdges;
      varying float vCluster;
      void main() {
        vCluster = aCluster;
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vNormal = mat3(modelMatrix) * normal;
        vHeight = aHeight;
        vSeed = aSeed;
        vCorner = aCorner;
        vEdges = aEdges;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uWorld;
      uniform vec3 uMoon;
      uniform vec3 uColor;
      uniform vec3 uPale;
      uniform vec3 uFill;
      uniform vec3 uMoonLight;
      uniform vec3 uFillLight;
      uniform float uTime;
      uniform float uShine;
      varying vec3 vWorld;
      varying vec3 vNormal;
      varying float vHeight;
      varying float vSeed;
      varying vec3 vCorner;
      varying vec3 vEdges;
      varying float vCluster;

      // The night a facet mirrors: above the horizon, a deep blue glow low down, black overhead, the
      // Milky Way's pale band; below it, the moonlit snow — the line between them sharp in the polish
      vec3 night(vec3 dir) {
        float band = dot(dir, normalize(vec3(0.62, -0.5, 0.6)));
        vec3 sky = vec3(0.0, 0.015, 0.11) * exp(-max(dir.y, 0.0) * 4.0) * 2.5
          + vec3(0.25, 0.3, 0.55) * exp(-band * band * 30.0) * 0.5;
        vec3 color = mix(sky, vec3(0.05, 0.055, 0.075), smoothstep(0.02, -0.06, dir.y));
        return color + vec3(6.0, 6.6, 8.0) * smoothstep(0.9985, 0.9993, dot(dir, uMoon));
      }

      void main() {
        vec3 normal = normalize(vNormal);
        vec3 view = normalize(cameraPosition - vWorld);
        float facing = dot(normal, view);
        // A facet's far side, seen past an edge: lit as its near side
        if (facing < 0.0) {
          normal = -normal;
          facing = -facing;
        }
        float facet = fract(sin(dot(floor(normal * 7.0) + vSeed * 13.0, vec3(12.9898, 78.233, 37.719))) * 43758.5453);

        // Its shade on the screen: the brand's blue, deeper or lighter facet by facet as the night's
        // light and what it mirrors meet it (pow() of a hair below zero is NaN, which the bloom spreads)
        vec3 mirrored = reflect(-view, normal);
        float graze = pow(clamp(1.0 - facing, 0.0, 1.0), 5.0);
        float lit = ${look.lit.base.toFixed(2)}
          + ${look.lit.fill.toFixed(2)} * max(dot(normal, uFill), 0.0)
          + ${look.lit.moon.toFixed(2)} * max(dot(normal, uMoon), 0.0)
          + ${look.facets.toFixed(2)} * (facet - 0.5)
          + dot(night(mirrored), vec3(0.2126, 0.7152, 0.0722)) * mix(${look.reflect.toFixed(2)}, 1.0, graze) * ${look.mirror.toFixed(1)};
        vec3 display = mix(uColor * clamp(lit, 0.0, 1.0), uPale, clamp(lit - 1.0, 0.0, 1.0));

        // Its edges, polished bevels catching the light: a line along each of the crystal's own edges
        // (the triangle's corner weights, those across from the rest pushed away), a pixel or so wide
        // — gone where a triangle is too small on the screen for one (a far crystal) — and its rim
        // where its facets turn away: the lighter blue
        vec3 toEdge = vCorner + (1.0 - vEdges) * 2.0;
        float nearest = min(min(toEdge.x, toEdge.y), toEdge.z);
        float pixel = fwidth(nearest);
        float bevel = (1.0 - smoothstep(0.0, pixel * 1.25, nearest)) * (1.0 - smoothstep(0.04, 0.12, pixel));
        float rim = pow(clamp(1.0 - facing, 0.0, 1.0), 3.0);
        display = mix(display, uPale, clamp(bevel * ${look.bevel.toFixed(2)} + rim * ${look.rim.toFixed(2)}, 0.0, 1.0));
        vec3 color = display;

        // Glass over it: the moon and the fill glinting on the facets that catch them
        color += uMoonLight * pow(max(dot(mirrored, uMoon), 0.0), ${look.sharp.toFixed(1)}) * ${look.glint[0].toFixed(1)};
        color += uFillLight * pow(max(dot(mirrored, uFill), 0.0), ${look.sharp.toFixed(1)}) * ${look.glint[1].toFixed(1)};

        // The shine: now and then a band of light sweeps up through the cluster, from below its foot
        // to past its point — each cluster at its own pace, out of step with the others
        float period = mix(${look.shine.every[0].toFixed(1)}, ${look.shine.every[1].toFixed(1)}, vCluster);
        float since = mod(uTime + vCluster * 37.0, period);
        float front = since / ${look.shine.sweep.toFixed(2)} * 1.6 - 0.3;
        float across = (vHeight + 0.15 * (facet - 0.5) - front) / ${look.shine.width.toFixed(2)};
        float shine = exp(-across * across) * step(since, ${look.shine.sweep.toFixed(2)}) * uShine;
        color += vec3(0.75, 0.88, 1.0) * shine * (0.5 + 0.5 * facet) * ${look.shine.strength.toFixed(1)};

        // As it's to be shown: past the finish (post.js), but for the bloom round its glints — and
        // only as much as it's there (uWorld: blended over what's behind by the material's constant)
        gl_FragColor = vec4(min(color, vec3(24.0)) * uWorld, 2.0 * uWorld);
      }
    `,
  });
  // Fading in and out (the user, 2026-12-15: they popped): the alpha is post.js's "shown" flag, so
  // it can't blend them — the draw's constant alpha does, set to uWorld before each draw
  Object.assign(material, {
    transparent: true,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusConstantAlphaFactor,
    blendSrcAlpha: OneFactor,
    blendDstAlpha: OneMinusConstantAlphaFactor,
  });
  material.onBeforeRender = () => {
    material.blendAlpha = uniforms.uWorld.value;
  };
  return material;
}

/**
 * Clear quartz (the design team, 2026-12-18: "more like clear glass quartz, as in the renders —
 * right now they read a bit like flat shapes"; the Figma's crystals, assets/home/01-hero and
 * 06-closing): glass you see the land through, tinted blue (`tint`, what it lets through — the more
 * of it the thicker the glass, at a graze and towards the foot, `thickness`), its polished edges
 * catching the light (`edge`) — the far ones too, seen through it, dimmer (`through`) — the night and
 * a soft studio light mirrored in its facets at a graze (Fresnel, quartz's `f0`; the studio light
 * `studio`: a pale panel up to the left), the moon and the fill glinting off them (`glint`, `sharp`),
 * and the brand's blue glowing inside it, strongest at its foot (`glow`: its light, `foot`: how fast
 * it falls off up the crystal) — blooming round it. Now and then a shine sweeps up through a cluster
 * (`shine`, as the solid ones'). Drawn in the scene's light, through the finish (AgX), as the land is
 */
const CLEAR = {
  tint: [0.32, 0.5, 1.0],
  thickness: [0.45, 0.9],
  edge: [0.75, 0.88, 1.0],
  edgeStrength: 1.15,
  through: 0.3,
  f0: 0.09,
  studio: { dir: [-0.35, 0.82, 0.45], color: [0.8, 0.88, 1.0], strength: 1.8, spread: 7 },
  glint: [26, 9],
  sharp: 240,
  glow: [0.05, 0.12, 1.0],
  glowStrength: 3.2,
  foot: 1.7,
  shine: { every: [5, 8], sweep: 0.9, width: 0.06, strength: 2.2 },
};

/**
 * Clear crystals (CLEAR): two passes over the same facets — the glass's tint over what's behind it
 * (a multiply), then its light added (reflections, edges front and back, glints, the glow inside).
 * Returns [tint, light]; neither writes depth, both are hidden by what stands in front of them
 */
function createClearMaterials(geometry, { color, look: own = {} }, uniforms) {
  const look = { ...CLEAR, ...own, studio: { ...CLEAR.studio, ...own.studio }, shine: { ...CLEAR.shine, ...own.shine } };
  flatNormals(geometry);
  const light = ({ color: rgb, intensity }) => new Vector3(...rgb).multiplyScalar(intensity);
  const brand = new Color().setRGB(...(color ?? look.glow), "srgb");
  Object.assign(uniforms, {
    uTint: { value: new Vector3(...look.tint) },
    uGlow: {
      // The brand's blue as light, lifted to the glow's strength
      value: new Vector3(brand.r, brand.g, brand.b)
        .multiplyScalar(look.glowStrength / Math.max(brand.r, brand.g, brand.b, 1e-3))
        .add(new Vector3(...look.glow).multiplyScalar(0.25)),
    },
    uEdge: { value: new Vector3(...look.edge).multiplyScalar(look.edgeStrength) },
    uStudioDir: { value: new Vector3(...look.studio.dir).normalize() },
    uStudio: { value: new Vector3(...look.studio.color).multiplyScalar(look.studio.strength) },
    uFill: {
      value: new Vector3(...LIGHTS.skyFill.from).sub(new Vector3(...LIGHTS.skyFill.to)).normalize(),
    },
    uMoonLight: { value: light(LIGHTS.moon) },
    uFillLight: { value: light(LIGHTS.skyFill) },
    uShine: { value: 1 },
  });
  const vertexShader = /* glsl */ `
    attribute float aHeight;
    attribute float aSeed;
    attribute vec3 aCorner;
    attribute vec3 aEdges;
    attribute float aCluster;
    varying vec3 vWorld;
    varying vec3 vNormal;
    varying float vHeight;
    varying float vSeed;
    varying vec3 vCorner;
    varying vec3 vEdges;
    varying float vCluster;
    void main() {
      vCluster = aCluster;
      vec4 world = modelMatrix * vec4(position, 1.0);
      vWorld = world.xyz;
      vNormal = mat3(modelMatrix) * normal;
      vHeight = aHeight;
      vSeed = aSeed;
      vCorner = aCorner;
      vEdges = aEdges;
      gl_Position = projectionMatrix * viewMatrix * world;
    }
  `;
  const varyings = /* glsl */ `
    uniform float uWorld;
    varying vec3 vWorld;
    varying vec3 vNormal;
    varying float vHeight;
    varying float vSeed;
    varying vec3 vCorner;
    varying vec3 vEdges;
    varying float vCluster;
  `;

  // The glass's tint over what's behind it: more of it the thicker the glass — at a graze, towards the foot
  const tint = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader: /* glsl */ `
      uniform vec3 uTint;
      ${varyings}
      void main() {
        vec3 normal = normalize(vNormal);
        float facing = abs(dot(normal, normalize(cameraPosition - vWorld)));
        float thick = mix(${look.thickness[0].toFixed(2)}, ${look.thickness[1].toFixed(2)}, pow(clamp(1.0 - facing, 0.0, 1.0), 1.5));
        thick *= 0.75 + 0.25 * exp(-vHeight * 2.0);
        vec3 through = mix(vec3(1.0), uTint, clamp(thick, 0.0, 1.0));
        gl_FragColor = vec4(mix(vec3(1.0), through, uWorld), 1.0);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: CustomBlending,
    blendSrc: ZeroFactor,
    blendDst: SrcColorFactor,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: OneFactor,
  });

  // Its light: the night and the studio mirrored at a graze, its edges, the glints, the glow inside
  const glow = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader: /* glsl */ `
      uniform vec3 uMoon;
      uniform vec3 uGlow;
      uniform vec3 uEdge;
      uniform vec3 uStudioDir;
      uniform vec3 uStudio;
      uniform vec3 uFill;
      uniform vec3 uMoonLight;
      uniform vec3 uFillLight;
      uniform float uTime;
      uniform float uShine;
      ${varyings}

      // The night a facet mirrors, in light: black overhead, a deep blue glow low round the horizon,
      // the dark land below it — and a soft pale panel up to the left, the light that makes glass read
      vec3 night(vec3 dir) {
        vec3 sky = vec3(0.0, 0.01, 0.07) * exp(-max(dir.y, 0.0) * 4.0);
        vec3 color = mix(sky, vec3(0.03, 0.032, 0.04), smoothstep(0.02, -0.06, dir.y));
        color += uStudio * exp((dot(dir, uStudioDir) - 1.0) * ${look.studio.spread.toFixed(1)});
        return color + vec3(20.0, 21.0, 24.0) * smoothstep(0.9985, 0.9993, dot(dir, uMoon));
      }

      void main() {
        vec3 normal = normalize(vNormal);
        vec3 view = normalize(cameraPosition - vWorld);
        // The far side seen through the glass: dimmer, its normal turned to face the eye
        float near = gl_FrontFacing ? 1.0 : ${look.through.toFixed(2)};
        if (dot(normal, view) < 0.0) normal = -normal;
        float facing = clamp(dot(normal, view), 0.0, 1.0);
        float facet = fract(sin(dot(floor(normal * 7.0) + vSeed * 13.0, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        vec3 mirrored = reflect(-view, normal);
        // pow() of a hair below zero is NaN, which the bloom spreads: every base clamped
        float fresnel = ${look.f0.toFixed(3)} + (1.0 - ${look.f0.toFixed(3)}) * pow(clamp(1.0 - facing, 0.0, 1.0), 5.0);
        vec3 color = night(mirrored) * fresnel * (0.75 + 0.5 * facet) * near;

        // Its polished edges: a line along each of the crystal's own edges, a pixel or so wide — gone
        // where a triangle is too small on the screen for one (a far crystal)
        vec3 toEdge = vCorner + (1.0 - vEdges) * 2.0;
        float nearest = min(min(toEdge.x, toEdge.y), toEdge.z);
        float pixel = fwidth(nearest);
        float bevel = (1.0 - smoothstep(0.0, pixel * 1.4, nearest)) * (1.0 - smoothstep(0.04, 0.12, pixel));
        color += uEdge * bevel * near;

        // The moon and the fill glinting off the facets that catch them
        color += uMoonLight * pow(clamp(dot(mirrored, uMoon), 0.0, 1.0), ${look.sharp.toFixed(1)}) * ${look.glint[0].toFixed(1)} * near;
        color += uFillLight * pow(clamp(dot(mirrored, uFill), 0.0, 1.0), ${look.sharp.toFixed(1)}) * ${look.glint[1].toFixed(1)} * near;

        // The brand's blue glowing inside, strongest at the foot
        color += uGlow * exp(-clamp(vHeight, 0.0, 1.0) * ${look.foot.toFixed(2)}) * (0.3 + 0.3 * facet) * (gl_FrontFacing ? 0.6 : 1.0);
        // …and the body of the glass, faintly lit by it all the way up
        color += uGlow * 0.05 * (0.6 + 0.8 * facet) * near;

        // The shine: now and then a band of light sweeps up through the cluster
        float period = mix(${look.shine.every[0].toFixed(1)}, ${look.shine.every[1].toFixed(1)}, vCluster);
        float since = mod(uTime + vCluster * 37.0, period);
        float front = since / ${look.shine.sweep.toFixed(2)} * 1.6 - 0.3;
        float across = (vHeight + 0.15 * (facet - 0.5) - front) / ${look.shine.width.toFixed(2)};
        float shine = exp(-across * across) * step(since, ${look.shine.sweep.toFixed(2)}) * uShine;
        color += vec3(0.6, 0.78, 1.0) * shine * (0.5 + 0.5 * facet) * ${look.shine.strength.toFixed(1)} * near;

        gl_FragColor = vec4(min(color, vec3(24.0)) * uWorld, 0.0);
      }
    `,
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneFactor,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: OneFactor,
  });
  return [tint, glow];
}

/**
 * The crystals and their lights. `ground(x, y)` (y is −z) puts each cluster on the land; `glass`
 * ({ color, envMap }) polishes them; `solid` ({ color, look }) makes them cut stone (`look` changing
 * any of SOLID's numbers); `clear` ({ color, look }) makes them clear quartz (CLEAR — the Home hero's
 * and the night world's since 2026-12-18); `spread` scatters each cluster's crystals that many times
 * wider
 */
export function createCrystals({
  ground,
  clusters = CLUSTERS,
  moon = MOON,
  light = {},
  seed = 9,
  glass = null,
  solid = null,
  clear = null,
  spread = 1,
}) {
  const random = seededRandom(seed);
  const geometry = crystalGeometry(random, clusters, ground, spread);
  const uniforms = {
    uWorld: { value: 1 },
    uMoon: { value: moon.clone().normalize() },
    uTime: { value: 0 },
  };
  let mesh;
  if (clear) {
    // The light drawn after the tint (its child, so it moves and hides with it)
    const [tint, glow] = createClearMaterials(geometry, clear, uniforms);
    mesh = new Mesh(geometry, glow);
    const under = new Mesh(geometry, tint);
    under.renderOrder = -0.5;
    mesh.add(under);
    mesh.renderOrder = 0.5;
  } else {
    const material = solid
      ? createSolidMaterial(geometry, solid, uniforms)
      : glass
        ? createGlassMaterial(geometry, glass, uniforms)
        : createQuartzMaterial(uniforms);
    mesh = new Mesh(geometry, material);
  }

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
      mesh.traverse((child) => child.material?.dispose());
    },
  };
}

/** The quartz: deep blue glass, each facet flat, lit from inside near the ground, the moon glinting */
function createQuartzMaterial(uniforms) {
  return new ShaderMaterial({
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
        float twinkle = 0.6 + 0.4 * sin(uTime * 1.3 + vSeed * 40.0);
        vec3 color = deep
          + glow * (0.08 + 1.1 * inner) * (0.35 + 0.65 * facet)
          + vec3(0.2, 0.4, 1.0) * fresnel * 0.55
          + vec3(0.8, 0.9, 1.0) * glint * 3.0 * twinkle;
        gl_FragColor = vec4(min(color, vec3(24.0)), uWorld);
      }
    `,
  });
}
