import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  LinearSRGBColorSpace,
  Mesh,
  NoColorSpace,
  NormalBlending,
  OrthographicCamera,
  RedFormat,
  Scene,
  ShaderMaterial,
  Texture,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { gsap } from "@/lib/gsap";
import { ICE_CUT, SECTION_CUT } from "@/lib/ice-cut";
import { createIceCut, glslIceCut } from "@/lib/webgl/ice-cut";
import { readHex } from "@/lib/webgl/night-gradient";
import { createFullscreenTriangle, passVertexShader } from "@/lib/webgl/pass";
import { blinkDelay } from "@/utils/motion";

/*
 * Home's Clients, drawn by WebGL (the user, 2026-12-15: every Home section in three.js — "the images
 * can be as usual, the flicker animation can be as usual"), over the page's one sky (page-sky.js),
 * which shows through it everywhere it draws nothing. The page lays the section out as ever —
 * its label, a grid of cells, the client's name in each and the words behind it (HomeClients.jsx) —
 * and this draws it where the page has it, as the page scrolls: the grid's hairlines and a plus on
 * every crossing of them; in each cell its client's logo in particles, blinking on its own beat as
 * the footer's pieces do; behind them a few words glowing out of focus in the brand's blue, each
 * fading from solid to clear along its own way.
 *
 * Hovered, a cell fills with the brand's blue and its particles give way to the real logo. As the
 * grid comes into view the logos come in one by one, row by row, as the site's staggered reveals do;
 * back above it, they go. It scrolls in after half a screen of sky below What we do, its top frosted
 * in by the level ice crack (src/lib/ice-cut.js CUT_SCROLL) — this canvas cutting its own side,
 * clear above the crack — and its grid coming toward the viewer as it does (ZOOM), as the IGLOO
 * clone's arriving scenes do.
 *
 * One canvas, one screen tall and held on screen while the section scrolls past (sticky), so a tall
 * section costs no more pixels. What stalls a frame — its WebGL, its shaders — is made as the page
 * loads (behind Home's curtain: HomeClients); its logos, decoded off the page's thread, once the
 * section's near. Drawn only while the section's on screen; with reduced motion nothing blinks, eases
 * or rises — it's drawn as the page moves it.
 */

/** The grid's hairlines (border-paper/10) and the plus on every crossing of them (PlusMark: paper/50, size-3 rem across) */
const LINES = { alpha: 0.1, plus: 0.5, plusSize: 0.75 };

/** A logo's box: its size at 1x (rem, the 1440 design's px / 16), never wider than `fill` of its cell */
const LOGO = { fill: 0.8 };

/** Hovered: the cell fills, the real logo comes — 300 ms ease-out, as the page's transitions were */
const HOVER = { duration: 0.3, ease: "power1.out" };

/**
 * The logos coming in as the site's data-reveal="stagger" brings things in (GlobalAnimations): each
 * rising `rise` px as it fades in, over `duration` s, `stagger` s after the one before it
 */
const REVEAL = { rise: 40, duration: 1.1, stagger: 0.08, ease: "expo.out" };

/** The glow words are drawn at `scale` of their size — out of focus, they need few pixels */
const GLOW = { scale: 0.5 };

/** The logos' atlas: four to a row, each in a slot `pad` px clear of the next, so its mipmaps never bleed */
const ATLAS = { columns: 4, pad: 8 };

/** The drawing buffer's pixel ratio, at most */
const PIXELS = 2;

/**
 * Coming in out of What we do, the grid comes toward the viewer as the IGLOO clone's arriving scenes
 * do (the user, 2026-12-15: its transitions' "zoom in, zoom out, scale") — their content still on its
 * way in once the crack has passed (the igloo's bricks flying home, the entry's rings coming at the
 * camera): `from` smaller to begin with, growing into place about the screen's middle as the page
 * scrolls a little past the cut (HomeClients ZOOM_SCROLL), easing in (squared) — the whole of it,
 * lines, logos and words
 */
const ZOOM = { from: 0.2 };

const glslRect = /* glsl */ `
  // A box in css px from the canvas's top left (x, y, width, height), onto the canvas
  vec4 onCanvas(vec4 rect, vec2 corner, vec2 viewport) {
    vec2 px = rect.xy + corner * rect.zw;
    return vec4(px.x / viewport.x * 2.0 - 1.0, 1.0 - px.y / viewport.y * 2.0, 0.0, 1.0);
  }
`;

