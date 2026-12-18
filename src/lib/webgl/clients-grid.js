import {
  BufferAttribute,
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
  Scene,
  ShaderMaterial,
  Texture,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { gsap } from "@/lib/gsap";
import { ICE_CUT, SECTION_CUT } from "@/lib/ice-cut";
import { makeAtlas } from "@/lib/webgl/clients-atlas";
import { createIceCut, glslIceCut } from "@/lib/webgl/ice-cut";
import { readHex } from "@/lib/webgl/night-gradient";
import { createFullscreenTriangle, passVertexShader } from "@/lib/webgl/pass";
import { blinkDelay } from "@/utils/motion";

/*
 * Home's Clients, drawn by WebGL (the user, 2026-12-15: every Home section in three.js — "the images
 * can be as usual, the flicker animation can be as usual"), over the page's one sky (page-sky.js),
 * which shows through it everywhere it draws nothing. The page lays the section out as ever —
 * its label, a grid of cells and the client's name in each (HomeClients.jsx) —
 * and this draws it where the page has it, as the page scrolls: the grid's hairlines and a plus on
 * every crossing of them; in each cell its client's logo in particles, blinking on its own beat as
 * the footer's pieces do.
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
 * loads (behind Home's curtain: HomeClients); its logos once the hero's intro is over (HomeClients),
 * fetched, decoded and laid out in a worker (clients-atlas.js), the page only handing the one texture
 * to the GPU when it has a moment — the grid's lines drawn meanwhile. Drawn only while the section's
 * on screen; with reduced motion nothing blinks, eases or rises — it's drawn as the page moves it.
 */

/** The grid's hairlines (border-paper/10) and the plus on every crossing of them (PlusMark: paper/50, size-3 rem across) */
const LINES = { alpha: 0.1, plus: 0.5, plusSize: 0.75 };

/**
 * A logo's box: its size on the design (rem, the 1440 design's px / 16: src/data/clients.js), all of
 * them scaled alike where the widest wouldn't fit `fill` of its cell — so they keep their balance
 */
const LOGO = { fill: 0.8 };

/** How long the page waits, at most, for a moment with nothing to do before uploading the logos (ms) */
const IDLE_WAIT = 1000;

/** How long the atlas's worker may take to say it's ready before the page makes the atlas itself (ms) */
const WORKER_WAIT = 10000;

/** Hovered: the cell fills, the real logo comes — 300 ms ease-out, as the page's transitions were */
const HOVER = { duration: 0.3, ease: "power1.out" };

/**
 * The logos coming in as the site's data-reveal="stagger" brings things in (GlobalAnimations): each
 * rising `rise` px as it fades in, over `duration` s, `stagger` s after the one before it
 */
const REVEAL = { rise: 40, duration: 1.1, stagger: 0.08, ease: "expo.out" };

/** The drawing buffer's pixel ratio, at most — `phone` under 768px wide (2026-12-17: Home lagged on phones) */
const PIXELS = 2;
const PHONE_PIXELS = 1.5;

/**
 * Coming in out of What we do, the grid comes toward the viewer as the IGLOO clone's arriving scenes
 * do (the user, 2026-12-15: its transitions' "zoom in, zoom out, scale") — their content still on its
 * way in once the crack has passed (the igloo's bricks flying home, the entry's rings coming at the
 * camera): `from` smaller to begin with, growing into place about the screen's middle as the page
 * scrolls a little past the cut (HomeClients ZOOM_SCROLL), easing in (squared) — the whole of it,
 * lines and logos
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

/** A square of two triangles, 0–1 each way (the shaders place it) */
function unitQuad(geometry) {
  geometry.setAttribute("position", new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0]), 3));
  geometry.setIndex([0, 2, 1, 2, 3, 1]);
  return geometry;
}

/**
 * The logos' atlas made in a worker of its own (clients-atlas.js), which goes once it's done —
 * rejecting where there can't be one, or it never says it's ready
 */
function atlasInWorker(logos) {
  return new Promise((resolve, reject) => {
    let worker;
    try {
      worker = new Worker(new URL("./clients-atlas.js", import.meta.url));
    } catch (error) {
      reject(error);
      return;
    }
    const done = (settle, value) => {
      clearTimeout(timer);
      worker.terminate();
      settle(value);
    };
    const timer = setTimeout(() => done(reject, new Error("the logos' worker never got ready")), WORKER_WAIT);
    worker.onerror = (event) => done(reject, new Error(event.message || "the logos' worker failed"));
    worker.onmessage = ({ data }) => {
      if (data.ready) {
        // The bundler may load it in pieces: it's asked once its handler is in
        clearTimeout(timer);
        worker.postMessage({ id: 0, logos });
      } else if (data.error) done(reject, new Error(data.error));
      else done(resolve, data);
    };
  });
}

/**
 * Every client's two logos in one picture (clients-atlas.js) and where each one is (u, v, width,
 * height) — made in a worker, or on the page where workers can't draw
 */
