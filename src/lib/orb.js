/*
 * The assistant's ball (the eCommerce page's third problem), drawn on a small 2D canvas: a dark
 * ball dotted all over, with two glowing eyes. It turns to look at the pointer — its dots turning
 * with it — blinks now and then, and looks about by itself when there's no pointer to follow.
 *
 *   const orb = createOrb(canvas);   // or createOrb(canvas, { ball: "--color-brand" }): the ball in another colour token
 *   orb.wake();     // opens its eyes and starts looking (a frame loop on GSAP's ticker)
 *   orb.sleep();    // stops the loop — nothing runs while it's off screen
 *   orb.destroy();
 *
 * Until woken (and for visitors who prefer reduced motion, who never wake it) it's a still picture,
 * drawn again only when the canvas changes size. A frame is a few hundred small squares: cheap on
 * any device.
 */
import { gsap } from "@/lib/gsap";

/** Dots on the whole ball — about half face the screen at a time — and a dot's size, in ball radii */
const DOTS = 1000;
const DOT = 0.027;

/** The ball's share of the canvas (the rest is room for the eyes' glow at its edge) */
const FILL = 0.886;

/** The eyes on the ball, in radii: off the middle, above it, and half their width and height */
const EYES = { x: 0.263, y: 0.156, w: 0.092, h: 0.2 };

/** How far it turns to look, in radians, and how fast it gets there (higher is quicker) */
const TURN = { yaw: 0.62, pitch: 0.42, speed: 5 };

/** The pointer is followed while it moves; this long after it stops, the ball looks about again */
const IDLE_AFTER = 2.5;

/** A blink: this long shut-and-open, every `every` seconds (between the two), now and then twice */
const BLINK = { duration: 0.16, every: [2.2, 5.5], twice: 0.25, shut: 0.06 };

/** Waking: the eyes stay shut a moment, then open */
const WAKE = { wait: 0.15, open: 0.35 };

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/** The dots: evenly spread over the ball (a Fibonacci spiral, its pole up and to the left as in the art), none round the eyes */
function scatter() {
  const points = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  const [tilt, lean] = [0.7, 0.44];
  for (let i = 0; i < DOTS; i++) {
    const height = 1 - (2 * (i + 0.5)) / DOTS;
    const ring = Math.sqrt(1 - height * height);
    const [px, pz] = [ring * Math.cos(i * golden), ring * Math.sin(i * golden)];
    // The spiral's pole, tipped to the left and then towards the screen
    const x = px * Math.cos(tilt) - height * Math.sin(tilt);
    const tipped = px * Math.sin(tilt) + height * Math.cos(tilt);
    const y = tipped * Math.cos(lean) - pz * Math.sin(lean);
    const z = tipped * Math.sin(lean) + pz * Math.cos(lean);
    const byEye = z > 0 && Math.abs(Math.abs(x) - EYES.x) < EYES.w + 0.075 && Math.abs(y - EYES.y) < EYES.h + 0.075;
    if (!byEye) points.push(x, y, z);
  }
  return new Float32Array(points);
}

function pill(context, x, y, halfWidth, halfHeight) {
  const radius = Math.min(halfWidth, halfHeight);
  context.beginPath();
  context.roundRect(x - halfWidth, y - halfHeight, halfWidth * 2, halfHeight * 2, radius);
  context.fill();
}