/*
 * The grid in one pass, pixel by pixel (device px, the canvas's top left): each cell's fill — the
 * brand's blue as far as it's hovered — its hairlines, a whole number of pixels about each edge
 * (crisp, as the page's borders were), and a plus on every crossing, over them
 */
const gridShader = (count) => /* glsl */ `
  #define COUNT ${count}
  uniform vec2 uCanvas;
  uniform vec4 uGrid;
  uniform vec2 uLayout;
  uniform float uLine;
  uniform float uPlus;
  uniform float uHover[COUNT];
  uniform vec3 uBrand;

  // Whether there's a cell at column c, row r
  bool cellAt(float c, float r) {
    return c >= 0.0 && c < uLayout.x && r >= 0.0 && r * uLayout.x + c < uLayout.y;
  }

  void main() {
    vec2 p = vec2(gl_FragCoord.x, uCanvas.y - gl_FragCoord.y);
    vec2 pixel = floor(p);
    vec2 g = (p - uGrid.xy) / uGrid.zw;
    vec2 cell = floor(g);

    vec4 color = vec4(0.0);
    if (cellAt(cell.x, cell.y)) color = vec4(uBrand, 1.0) * uHover[int(cell.y * uLayout.x + cell.x)];

    // The nearest edge each way, and the pixels its line covers
    vec2 nearest = floor(g + 0.5);
    vec2 start = floor(uGrid.xy + nearest * uGrid.zw - uLine * 0.5 + 0.5);
    vec2 on = step(start - 0.5, pixel) * step(pixel, start + uLine - 0.5);
    float down = on.x * float(cellAt(nearest.x - 1.0, cell.y) || cellAt(nearest.x, cell.y));
    float across = on.y * float(cellAt(cell.x, nearest.y - 1.0) || cellAt(cell.x, nearest.y));
    float line = max(down, across) * ${LINES.alpha.toFixed(2)};
    color = vec4(line) + color * (1.0 - line);

    // The plus: both arms as thick as a line, uPlus across, on a crossing with a cell at any corner
    vec2 fromMiddle = abs(pixel + 0.5 - (start + uLine * 0.5));
    bool crossing = cellAt(nearest.x - 1.0, nearest.y - 1.0) || cellAt(nearest.x, nearest.y - 1.0)
      || cellAt(nearest.x - 1.0, nearest.y) || cellAt(nearest.x, nearest.y);
    float arms = max(on.y * step(fromMiddle.x, uPlus * 0.5), on.x * step(fromMiddle.y, uPlus * 0.5));
    float plus = crossing ? arms * ${LINES.plus.toFixed(2)} : 0.0;
    gl_FragColor = vec4(plus) + color * (1.0 - plus);
  }
`;

const logoVertexShader = /* glsl */ `
  attribute vec4 aRect;
  attribute vec4 aAtlas;
  attribute vec4 aLogo;
  uniform vec2 uViewport;
  varying vec2 vUv;
  varying vec4 vAtlas;
  varying vec4 vLogo;
  ${glslRect}

  void main() {
    vUv = position.xy;
    vAtlas = aAtlas;
    vLogo = aLogo;
    // Rising into place as it comes in
    gl_Position = onCanvas(aRect + vec4(0.0, ${REVEAL.rise.toFixed(1)} * (1.0 - aLogo.y), 0.0, 0.0), position.xy, uViewport);
  }
`;

/*
 * A logo: its particles, or — hovered — the real one, half the atlas further down; as far in as its
 * reveal has come, and blinking as the footer's pieces do (globals.css animate-flicker: 2 s,
 * alternate, two quick dips to 0.2 and steady) on its own beat — steady while hovered
 */
const logoFragmentShader = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform float uTime;
  uniform float uBlink;
  varying vec2 vUv;
  varying vec4 vAtlas;
  varying vec4 vLogo;

  float blink(float t) {
    if (t < 0.0) return 1.0;
    float p = mod(t, 4.0) * 0.5;
    p = p > 1.0 ? 2.0 - p : p;
    if (p >= 0.15) return 1.0;
    float k = fract(p / 0.05);
    float e = k * k * (3.0 - 2.0 * k);
    return mod(floor(p / 0.05), 2.0) < 0.5 ? mix(0.2, 1.0, e) : mix(1.0, 0.2, e);
  }

  void main() {
    vec2 uv = vAtlas.xy + vUv * vAtlas.zw;
    vec4 dots = texture2D(uAtlas, uv);
    vec4 real = texture2D(uAtlas, uv + vec2(0.0, 0.5));
    float hover = vLogo.x;
    float light = mix(blink(uTime - vLogo.z), 1.0, max(hover, 1.0 - uBlink));
    gl_FragColor = (dots * (1.0 - hover) + real * hover) * vLogo.y * light;
  }