function loadAtlas(clients) {
  const logos = clients.map(({ logo, particles }) => ({
    logo: new URL(logo, window.location.href).href,
    particles: new URL(particles, window.location.href).href,
  }));
  return atlasInWorker(logos).catch(() =>
    makeAtlas(logos, (width, height) => Object.assign(document.createElement("canvas"), { width, height })),
  );
}

/** The browser's next moment with nothing to do — or IDLE_WAIT ms on, whatever happens */
const idle = () =>
  new Promise((resolve) => {
    if (window.requestIdleCallback) window.requestIdleCallback(() => resolve(), { timeout: IDLE_WAIT });
    else window.setTimeout(resolve, 50);
  });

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

  constructor(host, { section, cells, clients, reveal = false, cut = 0, zoom = 0, cutSlope = SECTION_CUT.slope }) {
    this.host = host;
    this.cutSlope = cutSlope;
    this.section = section;
    this.cells = cells;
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
   * one of them: what stalls a frame, done while
   * nothing moves (Home's loading curtain: HomeClients), long before the logos come (load)
   */
  async prepare() {
    const blank = new DataTexture(new Uint8Array(4), 1, 1);
    blank.needsUpdate = true;
    this.blank = blank;
    this.logoMaterial.uniforms.uAtlas.value = blank;
    await Promise.all([
      this.renderer.compileAsync(this.scene, this.camera),
      this.renderer.compileAsync(this.cutScene, this.camera),
    ]).catch(() => {});
  }

  /**
   * The logos, made — once the Home hero's intro is over, or the section's near (HomeClients) — then
   * it shows. Its shaders compiled first, if they're not yet; the grid's lines drawn while the logos
   * are on their way
   */
  load() {
    this.loading ??= this.prepared
      .then(() => {
        if (this.disposed) return undefined;
        const atlas = loadAtlas(this.clients);
        return Promise.all([atlas, this.start()]).then(([made]) => this.showLogos(made));
      })
      .catch((error) => {
        console.warn("Clients could not be drawn:", error);
        this.dispose();
      });
    return this.loading;
  }

  /** The grid laid out where the page has it, read where the page has a moment — then drawn as it scrolls */
  async start() {
    await document.fonts.ready;
    await idle();
    if (this.disposed) return;
    this.measure();
    this.started = true;
  }

  /** The logos up to the GPU, where the page has a moment: then they come in (reveal) */
  async showLogos({ bitmap, places }) {
    await idle();
    if (this.disposed) {
      bitmap.close();
      return;
    }
    const texture = new Texture(bitmap);
    texture.flipY = false;
    texture.colorSpace = NoColorSpace;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.magFilter = LinearFilter;
    texture.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    texture.needsUpdate = true;
    this.atlas = texture;
    this.renderer.initTexture(this.atlas);
    this.logoMaterial.uniforms.uAtlas.value = this.atlas;
    places.forEach((place, index) => this.logoAtlas.setXYZW(index, ...place));
    this.logoAtlas.needsUpdate = true;
    this.logos.visible = true;

    this.revealTimeline = gsap
      .timeline({ paused: true })
      .fromTo(
        this.reveals,
        { value: 0 },
        { value: 1, duration: REVEAL.duration, stagger: REVEAL.stagger, ease: REVEAL.ease },
      );
    this.reveal(this.revealed);
    this.settle(true);
  }

  listen() {
    this.resizeObserver = new ResizeObserver(() => {
      this.resize();
      if (!this.started) return;
      this.measure();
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
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, width < 768 ? PHONE_PIXELS : PIXELS);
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
    // Every logo at its size on the design, all scaled alike where the widest wouldn't fit its cell
    const widest = Math.max(...this.clients.map(({ width }) => width));
    const fit = Math.min(1, (LOGO.fill * first.width) / ((widest / 16) * rem));
    const logos = this.clients.map((client, index) => {
      const cell = cells[index];
      const width = (client.width / 16) * rem * fit;
      const height = (client.height / 16) * rem * fit;
      return { left: cell.left + (cell.width - width) / 2, top: cell.top + (cell.height - height) / 2, width, height };
    });
    const plus = LINES.plusSize * rem * this.pixelRatio;
    this.layout = { rem, plus, grid: { ...first, columns }, logos };
    this.gridMaterial.uniforms.uLayout.value.set(columns, this.clients.length);
    this.gridMaterial.uniforms.uLine.value = Math.max(1, Math.round(this.pixelRatio));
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
    const { grid, logos } = this.layout;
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
    this.blank?.dispose();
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
 * `section` the section and `cells` its grid's cells, as the page lays them out, `clients`
 * (src/data/clients.js) in the cells' order; `reveal` whether the logos are to be in already, `cut`
 * how far the cut into it has gone (`cutSlope` its crack's slant: ice-cut.js), `zoom` how far its
 * grid has come toward the viewer. It compiles its shaders at once (`prepared` settles when they're
 * done) and lays out its grid and brings its logos in when asked (`load()`); its `ready` settles once
 * its logos show (true) or it gives up (false). Null without WebGL 2
 */
export function createClientsGrid(host, options) {
  try {
    return new ClientsGrid(host, options);
  } catch (error) {
    console.warn("Clients could not be drawn:", error);
    return null;
  }
}
