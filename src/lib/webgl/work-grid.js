/*
 * The Work page's grid (WorkGrid), drawn by WebGL after phantom.land's work grid: every project's
 * cover on an endless grid, seen through a lens that bends it toward the viewer at the edges — as if
 * on the inside of a bowl — with a faint grid of lines on the same curve, the corners falling into
 * shadow. The canvas is see-through between the cards: the page's night haze (bg-night-haze) is the
 * backdrop. One shader draws the lot: for each pixel it goes back through the lens to the point of
 * the flat grid it shows, which card that is, and that project's cover — a layer of one texture.
 *
 * It moves under the hand: dragged (or swiped), the point that was grabbed stays under the pointer
 * and, let go, it carries on with the pointer's speed and slows to a stop (THROW); while it's held it
 * eases back a step, so more of it shows (PRESS). Scrolling glides it (FOLLOW), and so does a project
 * focused from the keyboard, brought to the middle. The pointer's place nudges it a hair (PARALLAX).
 * The card under the pointer lifts a little and the page hears which project it is (onHover); a
 * click opens it (onOpen). It opens flat and bends into shape (INTRO). With reduced motion nothing
 * eases or drifts: it moves only with the hand, and stops when let go. Leaving for a project's page
 * (src/lib/page-cut.js), it races on up the screen, out of the hand's reach (rush).
 */
import {
  DataArrayTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  NoColorSpace,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderer,
} from "three";
import { gsap } from "@/lib/gsap";

/** A card's height to its width — the covers are 3:4 */
const CARD_RATIO = 4 / 3;

/**
 * Cell (x, y) shows project (x + COLUMNS·y) mod the count: along a row every project comes round
 * once in turn, and any COLUMNS-wide block of rows shows each one once
 */
const COLUMNS = 5;

/**
 * The lens, phantom.land's: a point `m` of the screen (−1…1 across and down) shows the flat grid at
 * (zoom + bend·|m|²)·m — `zoom` under 1 magnifies the middle, `bend` (negative, per unit of the
 * screen's aspect ratio) magnifies more toward the edges, so a phone's tall screen bends gently. The
 * aspect counts up to `maxAspect`, past which a wide screen's corners would fold over.
 */
const LENS = { zoom: 0.88, bend: -0.07, maxAspect: 1.75 };

/** The lines behind the cards: `split` to a cell, through the cells' edges, at `alpha` white */
const LINES = { split: 3, alpha: 0.06 };

/**
 * Shadow: the corners fall into it, from `inner` to `outer` of the way out from the middle (in
 * screen widths and heights), by up to `strength`; and the top `top` of the screen darkens, by up to
 * `topStrength`, under the eyebrow and the view switch
 */
const SHADE = { inner: 0.3, outer: 0.75, strength: 0.7, top: 0.16, topStrength: 0.55 };

/** Each card: a hairline of white round its edge, this strong (a dark cover still shows its shape); its corners' radius, rem — square */
const EDGE = { strength: 0.1, radius: 0 };

/** A card's shape while its cover comes in: white this faint over the night haze */
const PLACEHOLDER = 0.05;

/** The card under the pointer grows by `scale`, catching up at `rate` per second */
const LIFT = { scale: 0.04, rate: 14 };

/** While it's held it eases back to this zoom over `duration` s — phantom.land's camera steps back 0.4 from 3.43 */
const PRESS = { zoom: 0.9, duration: 0.4 };

/** Let go, it carries on with the pointer's speed, slowing by `friction` per second; the fastest throw, px/s */
const THROW = { friction: 4, max: 6000 };

/** How quickly it catches up with where it's heading, per second: under the pointer, and gliding (scroll, focus) */
const FOLLOW = { drag: 30, glide: 6 };

/** The pointer's place nudges it this share of half the screen at the edge, catching up at `rate` per second */
const PARALLAX = { amount: 0.02, rate: 3 };

/** Opening: it bends from flat into shape, stepping in from `zoom`, over `duration` s */
const INTRO = { duration: 1.4, zoom: 0.92 };

/** A cover's layer in the texture: its width from the card's on-screen width × `scale` (the lens magnifies the edges), in px */
const LAYER = { scale: 1.6, min: 256, max: 512 };

/** Pixels a press has to travel before it counts as a drag rather than a click */
const DRAG_THRESHOLD = 6;