`;

const wordVertexShader = /* glsl */ `
  uniform vec4 uRect;
  uniform vec2 uViewport;
  varying vec2 vUv;
  ${glslRect}

  void main() {
    vUv = position.xy;
    gl_Position = onCanvas(uRect, position.xy, uViewport);
  }
`;

/** A glow word: the brand's blue, as much as its blurred mask says */
const wordFragmentShader = /* glsl */ `
  uniform sampler2D uMask;
  uniform vec3 uBrand;
  varying vec2 vUv;

  void main() {
    gl_FragColor = vec4(uBrand, 1.0) * texture2D(uMask, vUv).r;
  }
`;

/** A square of two triangles, 0–1 each way (the shaders place it) */
function unitQuad(geometry) {
  geometry.setAttribute("position", new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0]), 3));
  geometry.setIndex([0, 2, 1, 2, 3, 1]);
  return geometry;
}

/** A picture, fetched and decoded off the page's thread */
const loadBitmap = (src) =>
  fetch(src)
    .then((response) => (response.ok ? response.blob() : Promise.reject(new Error(`${src} didn't load`))))
    .then((blob) => createImageBitmap(blob));

/**
 * Every client's two logos in one texture — the particles in the top half, the real ones in the
 * bottom half, each in the same place in its half — and where each one is (u, v, width, height).
 * Decoded off the page's thread, laid out on a canvas, and taken from it as a bitmap (premultiplied,
 * as the shaders blend), so little of it is the page's to do
 */
async function loadAtlas(clients) {
  const images = await Promise.all(
    clients.map(({ key }) =>
      Promise.all([
        loadBitmap(`/images/home/clients/${key}-particles.png`),
        loadBitmap(`/images/home/clients/${key}.png`),
      ]),
    ),
  );
  const { columns, pad } = ATLAS;
  const slot = {
    width: Math.max(...images.map(([dots]) => dots.width)) + pad * 2,
    height: Math.max(...images.map(([dots]) => dots.height)) + pad * 2,
  };
  const rows = Math.ceil(clients.length / columns);
  const canvas = document.createElement("canvas");
  canvas.width = columns * slot.width;
  canvas.height = rows * 2 * slot.height;
  const context = canvas.getContext("2d");
  const places = images.map(([dots, real], index) => {
    const x = (index % columns) * slot.width + pad;
    const y = Math.floor(index / columns) * slot.height + pad;
    const { width, height } = dots;
    context.drawImage(dots, x, y, width, height);
    context.drawImage(real, x, y + rows * slot.height, width, height);
    return [x / canvas.width, y / canvas.height, width / canvas.width, height / canvas.height];
  });
  images.flat().forEach((bitmap) => bitmap.close());
  const bitmap = await createImageBitmap(canvas, { premultiplyAlpha: "premultiply", colorSpaceConversion: "none" });
  canvas.width = canvas.height = 0;
  const texture = new Texture(bitmap);
  texture.flipY = false;
  texture.colorSpace = NoColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return { texture, places };
}

/** Box blurs' radii that, three times over, come close to a gaussian blur of `sigma` px */
function boxRadii(sigma, passes = 3) {
  const ideal = Math.sqrt((12 * sigma * sigma) / passes + 1);
  let lower = Math.floor(ideal);
  if (lower % 2 === 0) lower -= 1;
  const upper = lower + 2;
  const under = Math.round(
    (12 * sigma * sigma - passes * lower * lower - 4 * passes * lower - 3 * passes) / (-4 * lower - 4),
  );
  return Array.from({ length: passes }, (_, i) => ((i < under ? lower : upper) - 1) / 2);
}

/** One box blur of `radius` across (or down) `source` into `target` — clear past the edges */
function boxBlur(source, target, width, height, radius, across) {
  const size = radius * 2 + 1;
  const lines = across ? height : width;
  const length = across ? width : height;
  // From one pixel to the next along a line, and from one line's first to the next's
  const step = across ? 1 : width;
  const next = across ? width : 1;
  for (let line = 0; line < lines; line++) {
    const first = line * next;
    let sum = 0;
    for (let i = 0; i <= radius && i < length; i++) sum += source[first + i * step];
    for (let i = 0; i < length; i++) {
      target[first + i * step] = sum / size;
      const add = i + radius + 1;
      if (add < length) sum += source[first + add * step];
      const drop = i - radius;
      if (drop >= 0) sum -= source[first + drop * step];
    }
  }
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));

