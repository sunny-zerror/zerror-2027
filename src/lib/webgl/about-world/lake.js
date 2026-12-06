import {
  Color,
  IcosahedronGeometry,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PointLight,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  Vector3,
  Vector4,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { LAKE } from "@/lib/webgl/about-world/land";
import { createNoise3D, seededRandom } from "@/lib/webgl/noise";
import { createCrystals } from "@/lib/webgl/planet/crystals";

/*
 * The lake (the designer's assets/about/planet/lake2.py, as room_lake.py lays it out beyond the
 * room): a small natural pond, dark and still, with the four values standing in it — a light bulb,
 * a bolt, a smile and a heart, each built of rounded glowing bricks, one behind the other. The one
 * in focus glows and lights the water, ripples spreading from its foot; the others wait, dim.
 * Stones lie along the waterline, two small clusters of crystal on the far bank.
 *
 * In the room's frame (land.js): x right, y ahead, heights from the room's floor.
 */

const at = (x, y, h = 0) => new Vector3(x, h, -y);

/** The values' icons, in focus order: where each stands (from the lake's centre) and its bricks, 11 × 11 */
export const ICONS = [
  {
    key: "bulb",
    x: 0.3,
    y: -3.8,
    rows: [
      "...#####...",
      "..#.....#..",
      ".#.......#.",
      ".#.......#.",
      ".#.......#.",
      "..#.....#..",
      "...#...#...",
      "...#####...",
      "...#####...",
      "....###....",
      "...........",
    ],
  },
  {
    key: "bolt",
    x: -2.3,
    y: -0.2,
    rows: [
      ".......###.",
      "......###..",
      ".....###...",
      "....###....",
      "...#######.",
      "..#######..",
      ".....###...",
      "....###....",
      "...###.....",
      "..###......",
      ".##........",
    ],
  },
  {
    key: "smile",
    x: 2.2,
    y: 1.4,
    rows: [
      "...#####...",
      ".##.....##.",
      ".#.......#.",
      "#..#...#..#",
      "#..#...#..#",
      "#.........#",
      "#.#.....#.#",
      "#..#...#..#",
      ".#..###..#.",
      ".##.....##.",
      "...#####...",
    ],
  },
  {
    key: "heart",
    x: -1.1,
    y: 5.4,
    rows: [
      "...........",
      ".###...###.",
      "#####.#####",
      "###########",
      "###########",
      ".#########.",
      "..#######..",
      "...#####...",
      "....###....",
      ".....#.....",
      "...........",
    ],
  },
];

/** The stop 4 spot (LK_CX 0.4, LK_CYO −12.5), from the lake's centre: the icons turn to face it */
export const VIEWPOINT = [0.4, -12.5];

/** The bricks (LK_CUBE): size, how far above the water the lowest sits (LK_LIFT), how rounded (LK_BEVEL) */
const BRICK = { size: 0.088, lift: 0.02, radius: 0.022 };

/**
 * Glow in focus and waiting (LK_IEMIT 2.6, LK_IDIM 0.22), and each icon's light, low in front of
 * it (LK_IL 60 W, LK_ILD 3 W — three's units here)
 */
const GLOW = { focus: 2.6, rest: 0.22, light: { focus: 4.8, rest: 0.24, distance: 9, height: 0.55, forward: 0.3 } };

/**
 * The water: its colour (dark and still), the ripple rings round each icon (wave number, reach in
 * focus and waiting, how fast they spread, how much they tilt the surface), a faint breeze, how far
 * the ripples bend the reflection, and the night's glow it shows where no mirror is drawn
 */
const WATER = {
  color: [0.004, 0.005, 0.009],
  rings: { k: 26, reach: [0.45, 1.1], speed: 1.4, tilt: 0.0022 },
  breeze: 0.012,
  bend: 0.35,
  glow: [0.012, 0.016, 0.04],
  edge: 1.6,
};

/** Stones along the waterline and in the shallows (LK_STONES), and the crystals on the far bank */
const STONES = 70;
const CLUSTERS = [
  { angle: 1.95, out: 1.2, size: 0.7, count: 5 },
  { angle: 0.75, out: 1.6, size: 0.55, count: 4 },
];

/** A lump of rock: an icosphere pushed in and out by noise (the script's displaced, smoothed ico spheres) */
function stoneGeometry() {
  const geometry = new IcosahedronGeometry(1, 3);
  const noise = createNoise3D(71);
  const position = geometry.attributes.position;
  const v = new Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    const n = noise(v.x * 1.3, v.y * 1.3, v.z * 1.3) * 0.22 + noise(v.x * 3.1, v.y * 3.1, v.z * 3.1) * 0.08;
    v.multiplyScalar(1 + n);
    position.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function waterMaterial(mirror) {
  return new ShaderMaterial({
    uniforms: {
      tMirror: { value: mirror.target.texture },
      uMirrorMatrix: { value: mirror.matrix },
      uMirror: { value: 0 },
      uTime: { value: 0 },
      uIcons: { value: ICONS.map(() => new Vector4()) },
      uColor: { value: new Color(...WATER.color) },
      uGlow: { value: new Color(...WATER.glow) },
    },
    vertexShader: /* glsl */ `
      uniform mat4 uMirrorMatrix;
      varying vec3 vWorld;
      varying vec4 vMirrorUv;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vMirrorUv = uMirrorMatrix * world;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tMirror;
      uniform float uMirror;
      uniform float uTime;
      uniform vec4 uIcons[${ICONS.length}];   // x, z on the water; focus 0–1
      uniform vec3 uColor;
      uniform vec3 uGlow;
      varying vec3 vWorld;
      varying vec4 vMirrorUv;

      void main() {
        // Rings spreading from each icon's foot, wider and stronger round the one in focus
        vec2 p = vWorld.xz;
        vec2 slope = vec2(0.0);
        for (int i = 0; i < ${ICONS.length}; i++) {
          vec2 d = p - uIcons[i].xy;
          float r = length(d) + 1e-4;
          float focus = uIcons[i].z;
          float reach = mix(${WATER.rings.reach[0].toFixed(2)}, ${WATER.rings.reach[1].toFixed(2)}, focus);
          float phase = ${WATER.rings.k.toFixed(1)} * r - uTime * ${WATER.rings.speed.toFixed(2)} * ${WATER.rings.k.toFixed(1)} * 0.1;
          float rise = (${WATER.rings.k.toFixed(1)} * cos(phase) - sin(phase) / reach) * exp(-r / reach) * mix(0.45, 1.0, focus);
          slope += rise * d / r;
        }
        slope *= ${WATER.rings.tilt.toFixed(4)};
        // A faint breeze across it
        slope += ${WATER.breeze.toFixed(3)} * vec2(
          sin(p.x * 2.7 + p.y * 0.8 + uTime * 0.6) * 0.6 + sin(p.x * 5.3 - uTime * 0.9) * 0.4,
          sin(p.y * 9.1 + p.x * 1.7 - uTime * 0.7) * 0.7 + sin(p.y * 17.0 + uTime * 1.1) * 0.3);
        vec3 normal = normalize(vec3(-slope.x, 1.0, -slope.y));

        vec3 view = normalize(cameraPosition - vWorld);
        float fresnel = 0.02 + 0.98 * pow(1.0 - clamp(dot(normal, view), 0.0, 1.0), 5.0);

        // What the still water mirrors, bent by the ripples and smeared a little toward the shore
        vec2 uv = vMirrorUv.xy / vMirrorUv.w + normal.xz * ${WATER.bend.toFixed(2)};
        vec3 seen = vec3(0.0);
        for (int i = 0; i < 4; i++) seen += texture2D(tMirror, uv + vec2(0.0, float(i) * 0.0025)).rgb;
        seen *= 0.25;
        vec3 color = uColor + mix(uGlow, seen, uMirror) * fresnel;
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
}

/**
 * The lake: water, icons, their lights, stones and crystals. `mirror` is the water's (mirror.js).
 * `setFocus(weights)` takes how much each icon is in focus (0–1, ICONS order).
 */
export function createLake({ land, mirror, moon }) {
  const disposables = [];
  const keep = (item) => {
    disposables.push(item);
    return item;
  };
  const [cx, cy] = LAKE.center;
  const { water, rim, height } = land;
  const viewpoint = [cx + VIEWPOINT[0], cy + VIEWPOINT[1]];
  const meshes = [];

  // The water, reaching a little under the banks all round
  const outline = new Shape();
  for (let i = 0; i < 160; i++) {
    const t = (i / 160) * Math.PI * 2;
    const r = rim(t) + WATER.edge;
    const x = cx + Math.cos(t) * r;
    const y = cy + Math.sin(t) * r;
    if (i === 0) outline.moveTo(x, y);
    else outline.lineTo(x, y);
  }
  const waterGeometry = keep(new ShapeGeometry(outline));
  waterGeometry.rotateX(-Math.PI / 2);
  const waterSurface = new Mesh(waterGeometry, keep(waterMaterial(mirror)));
  waterSurface.position.y = water;
  waterSurface.receiveShadow = false;
  meshes.push(waterSurface);

  // The icons, standing in the water, turned to the viewpoint
  const brick = keep(new RoundedBoxGeometry(BRICK.size * 0.92, BRICK.size * 0.92, BRICK.size * 0.92, 2, BRICK.radius));
  const dummy = new Object3D();
  const random = seededRandom(505);
  const tone = new Color();
  const icons = ICONS.map((icon) => {
    const foot = [cx + icon.x, cy + icon.y];
    const toward = [viewpoint[0] - foot[0], viewpoint[1] - foot[1]];
    const length = Math.hypot(...toward);
    const yaw = Math.atan2(toward[1], toward[0]) - Math.PI / 2;
    const side = [Math.cos(yaw), Math.sin(yaw)];
    const rows = icon.rows.filter((row) => row.includes("#"));
    const cells = rows.flatMap((row, r) => [...row].map((cell, c) => (cell === "#" ? [r, c] : null)).filter(Boolean));

    const material = keep(
      new MeshStandardMaterial({
        color: new Color(0.78, 0.81, 0.9),
        roughness: 0.45,
        emissive: new Color(0.92, 0.94, 1.0),
        emissiveIntensity: GLOW.rest,
      }),
    );
    // Each brick a slightly different stone, in its glow as in its colour (the script's per-brick tone)
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\n#ifdef USE_INSTANCING_COLOR\ntotalEmissiveRadiance *= vColor;\n#endif",
      );
    };
    const mesh = new InstancedMesh(brick, material, cells.length);
    cells.forEach(([r, c], i) => {
      const lift = water + BRICK.lift + (rows.length - 1 - r) * BRICK.size + BRICK.size / 2;
      const along = (c - 5) * BRICK.size;
      dummy.position.copy(at(foot[0] + side[0] * along, foot[1] + side[1] * along, lift));
      dummy.rotation.set(0, yaw, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, tone.setScalar(0.86 + random() * 0.24));
    });
    meshes.push(mesh);

    const light = new PointLight(0xffffff, 0, GLOW.light.distance, 2);
    light.color.setRGB(0.75, 0.83, 1.0);
    const out = GLOW.light.forward / length;
    light.position.copy(at(foot[0] + toward[0] * out, foot[1] + toward[1] * out, water + GLOW.light.height));
    meshes.push(light);

    return { ...icon, foot, mesh, material, light, top: water + BRICK.lift + rows.length * BRICK.size };
  });

  // Stones along the waterline, a few in the shallows, half sunk
  const gauss = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  const placed = [];
  for (let i = 0; i < STONES; i++) {
    const t = random() * Math.PI * 2;
    const out = 0.6 + 1.3 * gauss();
    const x = cx + Math.cos(t) * (rim(t) + out);
    const y = cy + Math.sin(t) * (rim(t) + out);
    const size = (0.05 + random() * 0.17) * (random() < 0.12 ? 1.8 : 1);
    const stretch = 0.6 + random() * 0.7;
    const squash = 0.35 + random() * 0.35;
    const turn = random() * 3;
    if (Math.hypot(x - viewpoint[0], y - viewpoint[1]) < 2.5) continue;
    placed.push({ x, y, size, stretch, squash, turn });
  }
  const stones = new InstancedMesh(
    keep(stoneGeometry()),
    keep(new MeshStandardMaterial({ color: new Color(0.02, 0.02, 0.024), roughness: 0.75 })),
    placed.length,
  );
  placed.forEach(({ x, y, size, stretch, squash, turn }, i) => {
    dummy.position.copy(at(x, y, Math.max(height(x, y), water - 0.05) - size * 0.35));
    dummy.rotation.set(0, turn, 0);
    dummy.scale.set(size, size * squash, size * stretch);
    dummy.updateMatrix();
    stones.setMatrixAt(i, dummy.matrix);
  });
  dummy.scale.setScalar(1);
  stones.receiveShadow = true;
  meshes.push(stones);

  // Two small clusters of crystal on the far bank, quiet
  const crystals = createCrystals({
    ground: (x, y) => height(x, y) - 0.03,
    clusters: CLUSTERS.map(({ angle, out, size, count }) => ({
      x: cx + Math.cos(angle) * (rim(angle) + out),
      z: -(cy + Math.sin(angle) * (rim(angle) + out)),
      size,
      count,
    })),
    moon,
    light: { intensity: (1.6 * 16) / 6, lift: 0.22 },
    seed: 505,
  });
  meshes.push(crystals.mesh, ...crystals.lights);
  crystals.lights.forEach((light) => (light.intensity = light.userData.strength));

  const focusUniform = waterSurface.material.uniforms.uIcons.value;

  return {
    meshes,
    water: waterSurface,
    icons,
    crystals,
    uniforms: waterSurface.material.uniforms,
    /** How much each icon is in focus, 0–1 in ICONS order */
    setFocus(weights) {
      icons.forEach((icon, i) => {
        const w = MathUtils.clamp(weights[i] ?? 0, 0, 1);
        icon.material.emissiveIntensity = MathUtils.lerp(GLOW.rest, GLOW.focus, w);
        icon.light.intensity = MathUtils.lerp(GLOW.light.rest, GLOW.light.focus, w);
        const foot = at(...icon.foot);
        focusUniform[i].set(foot.x, foot.z, w, 0);
      });
    },
    update(time) {
      waterSurface.material.uniforms.uTime.value = time;
      crystals.uniforms.uTime.value = time;
    },
    dispose() {
      disposables.forEach((item) => item.dispose());
      crystals.dispose();
    },
  };
}