/** Covers that go into the texture in one frame — its mipmaps are made again after each upload */
const UPLOADS_PER_FRAME = 2;

const STILL = new Vector2();

/** A number as a GLSL float literal — GLSL ES 3.00 never turns an int into a float by itself */
const float = (value) => (Number.isInteger(value) ? `${value}.0` : `${value}`);

const vertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/*
 * Every pixel, back through the lens to the flat grid (CSS px from the screen's middle, y down),
 * then: the lines, the card of its cell and its project's cover, and the shade. See-through between
 * them — the page's night haze shows (premultiplied alpha). The covers are sampled outside any
 * branch, so their mipmaps see unbroken derivatives inside each card.
 */
const fragmentShader = (count) => /* glsl */ `
  precision highp float;
  precision highp sampler2DArray;

  #define COUNT ${count}
  #define COLUMNS ${float(COLUMNS)}

  uniform sampler2DArray uCovers;
  uniform float uReady[COUNT];
  uniform vec2 uViewport;
  uniform float uBend;
  uniform float uZoom;
  uniform vec2 uOffset;
  uniform vec2 uPitch;
  uniform vec2 uCard;
  uniform float uRadius;
  uniform vec2 uHover;
  uniform float uLift;
  uniform vec2 uLeave;
  uniform float uLeaveLift;

  varying vec2 vUv;

  float roundBox(vec2 p, vec2 halfSize, float radius) {
    vec2 q = abs(p) - halfSize + radius;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
  }

  void main() {
    vec2 screen = vec2(vUv.x, 1.0 - vUv.y) * 2.0 - 1.0;
    vec2 plane = (${float(LENS.zoom)} + uBend * dot(screen, screen)) * screen * uViewport * 0.5 / uZoom;
    vec2 grid = plane - uOffset;

    // The lines: ${LINES.split} to a cell, the cells' edges among them
    vec2 along = grid / uPitch * ${float(LINES.split)} - ${float(LINES.split / 2)};
    vec2 toLine = abs(fract(along + 0.5) - 0.5) / fwidth(along);
    float line = 1.0 - min(min(toLine.x, toLine.y), 1.0);
    vec4 color = vec4(line * ${float(LINES.alpha)});

    // The card of this cell — larger while it's the one under the pointer, or the one it just left
    vec2 cell = floor(grid / uPitch + 0.5);
    vec2 local = grid - cell * uPitch;
    float lift = uLift * (1.0 - step(0.5, distance(cell, uHover)))
      + uLeaveLift * (1.0 - step(0.5, distance(cell, uLeave)));
    vec2 halfSize = uCard * 0.5 * (1.0 + ${float(LIFT.scale)} * lift);
    float d = roundBox(local, halfSize, uRadius);
    float aa = fwidth(d);
    float inside = 1.0 - smoothstep(-aa, aa, d);

    // Its project's cover (object-fit is the cover's own 3:4) — a faint white card until it's in —
    // with its hairline edge, laid over the lines
    float index = mod(cell.x + COLUMNS * cell.y, float(COUNT));
    vec3 cover = texture(uCovers, vec3(local / (halfSize * 2.0) + 0.5, index)).rgb;
    vec4 card = mix(vec4(${float(PLACEHOLDER)}), vec4(cover, 1.0), uReady[int(index + 0.5)]);
    float edge = ${float(EDGE.strength)} * smoothstep(-2.0 * aa, -aa, d);
    card = card * (1.0 - edge) + vec4(edge);
    color = mix(color, card, inside);

    // The corners fall into shadow, and the top darkens: black laid over it all
    float shade = smoothstep(${float(SHADE.inner)}, ${float(SHADE.outer)}, length(vUv - 0.5)) * ${float(SHADE.strength)};
    shade = max(shade, (1.0 - smoothstep(0.0, ${float(SHADE.top)}, 1.0 - vUv.y)) * ${float(SHADE.topStrength)});
    gl_FragColor = color * (1.0 - shade) + vec4(0.0, 0.0, 0.0, shade);
  }
`;

/** A CSS length in px: rem or px */
function toPx(value, rem) {
  const number = parseFloat(value);
  return value.trim().endsWith("rem") ? number * rem : number;
}

