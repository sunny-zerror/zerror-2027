import {
  BoxGeometry,
  Euler,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DataTexture,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  LatheGeometry,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  PointLight,
  RectAreaLight,
  RepeatWrapping,
  RGBAFormat,
  Shape,
  ShaderMaterial,
  SpotLight,
  SRGBColorSpace,
  TextureLoader,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { createNoise3D, seededRandom } from "@/lib/webgl/noise";

/*
 * The studio room (the designer's assets/about/planet/room_v5.py, matched to their Figma frame 1):
 * a dark glossy floor; a tall plaster back wall with an arched door out to the planet; a slatted
 * screen of slim fins along the left, open to the land, the moonlight streaking through it; a low
 * plaster stage in the corner with the marble table, the navy lounge chair turned to it and an ivory
 * pouf; on the table a laptop facing the chair and a crystal lamp lit from inside; and the zerror
 * sign — extruded letters standing off the wall, glowing, with a soft halo behind them.
 *
 * The table and the chair are Poly Haven's coffee_table_round_01 and mid_century_lounge_chair (CC0,
 * the handoff's models), packed as .glb with the script's recolours baked in (public/models/about/).
 * Units are metres in the room's frame (land.js): (x, y ahead, h) is three's (x, h, −y).
 */

const at = (x, y, h = 0) => new Vector3(x, h, -y);

/** The back wall's face (BWY), its span and height, and the door: jambs to the springing, a half-round head */
const WALL = { y: 9.8, x: [-4, 12], height: 9, thickness: 0.4 };
const DOOR = { x: 3.7, width: 1.9, height: 2.7 };

/**
 * The fins along the left (V5): where, from and every how far, each one's size (thick, tall, deep),
 * the beam on top. 16 cm deep rather than the script's 22, so that seen from inside the room the
 * moonlit land shows between them, as in the designer's frame 1
 */
const FINS = { x: -3.15, from: -1, step: 0.34, size: [0.07, 5.2, 0.16], head: { h: 5.25, size: 0.12 } };

/** The stage in the corner, the same plaster as the walls */
const STAGE = { x: [-3.1, 2.1], y: [6.3, 9.8], height: 0.3 };

/** The set on the stage (V4 table, chair, pouf), yaw in degrees */
const SET = {
  table: { x: -0.45, y: 8, scale: 0.72 },
  chair: { x: 0.7, y: 8.1, yaw: -60 },
  pouf: { x: -1.45, y: 7.95, radius: 0.23, height: 0.4, base: 0.04 },
};

/** The sign: the logo this wide, its middle this high and this far left, standing off the wall, this deep; its halo's light */
const SIGN = { width: 2.6, h: 2.55, x: -0.5, off: 0.05, depth: 0.035, halo: 0.065 };

/** Plaster and fin tones (V4_WALL_V and V5Fin), linear */
const TONES = { plaster: 0.12, fin: [0.2, 0.2, 0.206], floor: [0.018, 0.018, 0.022] };

/**
 * The lights (room_v5.py, with the render scripts' V5_MOON 4.5 and V4_FRONT 700): the moon streaming
 * in from the left through the fins, a large soft light from the open front, moonlight in through
 * the arched door, the halo behind the sign, the lamp. Blender's watts in three's units: a sun's
 * strength is its illuminance, an area light's power over π × its area its radiance, a point's
 * over 4π its intensity (the door's area light is a spot here, so the wall can shade it). The open
 * front's is under half of its 700 W's: at full strength it flattened the room against the frames.
 */
const ROOM_LIGHTS = {
  moon: { color: [0.72, 0.8, 1.0], intensity: 4.5, toward: [1, 0.25, -0.95] },
  front: { color: [0.86, 0.89, 1.0], intensity: 6.5, size: [5, 2.5], from: [-1.2, 2.2, 4.2], to: [-0.4, 8.6, 0.4] },
  door: { color: [0.62, 0.72, 1.0], intensity: 44, from: [3.9, 11.4, 2.3], to: [2.6, 7.3, 0], angle: 0.75 },
  halo: { color: [0.78, 0.84, 1.0], intensity: 4.5 },
  lamp: { color: [0.72, 0.8, 1.0], intensity: 0.8, distance: 2.4 },
};

/** A tiling grain for a bump map: fine noise, `scale` cells across the tile */
function grainTexture(seed, scale, size = 128) {
  const noise = createNoise3D(seed);
  const grain = (x, y) => noise(x, y, 0.5) * 0.65 + noise(x * 2.3, y * 2.3, 7) * 0.35;
  const data = new Uint8Array(size * size * 4);
  const k = scale / size;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Blended with its neighbours a tile over, so the tile wraps without a seam
      const u = x / size;
      const v = y / size;
      const n =
        grain(x * k, y * k) * (1 - u) * (1 - v) +
        grain((x - size) * k, y * k) * u * (1 - v) +
        grain(x * k, (y - size) * k) * (1 - u) * v +
        grain((x - size) * k, (y - size) * k) * u * v;
      const value = Math.round(Math.min(1, Math.max(0, 0.5 + 0.7 * n)) * 255);
      data.set([value, value, value, 255], (y * size + x) * 4);
    }
  }
  const texture = new DataTexture(data, size, size, RGBAFormat);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/** A soft round shadow for under the furniture (the front light's contact shadows) */
