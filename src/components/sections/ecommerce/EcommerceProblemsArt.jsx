"use client";

import Image from "next/image";
import { useImperativeHandle, useLayoutEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { createOrb } from "@/lib/orb";
import { cn } from "@/utils/cn";

const SRC = "/images/ecommerce/problems";

/** The canvas every picture is laid out on, in px: the layers below are placed on it, and scale with it */
export const ART = { width: 760, height: 640 };

/** A rectangle of the canvas, as CSS: shares of it, so the layer keeps its place at any size */
const place = ({ x, y, w, h }) => ({
  left: `${(x / ART.width) * 100}%`,
  top: `${(y / ART.height) * 100}%`,
  width: `${(w / ART.width) * 100}%`,
  height: `${(h / ART.height) * 100}%`,
});

/**
 * The layers, cut from the three flat pictures (same · upfront · unread) so each can move on its
 * own: where each stands on the canvas. The eight boxes are one cut-out, back row to front — the
 * store stands in their middle, after the first `behind` of them.
 */
const SAME = {
  floor: { x: 0, y: 150, w: 760, h: 400 },
  glow: { x: 240, y: 318, w: 280, h: 120 },
  store: { x: 260, y: 133, w: 217, h: 264 },
  box: { w: 124, h: 138 },
  boxes: [
    [318, 96],
    [180, 164],
    [455, 164],
    [43, 233],
    [593, 233],
    [181, 302],
    [455, 302],
    [318, 370],
  ],
  behind: 3,
  sparkles: [
    { x: 420, y: 90, w: 30, h: 30, delay: 0 },
    { x: 301, y: 116, w: 22, h: 22, delay: -0.9, soft: true },
    { x: 380, y: 65, w: 14, h: 14, delay: -1.7, soft: true },
  ],
  line: { x: 378, y: 512, w: 4, h: 188 },
};

/** A sparkle's four points */
const STAR = "polygon(50% 0, 58% 42%, 100% 50%, 58% 58%, 50% 100%, 42% 58%, 0 50%, 42% 42%)";

const UPFRONT = {
  card: { x: 101, y: 276, w: 103, h: 128 },
  signal: { x: 216, y: 334, w: 52, h: 106 },
  // The card's signal: three dotted arcs, nearest first (in the signal's own box)
  arcs: ["M8.2 26 Q20.9 45.5 7.3 60.2", "M17.3 16.8 Q41.6 57.6 16.8 78.8", "M27 7.7 Q61.3 74.2 26.5 98"],
  terminal: { x: 299, y: 315, w: 161, h: 297 },
  bill: { x: 336, y: 62, w: 88, h: 319 },
  // The slot's line across the bill's box: whatever of the bill is below it is still inside
  slot: "polygon(0 0, 100% 0, 100% 100%, 0 85.9%)",
  screen: { x: 312, y: 367, w: 82, h: 112 },
  screenShape: "polygon(0 0, 100% 36%, 100% 100%, 0 65%)",
  line: { x: 378, y: 607, w: 4, h: 228 },
};

/**
 * The bill the terminal prints (Bill), drawn on the paper's own plane in its box's units
 * (UPFRONT.bill): laid out flat — `width` across, its top torn into teeth `tooth` wide between
 * `torn` (tips, notches), down to the slot at `bottom` — then sheared down to the right like the
 * art's other faces (`shear`). Its bills from `top`, a `row` apart; the barcode's bars `bars` wide,
 * a `bar` apart.
 */
const BILL = {
  shear: "matrix(1 0.5 0 1 0 0)",
  left: 1,
  width: 86,
  tooth: 6,
  torn: [3, 9],
  bottom: 274,
  top: 48,
  row: 14,
  bars: [1.2, 0.6, 0.6, 1.8, 0.6, 1.2, 0.6, 0.6, 1.8, 1.2, 0.6, 1.2, 0.6, 1.8, 0.6, 0.6, 1.2, 0.6, 1.8, 0.6, 1.2],
  bar: 1.1,
};

const UNREAD = {
  halo: { x: 180, y: 92, w: 400, h: 400 },
  pedestal: { x: 90, y: 300, w: 580, h: 332 },
  orb: { x: 275, y: 187, w: 210, h: 210 },
  bubble: { x: 509, y: 231, w: 227, h: 201 },
  // The bubble's tail, where it grows from — and its caret, in the bubble's own box
  tail: "7.5% 60%",
  caret: { left: "82%", top: "68.5%", width: "3%", height: "17%" },
};

/**
 * A cut-out of the art, filling its box. Decorative: the problem's `alt` is read out beside it.
 * Fetched with the page, at low priority, rather than lazily: the pictures further down the strip
 * are clipped away till the scroll brings them up, and would only start loading as they ride in.
 */
function Cut({ file, w, h, delay, className }) {
  // The canvas is 45rem wide at most from md up; on phones it's as wide as the screen
  const sizes = `(min-width: 48rem) ${Math.ceil((w / ART.width) * 45)}rem, ${Math.ceil((w / ART.width) * 100)}vw`;
  return (
    <Image
      src={`${SRC}/${file}.webp`}
      alt=""
      width={w}
      height={h}
      sizes={sizes}
      loading="eager"
      fetchPriority="low"
      draggable={false}
      style={delay === undefined ? undefined : { animationDelay: `${delay}s` }}
      className={cn("block size-full max-w-none select-none", className)}
    />
  );
}

/**
 * A layer at its place on the canvas, named for the scene's play (data-part). With `depth` it
 * leans to the pointer, the nearer things further (EcommerceProblemsScene)
 */
function Part({ name, at, depth, className, style, children }) {
  return (
    <div data-part={name} data-depth={depth} style={{ ...place(at), ...style }} className={cn("absolute", className)}>
      {children}
    </div>
  );
}

/** The dotted line a picture hands on to the next one, down the middle — from md up (on phones it would run into the words under the picture) */
function Line({ at }) {
  return (
    <svg
      data-part="line"
      aria-hidden="true"
      viewBox={`0 0 ${at.w} ${at.h}`}
      preserveAspectRatio="none"
      style={place(at)}
      className="absolute origin-top overflow-visible text-paper/35 max-md:hidden"
    >
      <line
        x1={at.w / 2}
        y1="2"
        x2={at.w / 2}
        y2={at.h - 2}
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="0 10"
      />
    </svg>
  );
}

/**
 * While its picture is the shown one (data-live on the scene), a layer's small life of its own —
 * CSS alone, by transform and opacity (globals.css). Layers that share one take turns: an inline
 * animation-delay each.
 */
const LIVE = {
  bob: "group-data-live/scene:animate-bob",
  dim: "group-data-live/scene:animate-dim",
  twinkle: "group-data-live/scene:animate-twinkle",
  breathe: "group-data-live/scene:animate-breathe",
  tap: "group-data-live/scene:animate-tap",
  signal: "group-data-live/scene:animate-signal",
  caret: "group-data-live/scene:animate-caret",
};

/** Every store looks the same: one shop, lit, between eight identical boxes */
function Same() {
  // Each box dims in its turn, a wave going round the store
  const boxes = SAME.boxes.map(([x, y], index) => (
    <Part key={`${x} ${y}`} name="box" at={{ x, y, ...SAME.box }}>
      <Cut file="box" {...SAME.box} delay={index * -0.6} className={LIVE.dim} />
    </Part>
  ));
  return (
    <>
      <Part name="floor" at={SAME.floor} depth={0.15}>
        <Cut file="floor" w={SAME.floor.w} h={SAME.floor.h} />
      </Part>
      <div data-depth={0.4} className="absolute inset-0">
        {boxes.slice(0, SAME.behind)}
      </div>
      <Part name="glow" at={SAME.glow} depth={0.7}>
        <span
          className={cn(
            "block size-full rounded-full bg-radial-[closest-side] from-brand/60 to-transparent",
            LIVE.breathe,
          )}
        />
      </Part>
      <Part name="store" at={SAME.store} depth={0.7}>
        <Cut file="store" w={SAME.store.w} h={SAME.store.h} className={LIVE.bob} />
      </Part>
      <div data-depth={1} className="absolute inset-0">
        {boxes.slice(SAME.behind)}
      </div>
      {SAME.sparkles.map((sparkle) => (
        <Part key={sparkle.delay} name="sparkle" at={sparkle} depth={0.7}>
          <span
            style={{ clipPath: STAR, animationDelay: `${sparkle.delay}s` }}
            className={cn("block size-full", sparkle.soft ? "bg-glint" : "bg-paper", LIVE.twinkle)}
          />
        </Part>
      ))}
      <Line at={SAME.line} />
    </>
  );
}

/**
 * The bill: paper torn off at the top, "Bills" over the problem's receipt (storeProblems) — each bill
 * and how often it's paid — then, under a dashed rule, orders so far: 0 in the brand blue, and a
 * barcode. Drawn rather than cut from the art, so its words are the page's.
 */
function Bill({ receipt: { bills, total } }) {
  const { left, width, tooth, torn, bottom, top, row, bars, bar } = BILL;
  const right = left + width;
  const teeth = Array.from(
    { length: Math.floor(width / tooth) + 1 },
    (_, i) => `L${left + i * tooth} ${torn[(i + 1) % 2]}`,
  );
  const paper = `M${left} ${torn[1]} ${teeth.join(" ")} L${right} ${torn[0] + 3} L${right} ${bottom} L${left} ${bottom}Z`;
  const rule = (y) => (
    <line
      x1={left + 5}
      y1={y}
      x2={right - 6}
      y2={y}
      strokeWidth="0.6"
      strokeDasharray="2 1.5"
      className="stroke-ink/25"
    />
  );
  const end = top + bills.length * row;
  // Each bar's left edge, the code centred across the paper
  const code = bars.reduce((sum, w) => sum + w + bar, -bar);
  const starts = bars.map((_, index) =>
    bars.slice(0, index).reduce((sum, w) => sum + w + bar, left + (width - code) / 2),
  );
  return (
    <svg viewBox={`0 0 ${UPFRONT.bill.w} ${UPFRONT.bill.h}`} className="block size-full overflow-visible">
      <g transform={BILL.shear}>
        <path d={paper} className="fill-paper" />
        <text
          x={left + width / 2}
          y="23"
          textAnchor="middle"
          fontSize="7"
          fontWeight="700"
          letterSpacing="1.2"
          className="fill-ink"
        >
          BILLS
        </text>
        <text x={left + width / 2} y="31" textAnchor="middle" fontSize="3.8" className="fill-ink/50">
          before your first order
        </text>
        {rule(37)}
        {bills.map(([bill, when], index) => (
          <g key={bill} fontSize="5">
            <text x={left + 6} y={top + index * row} className="fill-ink">
              {bill}
            </text>
            <text x={right - 6} y={top + index * row} textAnchor="end" fontSize="4.2" className="fill-ink/50">
              {when}
            </text>
          </g>
        ))}
        {rule(end - 3)}
        <text x={left + 6} y={end + 9} fontSize="5" fontWeight="700" className="fill-ink">
          {total[0]}
        </text>
        <text x={right - 6} y={end + 12} textAnchor="end" fontSize="12" fontWeight="700" className="fill-brand">
          {total[1]}
        </text>
        {rule(end + 18)}
        {bars.map((w, index) => (
          <rect key={starts[index]} x={starts[index]} y={end + 25} width={w} height="17" className="fill-ink" />
        ))}
      </g>
    </svg>
  );
}

/** Five bills before your first order: the card is held to the terminal, and the bill feeds out of it */
function Upfront({ problem }) {
  return (
    <>
      <div data-part="machine" data-depth={0.5} className="absolute inset-0">
        <Part name="terminal" at={UPFRONT.terminal}>
          <Cut file="terminal-plain" w={UPFRONT.terminal.w} h={UPFRONT.terminal.h} />
        </Part>
        <Part name="screen" at={UPFRONT.screen} style={{ clipPath: UPFRONT.screenShape }}>
          <span className={cn("block size-full bg-glint", LIVE.breathe)} />
        </Part>
        <div style={{ ...place(UPFRONT.bill), clipPath: UPFRONT.slot }} className="absolute">
          <div data-part="bill" className="size-full">
            <Bill receipt={problem.receipt} />
          </div>
        </div>
      </div>
      <Part name="signal" at={UPFRONT.signal} depth={0.8}>
        {UPFRONT.arcs.map((arc, index) => (
          <svg
            key={arc}
            aria-hidden="true"
            viewBox={`0 0 ${UPFRONT.signal.w} ${UPFRONT.signal.h}`}
            style={{ animationDelay: `${index * 0.16}s` }}
            className={cn("absolute inset-0 size-full text-glint opacity-0", LIVE.signal)}
          >
            <path d={arc} fill="none" stroke="currentColor" strokeWidth="2.2" strokeDasharray="2 1.4" />
          </svg>
        ))}
      </Part>
      <Part name="card" at={UPFRONT.card} depth={1.1}>
        <Cut file="card" w={UPFRONT.card.w} h={UPFRONT.card.h} className={LIVE.tap} />
      </Part>
      <Line at={UPFRONT.line} />
    </>
  );
}

/**
 * The assistant's ball (src/lib/orb.js), on its canvas. `ref` hands the scene its `wake` and
 * `sleep`: it looks at the pointer and blinks only while its picture is the shown one
 */
function Orb({ ref }) {
  const canvasRef = useRef(null);
  const orbRef = useRef(null);

  // A layout effect, so the ball is there by the time the scene (useGSAP) first asks for it
  useLayoutEffect(() => {
    const orb = createOrb(canvasRef.current);
    orbRef.current = orb;
    return () => {
      orb.destroy();
      orbRef.current = null;
    };
  }, []);

  useImperativeHandle(ref, () => ({ wake: () => orbRef.current?.wake(), sleep: () => orbRef.current?.sleep() }), []);

  return <canvas ref={canvasRef} className="block size-full" />;
}

/** Your store knows, it just can't tell you: the assistant waits over its pedestal, asking to be asked */
function Unread({ orbRef }) {
  return (
    <>
      <Part name="halo" at={UNREAD.halo} depth={0.8}>
        <span
          className={cn(
            "block size-full rounded-full bg-radial-[closest-side] from-glint/55 from-45% to-transparent",
            LIVE.breathe,
          )}
        />
      </Part>
      <Part name="pedestal" at={UNREAD.pedestal} depth={0.4}>
        <Cut file="pedestal" w={UNREAD.pedestal.w} h={UNREAD.pedestal.h} />
      </Part>
      <Part name="orb" at={UNREAD.orb} depth={0.8}>
        <div className={cn("size-full", LIVE.bob)}>
          <Orb ref={orbRef} />
        </div>
      </Part>
      <Part name="bubble" at={UNREAD.bubble} depth={1.1} style={{ transformOrigin: UNREAD.tail }}>
        <div style={{ animationDelay: "-2s" }} className={cn("relative size-full", LIVE.bob)}>
          <Cut file="bubble" w={UNREAD.bubble.w} h={UNREAD.bubble.h} />
          {/* A dark sheet over the caret, on and off: it blinks */}
          <span style={UNREAD.caret} className={cn("absolute bg-void opacity-0", LIVE.caret)} />
        </div>
      </Part>
    </>
  );
}

const SCENES = { same: Same, upfront: Upfront, unread: Unread };

/** A problem's picture (storeProblems' `key`), filling the canvas it's given */
export default function EcommerceProblemsArt({ problem, orbRef }) {
  const Scene = SCENES[problem.key];
  return <Scene problem={problem} orbRef={orbRef} />;
}

/**
 * How each picture is built: a paused timeline over the scene's layers (`part` finds them by name)
 * that the scroll moves through — forwards to build it, back to take it apart (EcommerceProblemsScene).
 * The seconds here only set the layers' order and overlap: the scroll sets the pace. At its start
 * everything is still out of sight.
 */
export const problemBuilds = {
  // The floor spreads; the boxes land on it one after another, back row first; the store comes down
  // into their middle — then its light, its sparkles, and the line on to the next picture
  same: (part) =>
    gsap
      .timeline({ paused: true })
      .from(part("floor"), { autoAlpha: 0, scale: 0.8, duration: 1, ease: "power2.out" })
      .from(part("box"), { autoAlpha: 0, yPercent: -70, duration: 0.8, ease: "back.out(1.4)", stagger: 0.11 }, 0.15)
      .from(part("store"), { autoAlpha: 0, yPercent: -32, scale: 0.9, duration: 1, ease: "back.out(1.6)" }, 1)
      .from(part("glow"), { autoAlpha: 0, scale: 0.5, duration: 0.8, ease: "power2.out" }, 1.5)
      .from(part("sparkle"), { autoAlpha: 0, scale: 0, duration: 0.5, ease: "back.out(2.5)", stagger: 0.14 }, 1.7)
      .from(part("line"), { scaleY: 0, duration: 0.7, ease: "power1.out" }, 1.8),

  // The terminal comes up, the card is held to it, its signal goes out, the screen answers — and the
  // bill feeds out of the slot for as long as the scroll goes on, at the scroll's own pace
  upfront: (part) =>
    gsap
      .timeline({ paused: true })
      .from(part("machine"), { autoAlpha: 0, yPercent: 8, duration: 0.8, ease: "power3.out" })
      .from(part("card"), { autoAlpha: 0, xPercent: -90, duration: 0.8, ease: "power3.out" }, 0.35)
      .from(part("signal"), { autoAlpha: 0, duration: 0.3 }, 1)
      .fromTo(part("screen"), { autoAlpha: 0 }, { autoAlpha: 0.7, duration: 0.15, ease: "power2.out" }, 1.1)
      .to(part("screen"), { autoAlpha: 0.16, duration: 0.5, ease: "power2.inOut" }, 1.25)
      .from(part("bill"), { yPercent: 101, duration: 2, ease: "none" }, 1.2)
      .from(part("line"), { scaleY: 0, duration: 0.6, ease: "power1.out" }, 2.6),

  // The pedestal comes up, its light comes on as the ball settles over it — then what it says
  unread: (part) =>
    gsap
      .timeline({ paused: true })
      .from(part("pedestal"), { autoAlpha: 0, yPercent: 10, duration: 0.9, ease: "power3.out" })
      .from(part("halo"), { autoAlpha: 0, scale: 0.5, duration: 1.1, ease: "power2.out" }, 0.4)
      .from(part("orb"), { autoAlpha: 0, yPercent: -45, scale: 0.6, duration: 1, ease: "back.out(1.5)" }, 0.4)
      .from(part("bubble"), { autoAlpha: 0, scale: 0, duration: 0.6, ease: "back.out(1.8)" }, 1.6),
};