/** Eases `current` toward `target` at `rate` per second (Infinity: at once); whether it moved */
function approach(current, target, rate, seconds) {
  const dx = target.x - current.x;
  const dy = target.y - current.y;
  if (!dx && !dy) return false;
  if (rate === Infinity || (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01)) {
    current.copy(target);
    return true;
  }
  const step = 1 - Math.exp(-rate * seconds);
  current.x += dx * step;
  current.y += dy * step;
  return true;
}

class WorkGrid {
  /** Where the grid is — its offset from the screen's middle, CSS px, y down — and where it's heading */
  offset = new Vector2();
  target = new Vector2();
  /** Its speed after a throw, px/s */
  velocity = new Vector2();
  /** The pointer's nudge, and where it's heading */
  nudge = new Vector2();
  nudgeTarget = new Vector2();
  /** How much of the lens's bend it has (the intro) and its zoom (the intro, then the press) */
  view = { bend: 0, zoom: INTRO.zoom };
  /** The card under the pointer (or focused from the keyboard): { cell, index }, and how far it has lifted */
  hovered = null;
  lift = 0;
  /** The card it just left, settling back: { cell, lift } */
  leaving = null;
  /** A project focused from the keyboard */
  focused = null;
  /** The pointer over the canvas, CSS px — null while it's away */
  pointer = null;
  drag = null;
  dirty = true;
  disposed = false;
  /** Covers decoded and waiting to go into the texture, a few a frame */
  pending = [];
  /** Racing on as the page leaves (rush): the hand and the keyboard let go of */
  rushing = false;