function blobTexture(size = 64) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x / (size - 1) - 0.5, y / (size - 1) - 0.5) * 2;
      const a = Math.max(0, 1 - d) ** 1.6;
      data.set([0, 0, 0, Math.round(a * 255)], (y * size + x) * 4);
    }
  }
  const texture = new DataTexture(data, size, size, RGBAFormat);
  texture.needsUpdate = true;
  return texture;
}

/** The back wall's outline, the door notched up out of its foot, the head a half circle */
function wallShape() {
  const [left, right] = WALL.x;
  const half = DOOR.width / 2;
  const shape = new Shape();
  shape.moveTo(left, 0);
  shape.lineTo(DOOR.x - half, 0);
  shape.lineTo(DOOR.x - half, DOOR.height);
  shape.absarc(DOOR.x, DOOR.height, half, Math.PI, 0, true);
  shape.lineTo(DOOR.x + half, 0);
  shape.lineTo(right, 0);
  shape.lineTo(right, WALL.height);
  shape.lineTo(left, WALL.height);
  shape.closePath();
  return shape;
}

/** A pouf's profile for a lathe: a cylinder with softly rounded top and bottom edges */
function poufProfile(radius, height, round = 0.05, steps = 8) {
  const points = [new Vector2(0, 0)];
  for (let i = 0; i <= steps; i++) {
    const a = -Math.PI / 2 + (i / steps) * (Math.PI / 2);
    points.push(new Vector2(radius - round + Math.cos(a) * round, round + Math.sin(a) * round));
  }
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * (Math.PI / 2);
    points.push(new Vector2(radius - round + Math.cos(a) * round, height - round + Math.sin(a) * round));
  }
  points.push(new Vector2(0, height));
  return points;
}

