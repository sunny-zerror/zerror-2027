/*
 * Pixel signs: dot-matrix screens in a picture (Meet Zcom's "Your team" card — two signs on a pole)
 * redrawn live on a small 2D canvas laid over them, so what they show can change. Every screen is
 * a grid of dots seen in perspective — its four corners in the picture — showing one symbol at a
 * time; every few seconds all the screens change at once, each to a different symbol, their dots
 * going out and coming on a few at a time, and so on round the list for ever.
 *
 *   const signs = createPixelSigns(canvas, { screens, box });   // null with reduced motion
 *   signs.destroy();
 *
 * `screens` are each the four corners of one (top left, top right, bottom right, bottom left, in
 * the picture's px) and `box` is the part of the picture the canvas covers (signsBox). It draws
 * only while a change is under way, and changes only while it's on screen. With reduced motion it
 * draws nothing: the picture's own symbols show.
 */
import { gsap } from "@/lib/gsap";

/** Dots across and down a screen, and a symbol's own grid in the middle of it */
const GRID = 24;
const SIZE = 16;

/**
 * The symbols, one character a dot. Every screen goes through them in this order, each starting
 * `apart` further on than the screen before — so no two ever show the same one. The first screen
 * starts on the pencil and the second on the code brackets, as the picture has them.
 */
const SYMBOLS = {
  pencil: [
    "................",
    "................",
    "..........###...",
    ".........##.##..",
    "........##...##.",
    ".......##....##.",
    "......####..##..",
    ".....##..####...",
    "....##....##....",
    "...##....##.....",
    "..##....##......",
    "..#....##.......",
    ".##...##........",
    ".##.###.........",
    ".####...........",
    "................",
  ],
  plus: [
    "................",
    "................",
    ".......##.......",
    ".......##.......",
    ".......##.......",
    ".......##.......",
    ".......##.......",
    "..############..",
    "..############..",
    ".......##.......",
    ".......##.......",
    ".......##.......",
    ".......##.......",
    ".......##.......",
    "................",
    "................",
  ],
  smile: [
    ".....######.....",
    "...##########...",
    "..###......###..",
    ".###........###.",
    ".##..........##.",
    "##...##..##...##",
    "##...##..##...##",
    "##............##",
    "##............##",
    "##..##....##..##",
    "##...######...##",
    ".##...####...##.",
    ".###........###.",
    "..###......###..",
    "...##########...",
    ".....######.....",
  ],
  check: [
    "................",
    "................",
    "..............##",
    ".............###",
    "............###.",
    "...........###..",
    "..........###...",
    ".........###....",
    "##......###.....",
    "###....###......",
    ".###..###.......",
    "..######........",
    "...####.........",
    "....##..........",
    "................",
    "................",
  ],
  code: [
    "................",
    "................",
    "........##......",
    "........##......",
    "...##...##.##...",
    "..##....##..##..",
    ".##....##....##.",
    "##.....##.....##",
    "##.....##.....##",
    ".##....##....##.",
    "..##..##....##..",
    "...##.##...##...",
    "......##........",
    "......##........",
    "................",
    "................",
  ],
  arrow: [
    "................",
    "................",
    "................",
    ".........##.....",
    "..........##....",
    "...........##...",
    "............##..",
    ".##############.",
    ".##############.",
    "............##..",
    "...........##...",
    "..........##....",
    ".........##.....",
    "................",
    "................",
    "................",
  ],
  heart: [
    "................",
    "..####....####..",
    ".######..######.",
    "################",
    "################",
    "################",
    "################",
    "################",
    ".##############.",
    "..############..",
    "...##########...",
    "....########....",
    ".....######.....",
    "......####......",
    ".......##.......",
    "................",
  ],
  star: [
    ".......##.......",
    ".......##.......",
    ".......##.......",
    "......####......",
    "......####......",
    ".....######.....",
    "...##########...",
    "################",
    "################",
    "...##########...",
    ".....######.....",
    "......####......",
    "......####......",
    ".......##.......",
    ".......##.......",
    ".......##.......",
  ],
};
const ORDER = Object.keys(SYMBOLS);
const APART = 4;

/** Seconds a symbol is held, over how long its dots change — each in its own time — and how long one dot takes */
const PACE = { hold: 1.5, spread: 0.4, dot: 0.2 };

/**
 * How a screen is drawn, in shares of the gap between two dots: a dot's radius lit and unlit, the
 * glow round a lit one and how strong it is, and how round the screen's corners are
 */
const LOOK = { lit: 0.4, unlit: 0.28, glow: 1.05, glowAlpha: 0.2, corner: 1.4 };

/** The picture's px to leave round the screens, for the glow */
const PAD = 12;

/** The part of the picture a canvas over `screens` covers: their box, and room for the glow */
export function signsBox(screens) {
  const xs = screens.flat().map(([x]) => x);
  const ys = screens.flat().map(([, y]) => y);
  const [left, top] = [Math.min(...xs) - PAD, Math.min(...ys) - PAD];
  return { left, top, width: Math.max(...xs) + PAD - left, height: Math.max(...ys) + PAD - top };
}