  constructor(host, { covers, onHover, onOpen }) {
    this.host = host;
    this.covers = covers;
    this.count = covers.length;
    this.onHover = onHover;
    this.onOpen = onOpen;
    this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    // Throws without WebGL 2 — createWorkGrid() catches it. See-through: the page's backdrop shows
    this.renderer = new WebGLRenderer({ alpha: true, antialias: false, powerPreference: "high-performance" });
    this.renderer.setClearColor(0x000000, 0);
    const canvas = this.renderer.domElement;
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
    host.append(canvas);

    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const styles = getComputedStyle(host);
    const tile = toPx(styles.getPropertyValue("--spacing-work-tile"), rem) || 12.35 * rem;

    // A layer per cover, sized for the card on this screen; the covers are drawn into it through a canvas
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(Math.min(LAYER.max, Math.max(LAYER.min, tile * LAYER.scale * ratio)) / 16) * 16;
    this.layer = { width, height: Math.round(width * CARD_RATIO) };
    this.scratch = document.createElement("canvas");
    this.scratch.width = this.layer.width;
    this.scratch.height = this.layer.height;
    this.context = this.scratch.getContext("2d", { willReadFrequently: true });
    this.context.imageSmoothingQuality = "high";

    const { width: w, height: h } = this.layer;
    this.texture = new DataArrayTexture(new Uint8Array(w * h * 4 * this.count), w, h, this.count);
    // The covers' own sRGB values, as the page's CSS shows them
    this.texture.colorSpace = NoColorSpace;
    this.texture.minFilter = LinearMipmapLinearFilter;
    this.texture.magFilter = LinearFilter;
    this.texture.generateMipmaps = true;
    this.texture.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    this.texture.needsUpdate = true;
    this.ready = covers.map(() => ({ value: 0 }));

    this.uniforms = {
      uCovers: { value: this.texture },
      uReady: { value: covers.map(() => 0) },
      uViewport: { value: new Vector2(1, 1) },
      uBend: { value: 0 },
      uZoom: { value: 1 },
      uOffset: { value: new Vector2() },
      uPitch: { value: new Vector2(1, 1) },
      uCard: { value: new Vector2(1, 1) },
      uRadius: { value: 0 },
      uHover: { value: new Vector2(1e6, 1e6) },
      uLift: { value: 0 },
      uLeave: { value: new Vector2(1e6, 1e6) },
      uLeaveLift: { value: 0 },
    };

    this.scene = new Scene();
    this.camera = new OrthographicCamera();
    this.geometry = new PlaneGeometry(2, 2);
    this.material = new ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader,
      fragmentShader: fragmentShader(this.count),
      depthTest: false,
      depthWrite: false,
    });
    const quad = new Mesh(this.geometry, this.material);
    quad.frustumCulled = false;
    this.scene.add(quad);

    this.tick = this.tick.bind(this);
    this.listen();
    this.resize();
    // The middle row opens on the first projects, the screen's middle between the second and third
    this.offset.set(-1.5 * this.pitch.x, 0);
    this.target.copy(this.offset);
    // Its shader built and its texture allocated now, not on the frame it first shows
    this.renderer.compile(this.scene, this.camera);
    this.renderer.initTexture(this.texture);
    this.intro();
    this.load();
    gsap.ticker.add(this.tick);

    // Looking at it from the console while building: window.__workGrid
    if (process.env.NODE_ENV === "development") window.__workGrid = this;
  }

  listen() {
    const { host } = this;
    this.onDown = (event) => {
      if (event.button !== 0 || this.drag || this.rushing) return;
      const point = this.local(event);
      this.drag = { id: event.pointerId, start: point, last: point, moved: false, samples: [] };
      // Caught where it is: a throw or a glide stops under the hand
      this.velocity.set(0, 0);
      this.target.copy(this.offset);
      this.press(true);
    };
    this.onMove = (event) => {
      if (this.rushing) return;
      const point = this.local(event);
      // The nudge and the hover are the mouse's (and a pen's) — a finger has no hover
      if (event.pointerType !== "touch") {
        this.pointer = point;
        this.nudgeTarget.set(
          (point.x / this.size.x - 0.5) * this.size.x * PARALLAX.amount,
          (point.y / this.size.y - 0.5) * this.size.y * PARALLAX.amount,
        );
        if (this.focused === null) this.hoverDirty = true;
      }
      const { drag } = this;
      if (!drag || event.pointerId !== drag.id) return;
      if (!drag.moved) {
        if (Math.hypot(point.x - drag.start.x, point.y - drag.start.y) < DRAG_THRESHOLD) return;
        drag.moved = true;
        host.setPointerCapture(drag.id);
        host.style.cursor = "grabbing";
        this.setHover(null);
      }
      // The point of the grid that was grabbed stays under the pointer, wherever on the lens it is
      const [fromX, fromY] = this.flatAt(drag.last.x, drag.last.y);
      const [toX, toY] = this.flatAt(point.x, point.y);
      this.target.x += toX - fromX;
      this.target.y += toY - fromY;
      drag.last = point;
      // The last tenth of a second of it, for its speed when let go
      drag.samples.push([event.timeStamp, this.target.x, this.target.y]);
      while (drag.samples.length > 2 && event.timeStamp - drag.samples[0][0] > 100) drag.samples.shift();
    };
    this.onUp = (event) => {
      const { drag } = this;
      if (!drag || event.pointerId !== drag.id) return;
      this.drag = null;
      this.press(false);
      host.style.cursor = "";
      if (drag.moved) {
        // Carries on with the pointer's speed — none if it rested before letting go
        const first = drag.samples[0];
        const last = drag.samples.at(-1);
        if (last && event.timeStamp - last[0] < 80 && last[0] > first[0] && !this.reducedMotion.matches) {
          const seconds = (last[0] - first[0]) / 1000;
          this.velocity.set((last[1] - first[1]) / seconds, (last[2] - first[2]) / seconds).clampLength(0, THROW.max);
        }
        this.hoverDirty = true;
        return;
      }
      // A press that didn't travel: a click, which opens the card under it
      if (event.type !== "pointerup") return;
      const point = this.local(event);
      const hit = this.cardAt(point.x, point.y);
      if (hit) this.onOpen(hit.index);
    };
    this.onLeave = (event) => {
      if (event.pointerType === "touch") return;
      this.pointer = null;
      this.nudgeTarget.set(0, 0);
      if (this.focused === null) this.setHover(null);
    };
    this.onWheel = (event) => {
      event.preventDefault();
      if (this.rushing) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? this.size.y : 1;
      let dx = event.deltaX * unit;
      let dy = event.deltaY * unit;
      // Shift turns a mouse wheel sideways
      if (event.shiftKey && !dx) [dx, dy] = [dy, 0];
      this.velocity.set(0, 0);
      this.target.x -= dx;
      this.target.y -= dy;
    };

    host.addEventListener("pointerdown", this.onDown);
    host.addEventListener("pointermove", this.onMove);
    host.addEventListener("pointerup", this.onUp);
    host.addEventListener("pointercancel", this.onUp);
    host.addEventListener("pointerleave", this.onLeave);
    host.addEventListener("wheel", this.onWheel, { passive: false });

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(host);
  }

  /** A pointer event's place over the canvas, CSS px */
  local(event) {
    const box = this.host.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  }

  resize() {
    const width = this.host.clientWidth;
    const height = this.host.clientHeight;
    if (!width || !height) return;
    this.size = new Vector2(width, height);

    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const styles = getComputedStyle(this.host);
    const tile = toPx(styles.getPropertyValue("--spacing-work-tile"), rem) || 12.35 * rem;
    const gap = toPx(styles.getPropertyValue("--spacing-work-gap"), rem) || 7.25 * rem;
    this.card = new Vector2(tile, tile * CARD_RATIO);
    this.pitch = new Vector2(tile + gap, tile * CARD_RATIO + gap);

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);
    this.uniforms.uViewport.value.copy(this.size);
    this.uniforms.uCard.value.copy(this.card);
    this.uniforms.uPitch.value.copy(this.pitch);
    this.uniforms.uRadius.value = EDGE.radius * rem;

    this.dirty = true;
    this.hoverDirty = true;
  }

  /** The lens's bend for this screen, as far into the intro as it is */
  bend() {
    return LENS.bend * Math.min(this.size.x / this.size.y, LENS.maxAspect) * this.view.bend;
  }

  /** The point of the flat grid (CSS px from the screen's middle, y down) a point of the canvas shows */
  flatAt(x, y) {
    const mx = (x / this.size.x) * 2 - 1;
    const my = (y / this.size.y) * 2 - 1;
    const scale = (LENS.zoom + this.bend() * (mx * mx + my * my)) / this.view.zoom;
    return [scale * mx * this.size.x * 0.5, scale * my * this.size.y * 0.5];
  }

  /** Where on the canvas a point of the flat grid shows: back through the lens, by Newton's method */
  screenAt(x, y) {
    const ux = (x * this.view.zoom) / (this.size.x * 0.5);
    const uy = (y * this.view.zoom) / (this.size.y * 0.5);
    const u = Math.hypot(ux, uy);
    const bend = this.bend();
    let r = u / LENS.zoom;
    for (let i = 0; i < 6; i++) r -= ((LENS.zoom + bend * r * r) * r - u) / (LENS.zoom + 3 * bend * r * r);
    const scale = u ? r / u : 1 / LENS.zoom;
    return [(ux * scale + 1) * this.size.x * 0.5, (uy * scale + 1) * this.size.y * 0.5];
  }

  /** The project cell (x, y) shows */
  indexAt(x, y) {
    return (((x + COLUMNS * y) % this.count) + this.count) % this.count;
  }

  /** The card under a point of the canvas, as { cell, index } — or null over a gap */
  cardAt(x, y) {
    const [fx, fy] = this.flatAt(x, y);
    const gx = fx - this.offset.x - this.nudge.x;
    const gy = fy - this.offset.y - this.nudge.y;
    const cx = Math.floor(gx / this.pitch.x + 0.5);
    const cy = Math.floor(gy / this.pitch.y + 0.5);
    const lifted = this.hovered?.cell.x === cx && this.hovered?.cell.y === cy;
    const grow = 1 + (lifted ? LIFT.scale * this.lift : 0);
    if (Math.abs(gx - cx * this.pitch.x) > (this.card.x / 2) * grow) return null;
    if (Math.abs(gy - cy * this.pitch.y) > (this.card.y / 2) * grow) return null;
    return { cell: new Vector2(cx, cy), index: this.indexAt(cx, cy) };
  }

  /** The card that lifts — the one it leaves settling back — telling the page, unless `quiet` (a focus it asked for) */
  setHover(hit, quiet = false) {
    const same = hit && this.hovered && hit.cell.equals(this.hovered.cell);
    if (same || (!hit && !this.hovered)) return;
    if (this.hovered) {
      this.leaving = { cell: this.hovered.cell, lift: this.lift };
      this.uniforms.uLeave.value.copy(this.hovered.cell);
    }
    this.hovered = hit;
    this.lift = 0;
    this.uniforms.uHover.value.set(hit ? hit.cell.x : 1e6, hit ? hit.cell.y : 1e6);
    if (!this.drag) this.host.style.cursor = hit ? "pointer" : "";
    if (!quiet) this.onHover(hit ? hit.index : null);
    this.dirty = true;
  }

  /** Held, it eases back a step (PRESS); let go, it comes back */
  press(down) {
    gsap.to(this.view, {
      zoom: down ? PRESS.zoom : 1,
      duration: this.reducedMotion.matches ? 0 : PRESS.duration,
      ease: "power3.out",
      overwrite: "auto",
      onUpdate: () => {
        this.dirty = true;
        this.hoverDirty = true;
      },
    });
  }

  /** Opening: flat to bent, stepping in */
  intro() {
    gsap.to(this.view, {
      bend: 1,
      zoom: 1,
      duration: this.reducedMotion.matches ? 0 : INTRO.duration,
      ease: "power2.out",
      onUpdate: () => {
        this.dirty = true;
      },
    });
  }

  /**
   * Leaving for a project's page: it races on up the screen, speeding up to `speed` px a second over
   * `duration` s, nothing lifted — then, let go of, slows as a throw does (THROW) while the cut comes
   * up over it. Resolves at full speed
   */
  rush({ speed, duration }) {
    this.rushing = true;
    this.focused = null;
    this.setHover(null);
    this.target.copy(this.offset);
    const push = { value: 0 };
    return new Promise((resolve) => {
      gsap.to(push, {
        value: 1,
        duration: this.reducedMotion.matches ? 0 : duration,
        ease: "power2.in",
        onUpdate: () => this.velocity.set(0, -speed * push.value),
        onComplete: resolve,
      });
    });
  }

  /**
   * A project focused from the keyboard: the nearest card of it glides to the middle and lifts; null
   * lets it go. Its label's place on the canvas once it's there — under the card — is returned.
   */
  focus(index) {
    if (this.rushing) return null;
    this.focused = index;
    if (index === null) {
      this.setHover(null, true);
      this.hoverDirty = true;
      return null;
    }
    // The grid's point at the middle of the screen, in cells, and the nearest card of the project
    const cx = (-this.offset.x - this.nudge.x) / this.pitch.x;
    const cy = (-this.offset.y - this.nudge.y) / this.pitch.y;
    let best = null;
    for (let y = Math.round(cy) - 4; y <= Math.round(cy) + 4; y++) {
      const first = index - COLUMNS * y;
      const x = first + this.count * Math.round((cx - first) / this.count);
      const distance = Math.hypot((x - cx) * this.pitch.x, (y - cy) * this.pitch.y);
      if (!best || distance < best.distance) best = { cell: new Vector2(x, y), distance };
    }
    this.velocity.set(0, 0);
    this.target.set(-best.cell.x * this.pitch.x - this.nudge.x, -best.cell.y * this.pitch.y - this.nudge.y);
    this.setHover({ cell: best.cell, index }, true);
    const [x, y] = this.screenAt(0, (this.card.y / 2) * (1 + LIFT.scale));
    return { x, y };
  }

  /** The covers, as they come: each one drawn into its layer, a few a frame */
  load() {
    this.covers.forEach((src, index) => {
      const image = new Image();
      image.decoding = "async";
      image.src = src;
      image
        .decode()
        .then(() => {
          if (!this.disposed) this.pending.push({ index, image });
        })
        .catch(() => {});
    });
  }

  upload() {
    const batch = this.pending.splice(0, UPLOADS_PER_FRAME);
    if (!batch.length) return;
    const { width, height } = this.layer;
    batch.forEach(({ index, image }) => {
      this.context.drawImage(image, 0, 0, width, height);
      this.texture.image.data.set(this.context.getImageData(0, 0, width, height).data, index * width * height * 4);
      this.texture.addLayerUpdate(index);
      gsap.to(this.ready[index], {
        value: 1,
        duration: this.reducedMotion.matches ? 0 : 0.6,
        ease: "power2.out",
        onUpdate: () => {
          this.dirty = true;
        },
      });
    });
    this.texture.needsUpdate = true;
  }

  /** Far out, it's brought back by a whole number of the layout's repeats — nothing on screen changes */
  wrap() {
    if (this.drag) return;
    const spanX = this.count * this.pitch.x;
    const spanY = this.count * this.pitch.y;
    const shiftX = Math.round(this.offset.x / spanX) * spanX;
    const shiftY = Math.round(this.offset.y / spanY) * spanY;
    if (!shiftX && !shiftY) return;
    this.offset.x -= shiftX;
    this.offset.y -= shiftY;
    this.target.x -= shiftX;
    this.target.y -= shiftY;
    // The lifted cards keep their place: their cells move the other way, by whole cells
    const cells = new Vector2(Math.round(shiftX / this.pitch.x), Math.round(shiftY / this.pitch.y));
    if (this.hovered) {
      this.hovered = { ...this.hovered, cell: this.hovered.cell.clone().add(cells) };
      this.uniforms.uHover.value.copy(this.hovered.cell);
    }
    if (this.leaving) {
      this.leaving.cell = this.leaving.cell.clone().add(cells);
      this.uniforms.uLeave.value.copy(this.leaving.cell);
    }
  }

  tick(_time, deltaTime) {
    if (this.disposed || !this.size) return;
    const seconds = Math.min(deltaTime / 1000, 0.1);
    const calm = this.reducedMotion.matches;
    this.upload();

    // A throw carries on, slowing
    if (!this.drag && (this.velocity.x || this.velocity.y)) {
      this.target.addScaledVector(this.velocity, seconds);
      this.velocity.multiplyScalar(Math.exp(-THROW.friction * seconds));
      if (this.velocity.lengthSq() < 25) this.velocity.set(0, 0);
    }

    // It catches up with where it's heading, and with the pointer's nudge
    const moved = approach(this.offset, this.target, calm ? Infinity : this.drag ? FOLLOW.drag : FOLLOW.glide, seconds);
    const nudged = approach(this.nudge, calm ? STILL : this.nudgeTarget, PARALLAX.rate, seconds);
    if (moved || nudged) {
      this.wrap();
      this.hoverDirty = true;
    }

    // Moving under a still pointer changes the card beneath it
    if (this.hoverDirty && this.focused === null && !this.drag?.moved && !this.rushing) {
      this.hoverDirty = false;
      this.setHover(this.pointer ? this.cardAt(this.pointer.x, this.pointer.y) : null);
    }

    // The card under the pointer lifts; the one it left settles back
    const step = calm ? 1 : 1 - Math.exp(-LIFT.rate * seconds);
    const lifting = Boolean(this.hovered) && this.lift < 1;
    if (lifting) this.lift = this.lift + (1 - this.lift) * step > 0.998 ? 1 : this.lift + (1 - this.lift) * step;
    const settling = Boolean(this.leaving);
    if (settling) {
      this.leaving.lift *= 1 - step;
      if (this.leaving.lift < 0.002) this.leaving = null;
    }

    if (!moved && !nudged && !lifting && !settling && !this.dirty) return;
    this.dirty = false;
    this.render();
  }

  render() {
    const { uniforms } = this;
    uniforms.uOffset.value.set(this.offset.x + this.nudge.x, this.offset.y + this.nudge.y);
    uniforms.uBend.value = this.bend();
    uniforms.uZoom.value = this.view.zoom;
    uniforms.uLift.value = this.lift;
    uniforms.uLeaveLift.value = this.leaving?.lift ?? 0;
    this.ready.forEach((ready, index) => {
      uniforms.uReady.value[index] = ready.value;
    });
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    gsap.ticker.remove(this.tick);
    gsap.killTweensOf(this.view);
    this.ready.forEach((ready) => gsap.killTweensOf(ready));
    const { host } = this;
    host.removeEventListener("pointerdown", this.onDown);
    host.removeEventListener("pointermove", this.onMove);
    host.removeEventListener("pointerup", this.onUp);
    host.removeEventListener("pointercancel", this.onUp);
    host.removeEventListener("pointerleave", this.onLeave);
    host.removeEventListener("wheel", this.onWheel);
    host.style.cursor = "";
    this.resizeObserver.disconnect();

    this.texture.dispose();
    this.material.dispose();
    this.geometry.dispose();
    this.renderer.dispose();
    // Free the GPU context now rather than whenever the browser gets to it
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
    if (window.__workGrid === this) window.__workGrid = undefined;
  }
}

/**
 * Starts the Work grid in `host` (an element over the whole stage, which takes the drags, clicks and
 * scrolls); `covers` are the projects' 3:4 covers' URLs in the order of src/data/projects.js,
 * `onHover(index | null)` hears which project the pointer is over, `onOpen(index)` that one was
 * clicked. Returns null without WebGL 2.
 */
export function createWorkGrid(host, options) {
  try {
    return new WorkGrid(host, options);
  } catch (error) {
    console.warn("The Work grid could not start:", error);
    return null;
  }
}
