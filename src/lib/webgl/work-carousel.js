/*
 * Selected work's curve of cards (WebsitesWork), drawn by WebGL. Each project's cover stands on a
 * curve round the viewer, as wide as --perspective-work and seen from its middle. The front card is
 * bright and edged in white; the rest take on the brand blue as they go, each with its glow and its
 * reflection on the floor — one shader, drawn only while something moves.
 *
 * It drifts round on its own, like the client logos (ClientMarquee): faster the faster the page
 * scrolls, round the other way while scrolling up — and on that way once the page stops (DRIFT). It
 * turns on a spring: dragged, it trails the pointer by a hair, and when let go carries on with the
 * pointer's speed before drifting on. A click brings a card round, and the arrow keys step — the
 * drift holds while it's dragged or has keyboard focus. With reduced motion it doesn't drift, and
 * every move is a jump.
 *
 * Phones (under md, the designer's phone frame 2026-12-18): the same ring zoomed, the card in focus
 * the screen less 90px (the tokens size it), at rest — no drift. A swipe turns it by one card (it
 * follows the finger, then glides on in 500 ms, easing out), a tap on a neighbour brings it round
 * the same way; with reduced motion the ring doesn't turn, the cards change with a crossfade.
 */
import {
  DoubleSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  MathUtils,
  Mesh,
  NoColorSpace,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  ShaderMaterial,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { gsap, ScrollTrigger } from "@/lib/gsap";

/** A card's height to its width */
const CARD_RATIO = 10 / 16;

/** Room between neighbouring cards along the curve, in rem */
const GAP = 2;

/** Rounded corners, in rem */
const RADIUS = 0.75;

/** The glow round a card, as a box-shadow: its blur and how far inside the card it starts (rem), and its strength */
const GLOW = { blur: 2.5, inset: 0.5, strength: 0.7 };

/** The floor: its gap under a card (rem), how far up the card its reflection reaches and how bright it starts */
const FLOOR = { gap: 0.75, reach: 0.38, strength: 0.22 };

/** How much of the brand blue a card a step or more from the front takes on */
const TINT = 0.85;

/** Cards this far from the front (in cards) are still shown; they fade out over the next half */
const SHOWN = 2.5;

/** Pixels a press has to travel before it counts as a drag rather than a click */
const DRAG_THRESHOLD = 6;

/** The spring it turns on (stiffness; always critically damped): firm under the pointer, softer settling */
const SPRING = { drag: 260, settle: 70 };

/** The spring's time step, seconds — small enough to stay steady at its stiffest */
const SPRING_STEP = 1 / 240;

/** Let go: seconds of the pointer's speed it carries on for, and the most cards that can throw it */
const THROW = { time: 0.22, cards: 3 };

/**
 * The drift: `speed` cards a second while the page is still; scrolling adds one more speed for every
 * `boost` px/s, as the client logos' marquee does
 */
const DRIFT = { speed: 0.35, boost: 200 };

/** Phones: a swipe's glide onto the next card (s), and how far a finger travels (px) before letting go turns it */
const GLIDE = { duration: 0.5, swipe: 30 };

/** Reduced motion on phones: the crossfade between one card and the next (s) */
const CROSSFADE = 0.3;

/** The desktop card's width in rem: the sizes above are set against it, so the ring zooms with the card on phones */
const DESIGN_CARD = 21;

/** Its place from the front, the short way round the loop of `count`: −count/2 … count/2 */
const around = (offset, count) => ((((offset + count / 2) % count) + count) % count) - count / 2;

const vertexShader = /* glsl */ `
  varying vec2 vLocal;

  void main() {
    vLocal = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/*
 * A card in px, centred: the cover (object-fit: cover), CSS's "color" blend toward the brand blue
 * as it leaves the front, a 1px edge, and outside it the glow; or, under it, its reflection fading
 * up from the floor. Colours are the page's sRGB values, as CSS blends them; out premultiplied.
 */
const fragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uCover;
  uniform float uReady;
  uniform vec3 uPlaceholder;
  uniform vec2 uSize;
  uniform float uRadius;
  uniform float uTint;
  uniform vec3 uBrand;
  uniform vec3 uEdge;
  uniform vec3 uGlow;
  uniform vec3 uGlowShape;
  uniform float uOpacity;
  uniform float uFloor;
  uniform vec2 uFloorFade;

  varying vec2 vLocal;

  float roundBox(vec2 p, vec2 halfSize, float radius) {
    vec2 q = abs(p) - halfSize + radius;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
  }

  float lum(vec3 c) {
    return dot(c, vec3(0.3, 0.59, 0.11));
  }

  vec3 clipColor(vec3 c) {
    float l = lum(c);
    float low = min(min(c.r, c.g), c.b);
    float high = max(max(c.r, c.g), c.b);
    if (low < 0.0) c = l + (c - l) * l / (l - low);
    if (high > 1.0) c = l + (c - l) * (1.0 - l) / (high - l);
    return c;
  }

  // Abramowitz and Stegun 7.1.26
  float erf(float x) {
    float t = 1.0 / (1.0 + 0.3275911 * abs(x));
    float y = 1.0 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * exp(-x * x);
    return sign(x) * y;
  }

  void main() {
    float d = roundBox(vLocal, uSize * 0.5, uRadius);
    float aa = fwidth(d);
    float inside = 1.0 - smoothstep(-aa, aa, d);

    vec3 image = mix(uPlaceholder, texture2D(uMap, vLocal / uSize * uCover + 0.5).rgb, uReady);
    vec3 color = mix(image, clipColor(uBrand + (lum(image) - lum(uBrand))), uTint * ${TINT});
    color = mix(color, uEdge, smoothstep(-1.0 - aa, -1.0 + aa, d));

    vec4 result;
    if (uFloor > 0.5) {
      // Upside down under the card: brightest at the floor, gone uFloorFade.x of the way up
      float fromTop = 0.5 - vLocal.y / uSize.y;
      float fade = uFloorFade.y * clamp((fromTop - 1.0 + uFloorFade.x) / uFloorFade.x, 0.0, 1.0);
      result = vec4(color, 1.0) * inside * fade;
    } else {
      // A box-shadow: the card inset by uGlowShape.y, blurred with sigma uGlowShape.x
      float glow = uGlowShape.z * 0.5 * (1.0 - erf((d + uGlowShape.y) / (uGlowShape.x * 1.4142136)));
      result = vec4(color, 1.0) * inside + vec4(uGlow, 1.0) * glow * (1.0 - inside);
    }
    gl_FragColor = result * uOpacity;
  }
`;

function readHex(element, property) {
  const hex = getComputedStyle(element).getPropertyValue(property).trim().replace(/^#/, "");
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
  if (!/^[\da-f]{6}$/i.test(full)) return null;
  const value = parseInt(full, 16);
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

/** A length token's size in px, calc() and all, as the page resolves it: measured on a probe in `host` */
function measure(host, property) {
  const probe = document.createElement("div");
  probe.style.cssText = `position:absolute;visibility:hidden;height:0;width:var(${property})`;
  host.append(probe);
  const width = probe.getBoundingClientRect().width;
  probe.remove();
  return width;
}

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

/** sRGB (0–1) → Oklab, and back: colours mixed as color-mix(in oklab, …) mixes them */
function toOklab(rgb) {
  const [r, g, b] = rgb.map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function fromOklab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((c) => MathUtils.clamp(toSrgb(c), 0, 1));
}

const mixLab = (from, to, amount) => from.map((value, i) => value + (to[i] - value) * amount);

class WorkCarousel {
  /** Where it is and where it's heading, in cards from the first (fractional while it moves); its speed in cards a second */
  position = 0;
  target = 0;
  velocity = 0;
  front = 0;
  /** The drift's speed and way round, the scroll's doing: 1 at rest, −1 after scrolling up, more while scrolling */
  drift = { scale: 1 };
  visible = false;
  focused = false;
  /** Phones: gliding onto a card (a tween drives `position`) */
  gliding = false;
  drag = null;
  dirty = true;
  disposed = false;
  /** Covers decoded and waiting to go up to the GPU, one a frame */
  pending = [];

  constructor(host, { track, covers, onFront }) {
    this.host = host;
    this.track = track;
    this.covers = covers;
    this.onFront = onFront;
    this.count = covers.length;
    this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    this.wide = window.matchMedia("(min-width: 48rem)");

    // Throws without WebGL 2 — createWorkCarousel() catches it
    this.renderer = new WebGLRenderer({ alpha: true, antialias: false, powerPreference: "high-performance" });
    this.renderer.setClearColor(0x000000, 0);
    const canvas = this.renderer.domElement;
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
    host.append(canvas);
    this.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    this.scene = new Scene();
    this.camera = new PerspectiveCamera();
    this.raycaster = new Raycaster();
    this.pointer = new Vector2();

    const paper = readHex(host, "--color-paper") ?? [1, 1, 1];
    const brand = readHex(host, "--color-brand") ?? [0, 0.067, 0.816];
    this.lab = { paper: toOklab(paper), brand: toOklab(brand) };

    // Sizes, set in resize()
    this.uniforms = {
      uSize: { value: new Vector2(1, 1) },
      uRadius: { value: 0 },
      uGlowShape: { value: new Vector3(1, 0, GLOW.strength) },
    };

    this.cards = covers.map((_, index) => {
      // The card and its reflection share all but uFloor
      const uniforms = {
        ...this.uniforms,
        uMap: { value: null },
        uCover: { value: new Vector2(1, 1) },
        uReady: { value: 0 },
        uPlaceholder: { value: readHex(host, "--color-night") ?? [0, 0, 0] },
        uTint: { value: 0 },
        uBrand: { value: brand },
        uEdge: { value: [1, 1, 1] },
        uGlow: { value: [1, 1, 1] },
        uOpacity: { value: 1 },
        uFloor: { value: 0 },
        uFloorFade: { value: new Vector2(FLOOR.reach, FLOOR.strength) },
      };
      const material = (floor) =>
        new ShaderMaterial({
          uniforms: { ...uniforms, uFloor: { value: floor ? 1 : 0 } },
          vertexShader,
          fragmentShader,
          transparent: true,
          premultipliedAlpha: true,
          depthTest: false,
          depthWrite: false,
          side: DoubleSide,
        });
      const card = new Mesh(undefined, material(false));
      const floor = new Mesh(undefined, material(true));
      // Upside down under the card
      floor.scale.y = -1;
      card.userData.index = index;
      this.scene.add(floor, card);
      return { card, floor, uniforms, texture: null };
    });

    this.tick = this.tick.bind(this);
    this.listen();
    this.resize();
    // Its shader built now, while the section's still far off, not on the frame it first shows
    this.renderer.compile(this.scene, this.camera);
    gsap.ticker.add(this.tick);
  }

  listen() {
    const { track } = this;
    this.onDown = (event) => {
      if (event.button !== 0 || this.drag) return;
      // Caught mid-glide: held where it is
      if (this.gliding) {
        gsap.killTweensOf(this);
        this.gliding = false;
        this.target = this.position;
      }
      this.drag = { id: event.pointerId, x: event.clientX, target: this.target, moved: false, samples: [] };
    };
    this.onMove = (event) => {
      const { drag } = this;
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x;
      if (!drag.moved) {
        if (Math.abs(dx) < DRAG_THRESHOLD) return;
        drag.moved = true;
        track.setPointerCapture(drag.id);
      }
      if (this.phone) {
        // Follows the finger, at most a card either way; with reduced motion it holds still till let go
        const base = Math.round(drag.target);
        if (!this.reducedMotion.matches) {
          this.target = MathUtils.clamp(drag.target - dx / this.spacing, base - 1, base + 1);
        }
        return;
      }
      this.target = drag.target - dx / this.spacing;
      // The last tenth of a second of it, for its speed when let go
      drag.samples.push([event.timeStamp, event.clientX]);
      while (drag.samples.length > 2 && event.timeStamp - drag.samples[0][0] > 100) drag.samples.shift();
    };
    this.onUp = (event) => {
      const { drag } = this;
      if (!drag || event.pointerId !== drag.id) return;
      this.drag = null;
      if (this.phone) {
        const base = Math.round(drag.target);
        if (drag.moved) {
          // A swipe turns it a card on, the way the finger went
          const dx = event.clientX - drag.x;
          const swiped = event.type === "pointerup" && Math.abs(dx) >= GLIDE.swipe;
          this.glide(swiped ? base - Math.sign(dx) : base);
          return;
        }
        // A tap on a neighbour brings it round (the card in focus has no case study to open yet)
        const index = event.type === "pointerup" ? this.cardAt(event.clientX, event.clientY) : null;
        if (index !== null && index !== this.front) this.glide(base + around(index - base, this.count));
        else if (base !== this.position) this.glide(base);
        return;
      }
      if (drag.moved) {
        // Carries on with the pointer's speed (none if it rested before letting go), onto a card
        const first = drag.samples[0];
        const last = drag.samples.at(-1);
        const moving = last && event.timeStamp - last[0] < 80 && last[0] > first[0];
        const speed = moving ? -(last[1] - first[1]) / this.spacing / ((last[0] - first[0]) / 1000) : 0;
        this.target = Math.round(this.target + MathUtils.clamp(speed * THROW.time, -THROW.cards, THROW.cards));
        return;
      }
      // A press that didn't travel: a click, which brings the card under it round
      if (event.type === "pointerup") {
        const index = this.cardAt(event.clientX, event.clientY);
        if (index !== null) this.goTo(index);
      }
    };
    this.onKey = (event) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      const steps = event.key === "ArrowRight" ? 1 : -1;
      if (this.phone) this.glide(Math.round(this.target) + steps);
      else this.goBy(steps);
    };
    // Focused from the keyboard, it holds still for the arrow keys
    this.onFocus = () => {
      this.focused = track.matches(":focus-visible");
    };
    this.onBlur = () => {
      this.focused = false;
    };

    track.addEventListener("pointerdown", this.onDown);
    track.addEventListener("pointermove", this.onMove);
    track.addEventListener("pointerup", this.onUp);
    track.addEventListener("pointercancel", this.onUp);
    track.addEventListener("keydown", this.onKey);
    track.addEventListener("focus", this.onFocus);
    track.addEventListener("blur", this.onBlur);

    // The scroll drives the drift as it does the client logos': faster with its speed, round its
    // way — easing back to the plain speed, still that way round, once it stops
    let direction = 1;
    this.scroll = ScrollTrigger.create({
      trigger: document.documentElement,
      start: 0,
      end: "max",
      onUpdate: (self) => {
        direction = self.direction === 1 ? 1 : -1;
        const speed = Math.abs(self.getVelocity());
        gsap.to(this.drift, {
          scale: direction * (1 + speed / DRIFT.boost),
          duration: 0.25,
          ease: "power2.out",
          overwrite: true,
        });
        window.clearTimeout(this.settle);
        this.settle = window.setTimeout(() => {
          gsap.to(this.drift, { scale: direction, duration: 0.7, ease: "power2.out", overwrite: true });
        }, 50);
      },
    });

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.host);
    this.resizeObserver.observe(track);

    // Drawn and drifting only while on screen. A busy moment can bring several changes at once,
    // oldest first: the last is where it is now
    this.visibility = new IntersectionObserver((entries) => {
      this.visible = entries.at(-1).isIntersecting;
      this.dirty = true;
    });
    this.visibility.observe(this.host);
    // The covers start loading a screen before it comes in
    this.nearby = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        this.nearby.disconnect();
        this.load();
      },
      { rootMargin: "100% 0px" },
    );
    this.nearby.observe(this.host);
  }

  /**
   * The canvas over the whole section, the cards standing round the middle of the track: the
   * camera sits at the curve's centre, --perspective-work from the front card, seen face on at its
   * size in CSS px — as a CSS perspective of that length, its origin the track's centre, would.
   */
  resize() {
    const width = this.host.clientWidth;
    const height = this.host.clientHeight;
    if (!width || !height) return;
    const box = this.host.getBoundingClientRect();
    const trackBox = this.track.getBoundingClientRect();
    const x = trackBox.left + trackBox.width / 2 - box.left;
    const y = trackBox.top + trackBox.height / 2 - box.top;

    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    this.phone = !this.wide.matches;
    // Phones rest on a card: one caught between two by the drift (turned down from desktop) settles on the nearer
    if (this.phone && !this.drag && !this.gliding) this.target = Math.round(this.target);
    this.radius = measure(this.host, "--perspective-work") || 75 * rem;
    const cardWidth = measure(this.host, "--spacing-work-card") || DESIGN_CARD * rem;
    this.size = { width: cardWidth, height: cardWidth * CARD_RATIO };
    // The rem the ring's sizes are set in: the page's on desktop, zoomed with the card on phones
    const unit = cardWidth / DESIGN_CARD;
    // Neighbours a card's width and a gap apart along the curve
    this.spacing = cardWidth + GAP * unit;
    this.step = Math.atan(this.spacing / this.radius);
    this.floorY = -(this.size.height + FLOOR.gap * unit);

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);

    // Off centre: a view twice the larger reach from the track's centre either way, shown in part
    const fullWidth = 2 * Math.max(x, width - x);
    const fullHeight = 2 * Math.max(y, height - y);
    const { camera } = this;
    camera.fov = MathUtils.radToDeg(2 * Math.atan(fullHeight / 2 / this.radius));
    camera.aspect = fullWidth / fullHeight;
    camera.near = this.radius / 10;
    camera.far = this.radius * 4;
    camera.setViewOffset(fullWidth, fullHeight, fullWidth / 2 - x, fullHeight / 2 - y, width, height);
    camera.updateProjectionMatrix();

    // Each card's quad reaches past it, room for its glow
    const room = GLOW.blur * 1.25 * unit;
    this.geometry?.dispose();
    this.geometry = new PlaneGeometry(this.size.width + 2 * room, this.size.height + 2 * room);
    this.cards.forEach(({ card, floor }) => {
      card.geometry = this.geometry;
      floor.geometry = this.geometry;
    });
    this.uniforms.uSize.value.set(this.size.width, this.size.height);
    this.uniforms.uRadius.value = RADIUS * unit;
    this.uniforms.uGlowShape.value.set((GLOW.blur * unit) / 2, GLOW.inset * unit, GLOW.strength);

    this.dirty = true;
    if (this.visible) this.tick(0, 0);
  }

  /** The covers, the front card's neighbours first; each goes up to the GPU on a frame of its own */
  load() {
    const order = this.cards
      .map((_, index) => index)
      .sort(
        (a, b) => Math.abs(around(a - this.position, this.count)) - Math.abs(around(b - this.position, this.count)),
      );
    order.forEach((index) => {
      const image = new Image();
      image.decoding = "async";
      image.src = this.covers[index];
      image
        .decode()
        .then(() => {
          if (!this.disposed) this.pending.push({ index, image });
        })
        .catch(() => {});
    });
  }

  upload() {
    const next = this.pending.shift();
    if (!next) return;
    const { index, image } = next;
    const texture = new Texture(image);
    // The cover's own sRGB values, as the page's CSS reads them
    texture.colorSpace = NoColorSpace;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.magFilter = LinearFilter;
    texture.anisotropy = this.anisotropy;
    texture.needsUpdate = true;
    this.renderer.initTexture(texture);

    const entry = this.cards[index];
    entry.texture = texture;
    // object-fit: cover — the share of the image across and down that fills the card
    const imageRatio = image.naturalWidth / image.naturalHeight;
    const cardRatio = 1 / CARD_RATIO;
    entry.uniforms.uCover.value.set(Math.min(1, cardRatio / imageRatio), Math.min(1, imageRatio / cardRatio));
    entry.uniforms.uMap.value = texture;
    gsap.to(entry.uniforms.uReady, {
      value: 1,
      duration: this.reducedMotion.matches ? 0 : 0.5,
      ease: "power2.out",
      onUpdate: () => {
        this.dirty = true;
      },
    });
  }

  /** The card under a point on screen, or null */
  cardAt(clientX, clientY) {
    const box = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((clientX - box.left) / box.width) * 2 - 1, -((clientY - box.top) / box.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const shown = this.cards.filter(({ card }) => card.visible).map(({ card }) => card);
    for (const hit of this.raycaster.intersectObjects(shown, false)) {
      // The quad reaches past the card for its glow: only the card itself counts
      const local = hit.object.worldToLocal(hit.point.clone());
      if (Math.abs(local.x) <= this.size.width / 2 && Math.abs(local.y) <= this.size.height / 2) {
        return hit.object.userData.index;
      }
    }
    return null;
  }

  /** The short way round to a card */
  goTo(index) {
    const from = Math.round(this.target);
    this.target = from + around(index - from, this.count);
  }

  goBy(steps) {
    this.target = Math.round(this.target) + steps;
  }

  /** Phones: onto a card in GLIDE.duration, easing out — or, with reduced motion, a crossfade to it */
  glide(to) {
    this.target = to;
    this.velocity = 0;
    if (this.reducedMotion.matches) {
      this.crossfade();
      return;
    }
    if (this.position === to) return;
    this.gliding = true;
    gsap.to(this, {
      position: to,
      duration: GLIDE.duration,
      ease: "power2.out",
      overwrite: true,
      onComplete: () => {
        this.gliding = false;
      },
    });
  }

  /** What shows now, copied onto a canvas over the cards and faded off it as the ring jumps to the target under it */
  crossfade() {
    if (this.position === this.target) return;
    const source = this.renderer.domElement;
    if (!this.fade) {
      this.fade = document.createElement("canvas");
      this.fade.style.cssText = "position:absolute;inset:0;width:100%;height:100%;opacity:0;pointer-events:none";
      this.host.append(this.fade);
    }
    // Drawn this moment, so the copy is of a whole frame
    this.layout();
    this.renderer.render(this.scene, this.camera);
    this.fade.width = source.width;
    this.fade.height = source.height;
    this.fade.getContext("2d").drawImage(source, 0, 0);
    gsap.fromTo(this.fade, { opacity: 1 }, { opacity: 0, duration: CROSSFADE, ease: "power1.inOut", overwrite: true });
    this.position = this.target;
    this.dirty = true;
  }

  /** Moves along the spring for `seconds`; whether it moved */
  advance(seconds) {
    // Gliding: its tween moves it
    if (this.gliding) return true;
    if (this.reducedMotion.matches) {
      if (this.position === this.target) return false;
      this.position = this.target;
      this.velocity = 0;
      return true;
    }
    if (!this.drag && Math.abs(this.target - this.position) < 1e-4 && Math.abs(this.velocity) < 1e-3) {
      if (this.position === this.target) return false;
      this.position = this.target;
      this.velocity = 0;
      return true;
    }
    const stiffness = this.drag ? SPRING.drag : SPRING.settle;
    const damping = 2 * Math.sqrt(stiffness);
    for (let left = seconds; left > 0; left -= SPRING_STEP) {
      const step = Math.min(left, SPRING_STEP);
      this.velocity += (stiffness * (this.target - this.position) - damping * this.velocity) * step;
      this.position += this.velocity * step;
    }
    return true;
  }

  /** Every card in its place for the current position: on the curve, tinted, faded and stacked by how far it is from the front */
  layout() {
    const { paper, brand } = this.lab;
    this.cards.forEach(({ card, floor, uniforms }, index) => {
      const offset = around(index - this.position, this.count);
      const distance = Math.abs(offset);
      const shown = distance <= SHOWN + 0.5;
      card.visible = shown;
      floor.visible = shown;
      if (!shown) return;

      // Round the curve, turned to face its centre
      const angle = offset * this.step;
      const x = this.radius * Math.sin(angle);
      const z = -this.radius * Math.cos(angle);
      card.position.set(x, 0, z);
      floor.position.set(x, this.floorY, z);
      card.rotation.y = -angle;
      floor.rotation.y = -angle;
      // The front card over the rest, every reflection under them
      card.renderOrder = 100 - distance * 10;
      floor.renderOrder = -distance;

      // White at the front, the brand blue a card or more away: the edge 30% lighter, the glow at 70%
      const tint = Math.min(1, distance);
      const edge = mixLab(paper, brand, tint);
      uniforms.uTint.value = tint;
      uniforms.uOpacity.value = MathUtils.clamp(SHOWN + 0.5 - distance, 0, 1);
      uniforms.uEdge.value = fromOklab(mixLab(edge, paper, 0.3));
      uniforms.uGlow.value = fromOklab(edge);
    });
  }

  tick(_time, deltaTime) {
    if (!this.visible || this.disposed) return;
    const seconds = Math.min(deltaTime / 1000, 0.1);
    this.upload();

    // Drifts on while nobody's driving it — not dragged, nor stepped from the keyboard; never on phones
    if (!this.drag && !this.focused && !this.phone && !this.reducedMotion.matches) {
      this.target += DRIFT.speed * this.drift.scale * seconds;
    }

    const moved = this.advance(seconds);
    const front = (((Math.round(this.position) % this.count) + this.count) % this.count) | 0;
    if (front !== this.front) {
      this.front = front;
      this.onFront(front);
    }
    if (!moved && !this.dirty) return;
    this.dirty = false;
    this.layout();
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    gsap.ticker.remove(this.tick);
    const { track } = this;
    track.removeEventListener("pointerdown", this.onDown);
    track.removeEventListener("pointermove", this.onMove);
    track.removeEventListener("pointerup", this.onUp);
    track.removeEventListener("pointercancel", this.onUp);
    track.removeEventListener("keydown", this.onKey);
    track.removeEventListener("focus", this.onFocus);
    track.removeEventListener("blur", this.onBlur);
    this.scroll.kill();
    window.clearTimeout(this.settle);
    gsap.killTweensOf(this.drift);
    gsap.killTweensOf(this);
    if (this.fade) gsap.killTweensOf(this.fade);
    this.resizeObserver.disconnect();
    this.visibility.disconnect();
    this.nearby.disconnect();

    this.cards.forEach(({ card, floor, uniforms, texture }) => {
      gsap.killTweensOf(uniforms.uReady);
      card.material.dispose();
      floor.material.dispose();
      texture?.dispose();
    });
    this.geometry?.dispose();
    this.renderer.dispose();
    // Free the GPU context now rather than whenever the browser gets to it
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}

/**
 * Starts Selected work's cards in `host` (an element over the whole section), standing round the
 * middle of `track` (which takes the drags, clicks and keys); `covers` are the images' URLs, and
 * `onFront(index)` hears whenever another card comes to the front. Null without WebGL 2.
 */
export function createWorkCarousel(host, options) {
  try {
    return new WorkCarousel(host, options);
  } catch (error) {
    console.warn("Selected work could not start:", error);
    return null;
  }
}