/** A screen's own (u, v), 0–1 across and down it, as a place in the picture: the square seen in perspective */
function perspective([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const [dx1, dx2, dx3] = [x1 - x2, x3 - x2, x0 - x1 + x2 - x3];
  const [dy1, dy2, dy3] = [y1 - y2, y3 - y2, y0 - y1 + y2 - y3];
  const cross = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / cross;
  const h = (dx1 * dy3 - dx3 * dy1) / cross;
  return (u, v) => {
    const w = g * u + h * v + 1;
    return [
      ((x1 - x0 + g * x1) * u + (x3 - x0 + h * x3) * v + x0) / w,
      ((y1 - y0 + g * y1) * u + (y3 - y0 + h * y3) * v + y0) / w,
    ];
  };
}

/** Whether a symbol lights the dot at `col`, `row` of the screen's grid */
function lights(name, col, row) {
  const inset = (GRID - SIZE) / 2;
  return SYMBOLS[name][row - inset]?.[col - inset] === "#";
}

export function createPixelSigns(canvas, { screens, box }) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  const context = canvas.getContext("2d");
  if (!context) return null;

  const style = getComputedStyle(canvas);
  const colour = (token, fallback) => style.getPropertyValue(token).trim() || fallback;
  const colours = {
    screen: colour("--color-sign", "#131418"),
    unlit: colour("--color-sign-dot", "#292b31"),
    lit: colour("--color-paper", "#ffffff"),
    glow: colour("--color-glint", "#bbcff9"),
  };

  // Every screen: its outline, its dots' places and sizes in the picture, and how lit each is
  const boards = screens.map((corners, index) => {
    const place = perspective(corners);
    const dots = [];
    for (let row = 0; row < GRID; row++) {
      for (let col = 0; col < GRID; col++) {
        const [x, y] = place((col + 0.5) / GRID, (row + 0.5) / GRID);
        const [nextX, nextY] = place((col + 1.5) / GRID, (row + 0.5) / GRID);
        dots.push({ col, row, x, y, gap: Math.hypot(nextX - x, nextY - y), level: 0, from: 0, to: 0, wait: 0 });
      }
    }
    return { place, dots, at: (index * APART) % ORDER.length };
  });

  let scale = 0;
  let changing = null;
  let next = null;
  let visible = false;

  const draw = () => {
    if (!scale) return;
    context.setTransform(scale, 0, 0, scale, -box.left * scale, -box.top * scale);
    context.clearRect(box.left, box.top, box.width, box.height);

    for (const { place, dots } of boards) {
      // The screen, its corners rounded: a little in from its outline, with a round-cornered stroke out to it
      const round = (LOOK.corner * dots[0].gap) / 2;
      const inset = round / (dots[0].gap * GRID);
      context.beginPath();
      [
        [inset, inset],
        [1 - inset, inset],
        [1 - inset, 1 - inset],
        [inset, 1 - inset],
      ].forEach(([u, v], corner) => context[corner ? "lineTo" : "moveTo"](...place(u, v)));
      context.closePath();
      context.fillStyle = context.strokeStyle = colours.screen;
      context.lineJoin = "round";
      context.lineWidth = round * 2;
      context.fill();
      context.stroke();

      // Every dot, unlit…
      context.beginPath();
      for (const dot of dots) {
        context.moveTo(dot.x + dot.gap * LOOK.unlit, dot.y);
        context.arc(dot.x, dot.y, dot.gap * LOOK.unlit, 0, Math.PI * 2);
      }
      context.fillStyle = colours.unlit;
      context.fill();

      // …and the lit ones over them, each as bright as it is now: its glow, then the dot
      for (const [radius, fill, alpha] of [
        [LOOK.glow, colours.glow, LOOK.glowAlpha],
        [LOOK.lit, colours.lit, 1],
      ]) {
        context.fillStyle = fill;
        for (const dot of dots) {
          if (dot.level < 0.01) continue;
          context.globalAlpha = dot.level * alpha;
          context.beginPath();
          context.arc(dot.x, dot.y, dot.gap * radius, 0, Math.PI * 2);
          context.fill();
        }
      }
      context.globalAlpha = 1;
    }
  };

  /** Every screen's dots set off for the symbol it's now on — or there at once */
  const show = (now) => {
    for (const board of boards) {
      for (const dot of board.dots) {
        dot.from = dot.level;
        dot.to = Number(lights(ORDER[board.at], dot.col, dot.row));
        dot.wait = Math.random() * PACE.spread;
        if (now) dot.level = dot.to;
      }
    }
  };

  const wait = () => {
    next?.kill();
    next = visible ? gsap.delayedCall(PACE.hold, change) : null;
  };

  function change() {
    for (const board of boards) board.at = (board.at + 1) % ORDER.length;
    show(false);
    changing?.kill();
    // One clock for the change: every dot eases from what it was to what it'll be, after its own wait
    const clock = { time: 0 };
    const duration = PACE.spread + PACE.dot;
    changing = gsap.to(clock, {
      time: duration,
      duration,
      ease: "none",
      onUpdate: () => {
        for (const { dots } of boards) {
          for (const dot of dots) {
            const along = Math.min(1, Math.max(0, (clock.time - dot.wait) / PACE.dot));
            dot.level = dot.from + (dot.to - dot.from) * along * along * (3 - 2 * along);
          }
        }
        draw();
      },
      onComplete: wait,
    });
  }

  // Sharp on any screen, never more than twice its CSS size — and drawn again when that changes
  const resize = new ResizeObserver(([entry]) => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(entry.contentRect.width * ratio);
    if (!width || width === canvas.width) return;
    canvas.width = width;
    canvas.height = Math.round((width * box.height) / box.width);
    scale = width / box.width;
    draw();
  });
  resize.observe(canvas);

  // The symbols only change while it's on screen
  const watch = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) next?.kill();
    else if (!changing?.isActive()) wait();
  });
  watch.observe(canvas);

  show(true);
  draw();

  return {
    destroy() {
      next?.kill();
      changing?.kill();
      resize.disconnect();
      watch.disconnect();
    },
  };
}