/** The lamp's crystals (room_v5.py, crystal()): six-sided, pointed, one tall in the middle and four around it */
function lampGeometry(random) {
  const positions = [];
  const heights = [];
  const tilt = new Matrix4();
  const point = new Vector3();
  const crystal = (base, height, radius, lean) => {
    tilt.makeRotationFromEuler(lean);
    const turn = random();
    const ring = [];
    const top = [];
    for (let k = 0; k < 6; k++) {
      const a = ((k + turn) * Math.PI) / 3;
      ring.push(
        point
          .set(Math.cos(a) * radius, 0, Math.sin(a) * radius)
          .applyMatrix4(tilt)
          .add(base)
          .toArray(),
      );
      top.push(
        point
          .set(Math.cos(a) * radius * 0.98, height - radius * 1.6, Math.sin(a) * radius * 0.98)
          .applyMatrix4(tilt)
          .add(base)
          .toArray(),
      );
    }
    const tip = point.set(0, height, 0).applyMatrix4(tilt).add(base).toArray();
    const hTop = (height - radius * 1.6) / height;
    const push = (p, h) => {
      positions.push(...p);
      heights.push(h);
    };
    for (let k = 0; k < 6; k++) {
      const n = (k + 1) % 6;
      push(ring[k], 0);
      push(top[k], hTop);
      push(ring[n], 0);
      push(ring[n], 0);
      push(top[k], hTop);
      push(top[n], hTop);
      push(top[k], hTop);
      push(tip, 1);
      push(top[n], hTop);
    }
  };
  crystal(new Vector3(), 0.24, 0.028, new Euler());
  for (let j = 0; j < 4; j++) {
    // Around the tall one, leaning out (the script's lean about its x and y, here x and −z)
    const a = (j * Math.PI) / 2 + 0.4;
    const lean = new Euler(Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35);
    crystal(
      new Vector3(Math.cos(a) * 0.022, 0, -Math.sin(a) * 0.022),
      0.1 + random() * 0.07,
      0.014 + random() * 0.006,
      lean,
    );
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("aHeight", new BufferAttribute(new Float32Array(heights), 1));
  return geometry;
}

/** Clear quartz lit from inside, brightest low down (the lamp): cut-glass facets, a cool rim */
function lampMaterial() {
  return new ShaderMaterial({
    uniforms: { uGlow: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute float aHeight;
      varying vec3 vWorld;
      varying float vHeight;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vHeight = aHeight;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uGlow;
      varying vec3 vWorld;
      varying float vHeight;
      void main() {
        vec3 across = cross(dFdx(vWorld), dFdy(vWorld));
        float area = length(across);
        vec3 normal = area > 1e-10 ? across / area : vec3(0.0, 1.0, 0.0);
        vec3 view = normalize(cameraPosition - vWorld);
        float facing = abs(dot(normal, view));
        float facet = fract(sin(dot(floor(normal * 6.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        // pow() of a hair below zero is NaN (the tips interpolate a touch past 1), which the bloom would spread
        float inner = pow(max(1.0 - vHeight, 0.0), 1.6);
        vec3 color = vec3(0.03, 0.04, 0.07) * (0.6 + facet)
          + vec3(0.72, 0.8, 1.0) * (0.25 + 2.6 * inner) * uGlow * (0.55 + 0.45 * facet)
          + vec3(0.6, 0.7, 1.0) * pow(max(1.0 - facing, 0.0), 3.0) * 0.6;
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
}

/**
 * Builds the room. The walls, the fins, the stage and the pouf are there at once; the two models,
 * what stands on the table and the sign's letters load after — `ready` resolves when they're in
 * (and rejects if they can't load: the rest of the room still stands).
 */
export function createRoom({ logo, small = false }) {
  const group = new Group();
  const disposables = [];
  const keep = (...items) => {
    disposables.push(...items);
    return items[0];
  };
  const random = seededRandom(41);

  // Materials
  const plasterGrain = keep(grainTexture(3, 18));
  plasterGrain.repeat.set(4, 4);
  const plaster = keep(
    new MeshStandardMaterial({
      color: new Color().setScalar(TONES.plaster),
      roughness: 0.88,
      bumpMap: plasterGrain,
      bumpScale: 0.35,
    }),
  );
  const finMaterial = keep(new MeshStandardMaterial({ color: new Color(...TONES.fin), roughness: 0.6 }));
  const floorMaterial = keep(
    new MeshStandardMaterial({ color: new Color(...TONES.floor), roughness: 0.18, metalness: 0 }),
  );

  const add = (geometry, material, position, { cast = true, receive = true } = {}) => {
    keep(geometry);
    const mesh = new Mesh(geometry, material);
    mesh.position.copy(position);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    group.add(mesh);
    return mesh;
  };

  // The floor, to the back wall (past the door is the planet's own ground)
  const floor = add(new BoxGeometry(24, 0.1, 19.8), floorMaterial, at(4, -0.1, -0.05), { cast: false });

  // The back wall, the door notched out of it
  const wallGeometry = new ExtrudeGeometry(wallShape(), {
    depth: WALL.thickness,
    bevelEnabled: false,
    curveSegments: 48,
  });
  add(wallGeometry, plaster, at(0, WALL.y + WALL.thickness, 0));

  // The fins and the beam along their tops
  const [finThick, finTall, finDeep] = FINS.size;
  const finCount = Math.ceil((WALL.y - 0.05 - FINS.from) / FINS.step);
  const fins = new InstancedMesh(keep(new BoxGeometry(finThick, finTall, finDeep)), finMaterial, finCount);
  const dummy = new Object3D();
  for (let i = 0; i < finCount; i++) {
    dummy.position.copy(at(FINS.x, FINS.from + i * FINS.step, finTall / 2));
    dummy.updateMatrix();
    fins.setMatrixAt(i, dummy.matrix);
  }
  fins.castShadow = true;
  fins.receiveShadow = true;
  group.add(fins);
  const headLength = WALL.y - FINS.from;
  add(
    new BoxGeometry(FINS.head.size, FINS.head.size, headLength),
    finMaterial,
    at(FINS.x, FINS.from + headLength / 2, FINS.head.h),
  );

  // The stage
  const [sx0, sx1] = STAGE.x;
  const [sy0, sy1] = STAGE.y;
  add(
    new RoundedBoxGeometry(sx1 - sx0, STAGE.height, sy1 - sy0, 2, 0.006),
    plaster,
    at((sx0 + sx1) / 2, (sy0 + sy1) / 2, STAGE.height / 2),
  );
  const top = STAGE.height;

  // The pouf: ivory bouclé with piping, on a thin walnut base
  const { pouf } = SET;
  const boucleGrain = keep(grainTexture(8, 40, 96));
  boucleGrain.repeat.set(6, 3);
  const boucle = keep(
    new MeshStandardMaterial({
      color: new Color(0.3, 0.288, 0.27),
      roughness: 0.95,
      bumpMap: boucleGrain,
      bumpScale: 1.2,
    }),
  );
  const walnut = keep(new MeshStandardMaterial({ color: new Color(0.08, 0.045, 0.025), roughness: 0.45 }));
  add(
    new CylinderGeometry(pouf.radius + 0.008, pouf.radius + 0.008, pouf.base, 48),
    walnut,
    at(pouf.x, pouf.y, top + pouf.base / 2),
  );
  add(new LatheGeometry(poufProfile(pouf.radius, pouf.height), 64), boucle, at(pouf.x, pouf.y, top + pouf.base));
  const piping = add(
    new TorusGeometry(pouf.radius - 0.012, 0.008, 8, 64),
    boucle,
    at(pouf.x, pouf.y, top + pouf.base + pouf.height - 0.01),
  );
  piping.rotation.x = Math.PI / 2;

  // Soft contact shadows under the set
  const blob = keep(blobTexture());
  const blobMaterial = keep(
    new MeshBasicMaterial({ color: 0x000000, alphaMap: blob, transparent: true, opacity: 0.55, depthWrite: false }),
  );
  for (const [x, y, size] of [
    [pouf.x, pouf.y, 0.75],
    [SET.table.x, SET.table.y, 1.25],
    [SET.chair.x, SET.chair.y, 1.3],
  ]) {
    const shadow = add(new PlaneGeometry(size, size), blobMaterial, at(x, y, top + 0.002), {
      cast: false,
      receive: false,
    });
    shadow.rotation.x = -Math.PI / 2;
  }

  // Lights
  const moon = new DirectionalLight();
  moon.color.setRGB(...ROOM_LIGHTS.moon.color);
  moon.intensity = ROOM_LIGHTS.moon.intensity;
  const [tx, ty, th] = ROOM_LIGHTS.moon.toward;
  const travel = at(tx, ty, th).normalize();
  moon.target.position.copy(at(-0.5, 5, 0));
  moon.position.copy(moon.target.position).addScaledVector(travel, -14);
  moon.castShadow = true;
  moon.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(moon.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 2, far: 30 });
  moon.shadow.bias = -0.0003;
  moon.shadow.normalBias = 0.02;
  moon.shadow.radius = 2;

  const front = new RectAreaLight(0xffffff, ROOM_LIGHTS.front.intensity, ...ROOM_LIGHTS.front.size);
  front.color.setRGB(...ROOM_LIGHTS.front.color);
  front.position.copy(at(...ROOM_LIGHTS.front.from));
  front.lookAt(at(...ROOM_LIGHTS.front.to));

  const door = new SpotLight(0xffffff, ROOM_LIGHTS.door.intensity, 0, ROOM_LIGHTS.door.angle, 0.6, 2);
  door.color.setRGB(...ROOM_LIGHTS.door.color);
  door.position.copy(at(...ROOM_LIGHTS.door.from));
  door.target.position.copy(at(...ROOM_LIGHTS.door.to));
  door.castShadow = true;
  door.shadow.mapSize.setScalar(1024);
  door.shadow.bias = -0.0004;
  door.shadow.camera.near = 0.5;
  door.shadow.camera.far = 14;

  const signWidth = SIGN.width;
  const halo = new RectAreaLight(0xffffff, ROOM_LIGHTS.halo.intensity, signWidth * 0.95, signWidth * 0.2);
  halo.color.setRGB(...ROOM_LIGHTS.halo.color);
  halo.position.copy(at(SIGN.x, WALL.y - SIGN.halo, SIGN.h));
  halo.lookAt(at(SIGN.x, WALL.y + 1, SIGN.h));

  for (const light of [moon, front, door, halo]) group.add(light);
  group.add(moon.target, door.target);

  // The set's models, the laptop and lamp on the table, and the sign: loaded, then placed
  const ready = (async () => {
    const loader = new GLTFLoader();
    const [table, chair] = await Promise.all(
      ["/models/about/coffee-table.glb", "/models/about/lounge-chair.glb"].map((url) => loader.loadAsync(url)),
    );
    const place = (gltf, { x, y, yaw = 0, scale = 1 }) => {
      const model = gltf.scene;
      model.position.copy(at(x, y, top));
      model.rotation.y = (yaw * Math.PI) / 180;
      model.scale.setScalar(scale);
      model.traverse((child) => {
        if (!child.isMesh) return;
        child.castShadow = true;
        child.receiveShadow = true;
        keep(child.geometry, child.material);
        for (const map of ["map", "normalMap", "roughnessMap", "metalnessMap"])
          if (child.material[map]) keep(child.material[map]);
      });
      group.add(model);
      model.updateMatrixWorld(true);
      return model;
    };
    const tableModel = place(table, SET.table);
    place(chair, SET.chair);

    // The table's top, for what stands on it
    let tableTop = 0;
    tableModel.traverse((child) => {
      if (!child.isMesh) return;
      child.geometry.computeBoundingBox();
      const box = child.geometry.boundingBox.clone().applyMatrix4(child.matrixWorld);
      tableTop = Math.max(tableTop, box.max.y);
    });

    // The laptop, turned to face the chair, its lid open 112°, the code on its screen
    const screenTexture = keep(await new TextureLoader().loadAsync("/images/about/world/screen-code.webp"));
    screenTexture.colorSpace = SRGBColorSpace;
    const alu = keep(new MeshStandardMaterial({ color: new Color(0.32, 0.33, 0.35), roughness: 0.28, metalness: 1 }));
    const keys = keep(new MeshStandardMaterial({ color: new Color(0.02, 0.02, 0.022), roughness: 0.6 }));
    const bezel = keep(new MeshStandardMaterial({ color: new Color(0.005, 0.005, 0.006), roughness: 0.2 }));
    const pad = keep(new MeshStandardMaterial({ color: new Color(0.27, 0.28, 0.3), roughness: 0.35, metalness: 1 }));
    const screen = keep(
      new MeshStandardMaterial({
        color: 0x000000,
        emissive: 0xffffff,
        emissiveMap: screenTexture,
        emissiveIntensity: 0.9,
        roughness: 0.15,
      }),
    );
    const laptop = new Group();
    laptop.position.copy(at(SET.table.x + 0.06, SET.table.y - 0.03, tableTop + 0.006));
    laptop.rotation.y = (70 * Math.PI) / 180;
    const part = (geometry, material, x, y, z, parent = laptop) => {
      keep(geometry);
      const mesh = new Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    part(new RoundedBoxGeometry(0.31, 0.011, 0.216, 2, 0.0045), alu, 0, 0, 0);
    part(new BoxGeometry(0.26, 0.0012, 0.1), keys, 0, 0.0052, -0.022);
    part(new RoundedBoxGeometry(0.11, 0.0008, 0.064, 1, 0.0003), pad, 0, 0.0052, 0.065);
    const lid = new Group();
    lid.position.set(0, 0.004, -0.108);
    lid.rotation.x = -((112 - 90) * Math.PI) / 180;
    laptop.add(lid);
    part(new RoundedBoxGeometry(0.31, 0.208, 0.007, 2, 0.003), alu, 0, 0.104, 0.003, lid);
    part(new BoxGeometry(0.302, 0.2, 0.0008), bezel, 0, 0.104, 0.0068, lid);
    part(new PlaneGeometry(0.288, 0.18), screen, 0, 0.106, 0.0075, lid).castShadow = false;
    group.add(laptop);

    // The crystal lamp: our quartz on a small dark stone base, lit from inside
    const lampAt = at(SET.table.x - 0.2, SET.table.y + 0.14, tableTop);
    const stone = keep(new MeshStandardMaterial({ color: new Color(0.03, 0.03, 0.035), roughness: 0.4 }));
    part(new CylinderGeometry(0.055, 0.055, 0.024, 32), stone, lampAt.x, lampAt.y + 0.012, lampAt.z, group);
    const crystals = new Mesh(keep(lampGeometry(random)), keep(lampMaterial()));
    crystals.position.copy(lampAt).add(new Vector3(0, 0.024, 0));
    group.add(crystals);
    const lamp = new PointLight(0xffffff, ROOM_LIGHTS.lamp.intensity, ROOM_LIGHTS.lamp.distance, 2);
    lamp.color.setRGB(...ROOM_LIGHTS.lamp.color);
    lamp.position.copy(lampAt).add(new Vector3(0, 0.12, 0));
    group.add(lamp);

    // The sign: the logo's letters, extruded, standing off the wall, glowing white
    const svg = await new SVGLoader().loadAsync(logo);
    const shapes = svg.paths.flatMap((path) => path.toShapes(true));
    const letters = keep(
      new ExtrudeGeometry(shapes, {
        depth: SIGN.depth,
        bevelEnabled: true,
        bevelThickness: 0.002,
        bevelSize: 0.002,
        bevelSegments: 1,
        curveSegments: 10,
      }),
    );
    letters.computeBoundingBox();
    const box = letters.boundingBox;
    const scale = SIGN.width / (box.max.x - box.min.x);
    const signMaterial = keep(
      new MeshStandardMaterial({
        color: new Color(0.62, 0.64, 0.68),
        roughness: 0.3,
        metalness: 0.6,
        emissive: new Color(0.85, 0.88, 0.95),
        emissiveIntensity: 1.8,
      }),
    );
    const sign = new Mesh(letters, signMaterial);
    // The SVG runs down the page: flipped upright, centred on its spot
    sign.scale.set(scale, -scale, 1);
    sign.position.copy(at(SIGN.x, WALL.y - SIGN.off, SIGN.h));
    sign.position.x -= ((box.min.x + box.max.x) / 2) * scale;
    sign.position.y += ((box.min.y + box.max.y) / 2) * scale;
    sign.castShadow = true;
    group.add(sign);
  })();

  return {
    group,
    floor,
    ready,
    dispose() {
      disposables.forEach((item) => item?.dispose?.());
    },
  };
}