export function createOrb(canvas, { ball = "--color-void" } = {}) {
  const context = canvas.getContext("2d");
  const points = scatter();
  const style = getComputedStyle(canvas);
  const colors = {
    ball: style.getPropertyValue(ball).trim() || "#000",
    dot: style.getPropertyValue("--color-paper").trim() || "#fff",
    glow: style.getPropertyValue("--color-glint").trim() || "#bcf",
  };

  const look = { x: 0, y: 0 };
  const pointer = { x: 0, y: 0, at: -Infinity };
  let size = 0;
  let open = 1;
  let awake = false;
  let wokenAt = 0;
  let blinkAt = Infinity;
  let blinks = 0;
  let clock = 0;

  const draw = () => {
    if (!context || !size) return;
    const centre = size / 2;
    const radius = centre * FILL;
    const yaw = look.x * TURN.yaw;
    const pitch = -look.y * TURN.pitch;
    const [cosYaw, sinYaw, cosPitch, sinPitch] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
    // A point of the ball, turned the way it looks: where it is on the canvas, and how far it faces the screen
    const turn = (x, y, z) => {
      const depth = z * cosYaw - x * sinYaw;
      return [
        centre + (x * cosYaw + z * sinYaw) * radius,
        centre - (y * cosPitch + depth * sinPitch) * radius,
        depth * cosPitch - y * sinPitch,
      ];
    };

    context.clearRect(0, 0, size, size);
    context.globalAlpha = 1;
    context.fillStyle = colors.ball;
    context.beginPath();
    context.arc(centre, centre, radius, 0, Math.PI * 2);
    context.fill();

    // The dots facing the screen, in three passes — the ones near the edge dimmer
    const dot = Math.max(1, radius * DOT);
    const passes = [[], [], []];
    for (let i = 0; i < points.length; i += 3) {
      const [x, y, facing] = turn(points[i], points[i + 1], points[i + 2]);
      if (facing <= 0.04) continue;
      passes[facing > 0.62 ? 0 : facing > 0.32 ? 1 : 2].push(x, y, dot * (0.72 + 0.28 * facing));
    }
    context.fillStyle = colors.dot;
    passes.forEach((pass, index) => {
      context.globalAlpha = [0.95, 0.7, 0.42][index];
      context.beginPath();
      for (let i = 0; i < pass.length; i += 3)
        context.rect(pass[i] - pass[i + 2] / 2, pass[i + 1] - pass[i + 2] / 2, pass[i + 2], pass[i + 2]);
      context.fill();
    });

    // The eyes: their glow first, in three soft steps, then the white of each
    const depth = Math.sqrt(1 - EYES.x * EYES.x - EYES.y * EYES.y);
    const eyes = [-1, 1]
      .map((side) => turn(side * EYES.x, EYES.y, depth))
      .filter(([, , facing]) => facing > 0.12)
      .map(([x, y, facing]) => [x, y, EYES.w * radius * (0.4 + 0.6 * facing), EYES.h * radius * open]);
    context.fillStyle = colors.glow;
    [0.1, 0.055, 0.025].forEach((spread, index) => {
      context.globalAlpha = [0.1, 0.16, 0.3][index] * Math.min(1, open * 3);
      eyes.forEach(([x, y, w, h]) => pill(context, x, y, w + spread * radius, h + spread * radius));
    });
    context.globalAlpha = 1;
    context.fillStyle = colors.dot;
    eyes.forEach(([x, y, w, h]) => pill(context, x, y, w, h));

    // Its edge, a thin line of light
    context.globalAlpha = 0.45;
    context.strokeStyle = colors.glow;
    context.lineWidth = Math.max(1, size / 210);
    context.beginPath();
    context.arc(centre, centre, radius - context.lineWidth / 2, 0, Math.PI * 2);
    context.stroke();
  };

  const nextBlink = () => clock + gsap.utils.random(BLINK.every[0], BLINK.every[1]);

  const tick = (_time, deltaTime) => {
    const delta = Math.min(deltaTime / 1000, 0.1);
    clock += delta;

    // Where to look: at the pointer while it moves, about the room otherwise
    let [x, y] = [Math.sin(clock * 0.55) * 0.5, Math.sin(clock * 0.41 + 1) * 0.28];
    if (clock - pointer.at < IDLE_AFTER) {
      const box = canvas.getBoundingClientRect();
      x = clamp((pointer.x - box.left - box.width / 2) / (window.innerWidth * 0.4), -1, 1);
      y = clamp((pointer.y - box.top - box.height / 2) / (window.innerHeight * 0.4), -1, 1);
    }
    const ease = 1 - Math.exp(-delta * TURN.speed);
    look.x += (x - look.x) * ease;
    look.y += (y - look.y) * ease;

    // The eyes: shut on waking, then open — and a blink now and then
    const sinceWake = clock - wokenAt;
    if (sinceWake < WAKE.wait + WAKE.open) {
      open = BLINK.shut + (1 - BLINK.shut) * gsap.utils.clamp(0, 1, (sinceWake - WAKE.wait) / WAKE.open) ** 2;
    } else {
      if (clock >= blinkAt + BLINK.duration) {
        blinks -= 1;
        blinkAt = blinks > 0 ? clock + 0.12 : nextBlink();
        if (blinks <= 0) blinks = Math.random() < BLINK.twice ? 2 : 1;
      }
      const blink = (clock - blinkAt) / BLINK.duration;
      open = blink > 0 && blink < 1 ? Math.max(BLINK.shut, Math.abs(Math.cos(blink * Math.PI))) : 1;
    }
    draw();
  };

  const onPointer = (event) => {
    if (event.pointerType !== "mouse") return;
    Object.assign(pointer, { x: event.clientX, y: event.clientY, at: clock });
  };

  // Sharp on any screen, never larger than twice its CSS size — and drawn again when that changes
  const resize = new ResizeObserver(([entry]) => {
    const next = Math.round(entry.contentRect.width * Math.min(window.devicePixelRatio || 1, 2));
    if (!next || next === size) return;
    size = next;
    canvas.width = canvas.height = size;
    draw();
  });
  resize.observe(canvas);

  return {
    wake() {
      if (awake) return;
      awake = true;
      wokenAt = clock;
      blinks = 1;
      blinkAt = clock + WAKE.wait + WAKE.open + gsap.utils.random(1.2, 2.4);
      open = BLINK.shut;
      window.addEventListener("pointermove", onPointer, { passive: true });
      gsap.ticker.add(tick);
    },
    sleep() {
      if (!awake) return;
      awake = false;
      window.removeEventListener("pointermove", onPointer);
      gsap.ticker.remove(tick);
    },
    destroy() {
      this.sleep();
      resize.disconnect();
    },
  };
}