/** Where a CSS linear gradient `to <side or corner>` runs over a `width` × `height` box: its 0% and 100% points */
function gradientLine(side, width, height) {
  const ways = {
    r: [1, 0],
    l: [-1, 0],
    b: [0, 1],
    t: [0, -1],
    // To a corner the line is square to the diagonal between the other two
    tr: [height, -width],
    tl: [-height, -width],
    br: [height, width],
    bl: [-height, width],
  };
  const [x, y] = ways[side] ?? ways.r;
  const length = Math.hypot(x, y);
  const [dx, dy] = [x / length, y / length];
  const half = (Math.abs(width * dx) + Math.abs(height * dy)) / 2;
  return [width / 2 - dx * half, height / 2 - dy * half, width / 2 + dx * half, height / 2 + dy * half];
}

/**
 * A glow word's mask, as the page drew it: its text in its own type, solid to clear along its
 * gradient (`data-glow`: r, l, b, t, tr, tl, br, bl — the way it fades to), blurred `blur` px
 * (globals.css blur-glow) — at GLOW.scale, with room round it for the blur — as one channel
 */
async function glowMask(span, blur) {
  const style = getComputedStyle(span);
  const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  await document.fonts.load(font, span.textContent).catch(() => {});
  const box = span.getBoundingClientRect();
  const pad = Math.ceil(blur * 3);
  const { scale } = GLOW;
  const width = Math.max(1, Math.ceil((box.width + pad * 2) * scale));
  const height = Math.max(1, Math.ceil((box.height + pad * 2) * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.scale(scale, scale);
  context.font = font;
  if ("letterSpacing" in context && style.letterSpacing !== "normal") context.letterSpacing = style.letterSpacing;
  const [x0, y0, x1, y1] = gradientLine(span.dataset.glow, box.width, box.height);
  const gradient = context.createLinearGradient(pad + x0, pad + y0, pad + x1, pad + y1);
  gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
  gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
  context.fillStyle = gradient;
  // On its line as the page sets it: the type's box centred in the line's height
  const metrics = context.measureText(span.textContent);
  const ascent = metrics.fontBoundingBoxAscent ?? metrics.actualBoundingBoxAscent;
  const descent = metrics.fontBoundingBoxDescent ?? metrics.actualBoundingBoxDescent;
  const line = parseFloat(style.lineHeight) || box.height;
  context.fillText(span.textContent, pad, pad + (line - ascent - descent) / 2 + ascent);

  const pixels = context.getImageData(0, 0, width, height).data;
  let mask = new Float32Array(width * height);
  for (let i = 0; i < mask.length; i++) mask[i] = pixels[i * 4 + 3];
  let spare = new Float32Array(mask.length);
  for (const radius of boxRadii(blur * scale)) {
    const r = Math.max(0, Math.round(radius));
    boxBlur(mask, spare, width, height, r, true);
    boxBlur(spare, mask, width, height, r, false);
  }
  const data = Uint8Array.from(mask, (value) => Math.min(255, Math.round(value)));
  mask = spare = null;
  const texture = new DataTexture(data, width, height, RedFormat, UnsignedByteType);
  texture.unpackAlignment = 1;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return { texture, pad };
}

class ClientsGrid {
  time = 0;
  visible = false;
  started = false;
  still = false;
  pixelRatio = 1;
  hovered = null;
  revealed = false;
  layout = null;
  // Its size coming in out of What we do (setCut): 1 once it's in
  zoom = 1;

  constructor(
    host,
    { section, cells, words, clients, reveal = false, cut = 0, zoom = 0, cutSlope = SECTION_CUT.slope },
  ) {
    this.host = host;
    this.cutSlope = cutSlope;
    this.section = section;
    this.cells = cells;
    this.wordSpans = words;
    this.clients = clients;
    this.revealed = reveal;
    // Settles once it shows (true), or once it's given up or been taken down (false)
    this.ready = new Promise((resolve) => (this.settle = resolve));

    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    // Throws without WebGL 2 — createClientsGrid() catches it
    this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "low-power" });
    this.renderer.setClearColor(0x000000, 0);
    // Its shaders write the screen's own values: no conversion on the way out — and so each is one
    // program, onto the canvas or aside for the cut, compiled once
    this.renderer.outputColorSpace = LinearSRGBColorSpace;
    host.append(canvas);

    this.scene = new Scene();
    this.camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.brand = new Vector3(...(readHex(section, "--color-brand") ?? [0, 0.067, 0.816]));
    this.hovers = clients.map(() => ({ value: 0 }));
    this.reveals = clients.map(() => ({ value: 0 }));
    this.words = [];

    this.createGrid();
    this.createLogos();
    this.createCut(cut);
    this.listen();
    this.resize();
    this.setZoom(zoom);
    this.prepared = this.prepare().catch((error) => {
      console.warn("Clients could not be drawn:", error);
      this.dispose();
    });
  }

  createGrid() {
    const count = this.clients.length;
    this.gridMaterial = new ShaderMaterial({
      uniforms: {
        uCanvas: { value: new Vector2(1, 1) },
        uGrid: { value: new Vector4(0, 0, 1, 1) },
        uLayout: { value: new Vector2(1, count) },
        uLine: { value: 1 },
        uPlus: { value: 12 },
        uHover: { value: new Array(count).fill(0) },
        uBrand: { value: this.brand },
      },
      vertexShader: passVertexShader,
      fragmentShader: gridShader(count),
      transparent: true,
      blending: NormalBlending,
      premultipliedAlpha: true,
      depthTest: false,
      depthWrite: false,
    });
    this.grid = new Mesh(createFullscreenTriangle(), this.gridMaterial);
    this.grid.frustumCulled = false;
    this.grid.renderOrder = 1;
    this.scene.add(this.grid);
  }

  createLogos() {
    const count = this.clients.length;
    const geometry = unitQuad(new InstancedBufferGeometry());
    geometry.instanceCount = count;
    this.logoRects = new InstancedBufferAttribute(new Float32Array(count * 4), 4);
    this.logoStates = new InstancedBufferAttribute(new Float32Array(count * 4), 4);
    this.logoAtlas = new InstancedBufferAttribute(new Float32Array(count * 4), 4);
    geometry.setAttribute("aRect", this.logoRects);
    geometry.setAttribute("aLogo", this.logoStates);
    geometry.setAttribute("aAtlas", this.logoAtlas);
    this.logoMaterial = new ShaderMaterial({
      uniforms: {
        uAtlas: { value: null },
        uViewport: { value: new Vector2(1, 1) },
        uTime: { value: 0 },
        uBlink: { value: 1 },
      },
      vertexShader: logoVertexShader,
      fragmentShader: logoFragmentShader,
      transparent: true,
      blending: NormalBlending,
      premultipliedAlpha: true,
      side: DoubleSide,
      depthTest: false,
      depthWrite: false,
    });
    this.logos = new Mesh(geometry, this.logoMaterial);
    this.logos.frustumCulled = false;
    this.logos.renderOrder = 2;
    this.logos.visible = false;
    this.scene.add(this.logos);
  }

  /**
   * Its side of the ice cut coming in out of What we do (src/lib/webgl/ice-cut.js, as the worlds'):
   * the frame drawn aside, then onto the canvas only below the crack — sampled lower where its
   * blocks haven't jolted yet, smeared ahead of the crack, the clone's second scene — clear above
   */
  createCut(progress) {
    // Level, or slanted as the clone's (the page's `cutSlope`)
    this.iceCut = createIceCut(this.renderer, { slope: this.cutSlope });
    this.iceCut.set(progress, { second: true });
    this.target = new WebGLRenderTarget(1, 1, { depthBuffer: false });
    this.cutScene = new Scene();
    this.cutMaterial = new ShaderMaterial({
      uniforms: {
        ...this.iceCut.uniforms,
        tFrame: { value: this.target.texture },
        uIceScreen: { value: new Vector2(1, 0) },
      },
      vertexShader: passVertexShader,
      fragmentShader: /* glsl */ `
        uniform sampler2D tFrame;
        uniform vec2 uIceScreen;
        varying vec2 vUv;
        ${glslIceCut}

        void main() {
          vec2 screen = vec2(vUv.x, vUv.y * uIceScreen.x + uIceScreen.y);
          vec3 ice = iceCut(screen);
          float shown = ice.x;
          if (shown <= 0.0) {
            gl_FragColor = vec4(0.0);
            return;
          }
          vec4 noise = iceNoise();
          vec2 jolt = vec2(0.0, ${ICE_CUT.shift.toFixed(4)} * (1.0 - ice.z) / uIceScreen.x);
          gl_FragColor = iceSmear(tFrame, vUv + jolt, iceDistortion(screen), (1.0 - ice.y) * noise.g) * shown;
        }
      `,
      depthTest: false,
      depthWrite: false,
    });
    const quad = new Mesh(createFullscreenTriangle(), this.cutMaterial);
    quad.frustumCulled = false;
    this.cutScene.add(quad);
  }

  /**
   * Its shaders, compiled ahead — side by side, off the page's thread where the browser can — every
   * one of them (a glow word's too, on a stand-in kept unseen): what stalls a frame, done while
   * nothing moves (Home's loading curtain: HomeClients), long before the logos come (load)
   */
  async prepare() {
    const blank = new DataTexture(new Uint8Array(4), 1, 1);
    blank.needsUpdate = true;
    this.blank = blank;
    this.logoMaterial.uniforms.uAtlas.value = blank;
    this.wordGeometry = unitQuad(new BufferGeometry());
    this.standIn = new Mesh(this.wordGeometry, this.createWordMaterial(blank));
    this.standIn.visible = false;
    this.scene.add(this.standIn);
    await Promise.all([
      this.renderer.compileAsync(this.scene, this.camera),
      this.renderer.compileAsync(this.cutScene, this.camera),
    ]).catch(() => {});
  }

  /**
   * The logos and the glow words, made — once the section's near (HomeClients) — then it shows. Its
   * shaders compiled first, if they're not yet
   */
  load() {
    this.loading ??= this.prepared
      .then(() => this.build())
      .catch((error) => {
        console.warn("Clients could not be drawn:", error);
        this.dispose();
      });
    return this.loading;
  }

  /** Each step in a frame of its own: the logos up to the GPU, the words made, the first frame drawn */
  async build() {
    if (this.disposed) return undefined;
    const atlas = await loadAtlas(this.clients);
    if (this.disposed) return atlas.texture.dispose();
    this.atlas = atlas.texture;
    this.atlas.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    await nextFrame();
    if (this.disposed) return undefined;
    this.renderer.initTexture(this.atlas);
    this.logoMaterial.uniforms.uAtlas.value = this.atlas;
    atlas.places.forEach((place, index) => this.logoAtlas.setXYZW(index, ...place));
    this.logoAtlas.needsUpdate = true;
    this.logos.visible = true;

    await document.fonts.ready;
    if (this.disposed) return undefined;
    this.measure();
    await this.makeWords();
    await nextFrame();
    if (this.disposed) return undefined;

    this.revealTimeline = gsap
      .timeline({ paused: true })
      .fromTo(
        this.reveals,
        { value: 0 },
        { value: 1, duration: REVEAL.duration, stagger: REVEAL.stagger, ease: REVEAL.ease },
      );
    this.reveal(this.revealed);
    this.started = true;
    this.draw();
    this.settle(true);
    return undefined;
  }

  /**
   * The glow words' masks, made again for the size the page has them now (none for one it hides) —
   * a frame for each, so none of it stalls the page
   */
  async makeWords() {
    this.wordsMadeFor = this.section.clientWidth;
    const blurValue = getComputedStyle(document.documentElement).getPropertyValue("--blur-glow");
    const blur = (parseFloat(blurValue) || 1.25) * (this.layout?.rem ?? 16);
    const made = [];
    for (const span of this.wordSpans) {
      await nextFrame();
      if (this.disposed) break;
      made.push(span.getClientRects().length ? await glowMask(span, blur) : null);
    }
    this.words.forEach(({ mesh }) => {
      this.scene.remove(mesh);
      mesh.material.uniforms.uMask.value.dispose();
      mesh.material.dispose();
    });
    this.words = [];
    if (this.disposed) return made.forEach((word) => word?.texture.dispose());
    made.forEach((word, index) => {
      if (!word) return;
      const mesh = new Mesh(this.wordGeometry, this.createWordMaterial(word.texture));
      mesh.frustumCulled = false;
      mesh.renderOrder = 0;
      this.scene.add(mesh);
      this.words.push({ mesh, span: this.wordSpans[index], pad: word.pad });
    });
    this.measureWords();
    return undefined;
  }

  /** A glow word's look: its `mask` in the brand's blue */
  createWordMaterial(mask) {
    return new ShaderMaterial({
      uniforms: {
        uMask: { value: mask },
        uBrand: { value: this.brand },
        uRect: { value: new Vector4() },
        uViewport: this.logoMaterial.uniforms.uViewport,
      },
      vertexShader: wordVertexShader,
      fragmentShader: wordFragmentShader,
      transparent: true,
      blending: NormalBlending,
      premultipliedAlpha: true,
      side: DoubleSide,
      depthTest: false,
      depthWrite: false,
    });
  }

  listen() {
    this.resizeObserver = new ResizeObserver(() => {
      this.resize();
      if (!this.started) return;
      this.measure();
      // Another width can mean other type (the site's rem is fluid) or other words shown: made again
      if (this.section.clientWidth !== this.wordsMadeFor) this.makeWords().catch(() => {});
    });
    this.resizeObserver.observe(this.host);
    this.resizeObserver.observe(this.section);
    this.intersectionObserver = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
    });
    this.intersectionObserver.observe(this.section);

    this.tick = this.tick.bind(this);
    this.motion = gsap.matchMedia();
    this.motion.add(
      { animate: "(prefers-reduced-motion: no-preference)", reduce: "(prefers-reduced-motion: reduce)" },
      ({ conditions }) => {
        this.still = conditions.reduce;
        this.logoMaterial.uniforms.uBlink.value = this.still ? 0 : 1;
        if (this.started) this.reveal(this.revealed);
        gsap.ticker.add(this.tick);
        return () => gsap.ticker.remove(this.tick);
      },
    );
  }

  resize() {
    const width = Math.max(1, this.host.clientWidth);
    const height = Math.max(1, this.host.clientHeight);
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, PIXELS);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(width, height, false);
    const { width: w, height: h } = this.renderer.domElement;
    this.target.setSize(w, h);
    this.gridMaterial.uniforms.uCanvas.value.set(w, h);
    this.logoMaterial.uniforms.uViewport.value.set(width, height);
    this.iceCut.set(this.iceCut.progress, { aspect: width / window.innerHeight, tall: height / window.innerHeight });
  }

  /**
   * Where the page has everything, from the section's top left (css px): the grid's first cell and
   * its columns, each logo's box in its cell, the plus's size — as laid out now
   */
  measure() {
    const section = this.section.getBoundingClientRect();
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const cells = this.cells.map((cell) => {
      const box = cell.getBoundingClientRect();
      return { left: box.left - section.left, top: box.top - section.top, width: box.width, height: box.height };
    });
    const [first] = cells;
    const columns = cells.filter((cell) => Math.abs(cell.top - first.top) < 1).length;
    const logos = this.clients.map((client, index) => {
      const cell = cells[index];
      const width = Math.min((client.width / 16) * rem, LOGO.fill * cell.width);
      const height = (width * client.height) / client.width;
      return { left: cell.left + (cell.width - width) / 2, top: cell.top + (cell.height - height) / 2, width, height };
    });
    const plus = LINES.plusSize * rem * this.pixelRatio;
    this.layout = { rem, plus, grid: { ...first, columns }, logos, words: this.layout?.words ?? [] };
    this.gridMaterial.uniforms.uLayout.value.set(columns, this.clients.length);
    this.gridMaterial.uniforms.uLine.value = Math.max(1, Math.round(this.pixelRatio));
    this.measureWords();
  }

  /** The glow words' boxes, from the section's top left, with room round them for their blur */
  measureWords() {
    if (!this.layout) return;
    const section = this.section.getBoundingClientRect();
    this.layout.words = this.words.map(({ span, pad }) => {
      const box = span.getBoundingClientRect();
      return {
        left: box.left - section.left - pad,
        top: box.top - section.top - pad,
        width: box.width + pad * 2,
        height: box.height + pad * 2,
      };
    });
  }

  /** The cut coming in out of What we do, `progress` of the way (CUT_SCROLL.arrive) */
  setCut(progress) {
    this.iceCut.set(progress);
  }

  /** The grid coming in toward the viewer (ZOOM), `progress` of the way in — none with reduced motion */
  setZoom(progress) {
    const coming = Math.min(Math.max(progress, 0), 1);
    this.zoom = this.still ? 1 : 1 - ZOOM.from * (1 - coming) ** 2;
  }

  /** The cell the pointer's on (an index, or null): it fills, its real logo comes */
  setHover(index) {
    if (index === this.hovered) return;
    const changed = [this.hovered, index].filter((i) => i !== null && i !== undefined);
    this.hovered = index;
    changed.forEach((i) => {
      const hover = this.hovers[i];
      const value = i === index ? 1 : 0;
      gsap.killTweensOf(hover);
      if (this.still) hover.value = value;
      else gsap.to(hover, { value, duration: HOVER.duration, ease: HOVER.ease });
    });
  }

  /** The logos coming in (on), one by one — or going, back above the grid */
  reveal(on) {
    this.revealed = on;
    if (!this.revealTimeline) return;
    if (this.still) {
      this.revealTimeline.pause().progress(on ? 1 : 0);
      return;
    }
    if (on) this.revealTimeline.play();
    else this.revealTimeline.reverse();
  }

  /**
   * Everything where the page has it now — the section scrolled, the canvas held on screen — and, as
   * it comes in, scaled about the screen's middle by the zoom (setCut)
   */
  place() {
    const section = this.section.getBoundingClientRect();
    const host = this.host.getBoundingClientRect();
    const dx = section.left - host.left;
    const dy = section.top - host.top;
    const { grid, logos, words } = this.layout;
    const pr = this.pixelRatio;
    const { zoom } = this;
    // The screen's middle on the canvas (css px), and a point there or a length after the zoom
    const cx = window.innerWidth / 2 - host.left;
    const cy = window.innerHeight / 2 - host.top;
    const x = (at) => cx + (at + dx - cx) * zoom;
    const y = (at) => cy + (at + dy - cy) * zoom;
    this.gridMaterial.uniforms.uGrid.value.set(
      x(grid.left) * pr,
      y(grid.top) * pr,
      grid.width * zoom * pr,
      grid.height * zoom * pr,
    );
    this.gridMaterial.uniforms.uPlus.value = this.layout.plus * zoom;
    const hover = this.gridMaterial.uniforms.uHover.value;
    logos.forEach((logo, index) => {
      hover[index] = this.hovers[index].value;
      this.logoRects.setXYZW(index, x(logo.left), y(logo.top), logo.width * zoom, logo.height * zoom);
      this.logoStates.setXYZW(index, this.hovers[index].value, this.reveals[index].value, blinkDelay(index), 0);
    });
    this.logoRects.needsUpdate = true;
    this.logoStates.needsUpdate = true;
    this.words.forEach(({ mesh }, index) => {
      const box = words[index];
      if (box) mesh.material.uniforms.uRect.value.set(x(box.left), y(box.top), box.width * zoom, box.height * zoom);
    });
    // Where the canvas is on the screen, for the crack (screens)
    this.cutTop = host.top / window.innerHeight;
  }

  draw() {
    const { renderer } = this;
    this.place();
    this.logoMaterial.uniforms.uTime.value = this.time;
    if (!this.iceCut.active) {
      renderer.setRenderTarget(null);
      renderer.render(this.scene, this.camera);
      return;
    }
    if (!this.still) this.iceCut.jitter();
    renderer.setRenderTarget(this.target);
    renderer.render(this.scene, this.camera);
    const { tall } = this.iceCut;
    this.cutMaterial.uniforms.uIceScreen.value.set(tall, 1 - this.cutTop - tall);
    renderer.setRenderTarget(null);
    renderer.render(this.cutScene, this.camera);
  }

  tick(_time, deltaTime) {
    if (!this.started || !this.visible) return;
    if (!this.still) this.time += Math.min(deltaTime, 100) / 1000;
    this.draw();
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.settle(false);
    this.motion.revert();
    gsap.ticker.remove(this.tick);
    this.revealTimeline?.kill();
    gsap.killTweensOf(this.hovers);
    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();
    this.words.forEach(({ mesh }) => {
      mesh.material.uniforms.uMask.value.dispose();
      mesh.material.dispose();
    });
    this.standIn?.material.dispose();
    this.blank?.dispose();
    this.wordGeometry?.dispose();
    this.atlas?.image?.close?.();
    this.atlas?.dispose();
    for (const mesh of [this.grid, this.logos]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    this.iceCut.dispose();
    this.target.dispose();
    this.cutMaterial.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}

/**
 * Starts drawing Home's Clients in `host` (an element one screen tall, held on screen in the section):
 * `section` the section, `cells` its grid's cells and `words` its glow words' (invisible) spans, as
 * the page lays them out, `clients` (src/data/homeClients.js) in the cells' order; `reveal` whether
 * the logos are to be in already, `cut` how far the cut into it has gone (`cutSlope` its crack's
 * slant: ice-cut.js), `zoom` how far its grid has come toward the viewer. It compiles its shaders at
 * once (`prepared` settles when they're done) and brings its logos in when asked (`load()`); its
 * `ready` settles once it shows (true) or gives up (false). Null without WebGL 2
 */
export function createClientsGrid(host, options) {
  try {
    return new ClientsGrid(host, options);
  } catch (error) {
    console.warn("Clients could not be drawn:", error);
    return null;
  }
}
