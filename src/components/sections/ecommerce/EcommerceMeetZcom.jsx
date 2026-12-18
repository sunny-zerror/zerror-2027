"use client";

import { RiArrowUpLine } from "@remixicon/react";
import Image from "next/image";
import { useRef, useState } from "react";
import EcommerceMeetZcomClaw from "@/components/sections/ecommerce/EcommerceMeetZcomClaw";
import EcommerceMeetZcomOrb from "@/components/sections/ecommerce/EcommerceMeetZcomOrb";
import EcommerceMeetZcomSigns from "@/components/sections/ecommerce/EcommerceMeetZcomSigns";
import ParticleShape from "@/components/ui/ParticleShape";
import { zcomCards } from "@/data/zcom";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cn } from "@/utils/cn";
import ScrambleReveal from "@/components/ui/ScrambleReveal";

/**
 * How wide a card's line runs, where it isn't max-w-2xs — clear of the card's art: the tall card's in
 * two lines, so its tags stay above the zero; the team card's short of its signs (from md up: on
 * phones the art is under the words)
 */
const LINES = { tall: "max-w-xs", team: "max-w-2xs md:max-w-3xs" };

/** Each card's frame on the track (desktop), and how far it sits off the middle — they step up and down */
const FRAMES = {
  wide: "md:w-160 md:h-104 md:-translate-y-8",
  tall: "md:w-104 md:h-140 md:translate-y-10",
  // Taller since its line came in (2026-12-18), its top where it was: the chat keeps its room
  ask: "md:w-160 md:h-144 md:translate-y-2",
  chat: "md:w-112 md:h-148 md:translate-y-4",
  team: "md:w-152 md:h-100 md:-translate-y-10",
  square: "md:w-124 md:h-124 md:translate-y-8",
};

/**
 * The line the cart rides along the track: its middle (a share of the stage's height), how far it
 * swings, how long a swing is (a share of the screen's width); and where on the screen the cart
 * sets off — from there it crosses the screen as the track goes by, to rest after the last card
 */
const WAVE = { middle: 0.74, swing: 0.12, length: 0.95, cart: 0.27, points: 160 };

/**
 * The live chat's pace (seconds): the wait before a round `start`s, a `key` for each letter typed,
 * a `beat` before sending and before the store starts on its answer, how long it's `typing` one —
 * and `letter` more for each letter of it — a message's `pop` in, how long the finished chat
 * `rests`, and its `clear` before the next round. The store's dots bounce `dots` seconds apart.
 */
const LIVE = { start: 0.6, key: 0.045, beat: 0.3, typing: 0.9, letter: 0.006, pop: 0.4, rests: 3.2, clear: 0.4 };
const DOTS = [0, 0.15, 0.3];

/**
 * A chat with the store, as live text. With `live` it plays on its own, over and over, like a
 * chat going on now: each question is typed into the box and sent, the store's dots bounce while
 * it writes, and its answer comes in; the finished chat rests, clears and starts again — its
 * `tabs`, if it has two, changing hands each round — only while it's on screen, and with motion on. Otherwise it's all there. Opacity and transforms
 * only: every message keeps its place, so nothing is laid out again.
 */
function Chat({ chat, live }) {
  const rootRef = useRef(null);

  useGSAP(
    () => {
      if (!live) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const root = rootRef.current;
        const [placeholder, typed, text, send] = ["placeholder", "typed", "text", "send"].map((name) =>
          root.querySelector(`[data-chat="${name}"]`),
        );
        const rows = gsap.utils.toArray("[data-message]", root);
        const bubbles = rows.map((row) => row.querySelector("[data-bubble]"));
        const write = (value) => {
          text.textContent = value;
        };

        gsap.set(bubbles, { opacity: 0 });
        const timeline = gsap.timeline({
          paused: true,
          repeat: -1,
          delay: LIVE.start,
          repeatDelay: LIVE.start,
          // A chat with two tabs changes hands each round
          onRepeat: () => chat.tabs?.length > 1 && root.toggleAttribute("data-turn"),
        });

        chat.messages.forEach(([who, words], index) => {
          const bubble = bubbles[index];
          const pop = { opacity: 1, y: 0, scale: 1, duration: LIVE.pop, ease: "back.out(1.6)" };
          if (who === "you") {
            // Typed into the box, letter by letter, then sent: the box empties as the message comes in
            const count = { letters: 0 };
            timeline
              .set(placeholder, { opacity: 0 }, `+=${LIVE.beat}`)
              .set(typed, { opacity: 1 }, "<")
              .fromTo(
                count,
                { letters: 0 },
                {
                  letters: words.length,
                  duration: words.length * LIVE.key,
                  ease: "none",
                  onUpdate: () => write(words.slice(0, Math.round(count.letters))),
                },
              )
              .to(send, { scale: 0.8, duration: 0.1, ease: "power2.in" }, `+=${LIVE.beat}`)
              .to(send, { scale: 1, duration: 0.3, ease: "back.out(3)" })
              .call(write, [""], "<")
              .set(typed, { opacity: 0 }, "<")
              .set(placeholder, { opacity: 1 }, "<")
              .fromTo(bubble, { opacity: 0, y: 14, scale: 0.9, transformOrigin: "100% 100%" }, pop, "<");
          } else {
            // The store's dots, for as long as its answer takes to write, then the answer in their place
            const dots = rows[index].querySelector("[data-dots]");
            timeline
              .fromTo(
                dots,
                { opacity: 0, scale: 0.8, transformOrigin: "0% 100%" },
                { opacity: 1, scale: 1, duration: 0.25, ease: "back.out(2)" },
                `+=${LIVE.beat}`,
              )
              .set(dots, { opacity: 0 }, `+=${LIVE.typing + words.length * LIVE.letter}`)
              .fromTo(bubble, { opacity: 0, y: 8, scale: 0.92, transformOrigin: "0% 0%" }, pop, "<");
          }
        });
        timeline.to(bubbles, { opacity: 0, duration: LIVE.clear, stagger: 0.05 }, `+=${LIVE.rests}`);

        // Only while it's on screen
        const watch = new IntersectionObserver(
          ([entry]) => (entry.isIntersecting ? timeline.play() : timeline.pause()),
          { threshold: 0.2 },
        );
        watch.observe(root);
        return () => {
          watch.disconnect();
          root.removeAttribute("data-turn");
        };
      });
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef} className="group/chat">
      {chat.tabs && (
        // Whose chat it is — with two, the first's, then the other's, turn about (data-turn, as a round starts)
        <p className="mb-2 flex gap-1.5 text-caption">
          {chat.tabs.map((tab, index) => (
            <span
              key={tab}
              className={cn(
                "rounded-full px-3 py-1 transition-colors duration-300",
                index === 0
                  ? "bg-ink text-paper group-data-turn/chat:bg-paper/80 group-data-turn/chat:text-ink"
                  : "bg-paper/80 group-data-turn/chat:bg-ink group-data-turn/chat:text-paper",
              )}
            >
              {tab}
            </span>
          ))}
        </p>
      )}
      <div className="flex flex-col gap-2 rounded-2xl bg-paper p-3 text-caption text-ink shadow-xl shadow-ink/10">
        {chat.title && (
          <p className="flex items-center gap-1.5 px-1 text-ink/80">
            <span aria-hidden="true" className="size-3 rounded-full bg-brand/40" />
            {chat.title} <span className="text-ink/45">· {chat.note}</span>
          </p>
        )}
        {chat.messages.map(([who, text]) => {
          const mine = who === "you";
          return (
            <div key={text} data-message className={cn("relative max-w-4/5", mine ? "self-end" : "self-start")}>
              <p
                data-bubble
                className={cn("rounded-xl px-3 py-2", mine ? "bg-brand text-paper" : "bg-surface text-ink")}
              >
                {text}
              </p>
              {live && !mine && (
                <span
                  data-dots
                  aria-hidden="true"
                  className="absolute top-0 left-0 flex items-center gap-1 rounded-xl bg-surface p-3 opacity-0"
                >
                  {DOTS.map((delay) => (
                    <span
                      key={delay}
                      style={{ animationDelay: `${delay}s` }}
                      className="size-1.5 rounded-full bg-ink/45 motion-safe:animate-typing"
                    />
                  ))}
                </span>
              )}
            </div>
          );
        })}
        <p className="flex items-center justify-between gap-2 rounded-full px-3 py-1.5 ring-1 ring-brand/40">
          <span className="relative min-w-0 flex-1">
            <span data-chat="placeholder" className="block truncate text-ink/45">
              {chat.placeholder}
            </span>
            {live && (
              // What's being typed, over the placeholder, with its caret — a line too long for the box
              // runs off its left, as a text box's does, so the caret stays in sight
              <span
                data-chat="typed"
                aria-hidden="true"
                className="absolute inset-0 flex items-center justify-end overflow-hidden opacity-0"
              >
                <span className="flex min-w-full shrink-0 items-center">
                  <span data-chat="text" className="whitespace-pre" />
                  <span className="ml-px h-3.5 w-px shrink-0 bg-brand motion-safe:animate-caret" />
                </span>
              </span>
            )}
          </span>
          <span data-chat="send" aria-hidden="true" className="center size-5 shrink-0 rounded-full bg-brand text-paper">
            <RiArrowUpLine className="size-3" />
          </span>
        </p>
      </div>
    </div>
  );
}

const SRC = "/images/ecommerce/meet-zcom";
const share = (value, of) => `${(value / of) * 100}%`;

/** What a card does under the pointer — on a device that has one, and only with motion on */
const MOVE = "transition-transform duration-700 ease-out-expo";
const HOVER = {
  // A cut-out goes its own way (--move-x, --move-y, --turn)
  part: "motion-safe:group-hover:translate-x-(--move-x) motion-safe:group-hover:translate-y-(--move-y) motion-safe:group-hover:rotate-(--turn)",
  // The Ask Zcom card's assistant rises a little (the claw swings by itself: EcommerceMeetZcomClaw)
  ask: "motion-safe:group-hover:-translate-y-3 motion-safe:group-hover:scale-105",
};
/**
 * …or on its own, over and over (an art with `loop`): its cut-outs go their ways and come back,
 * each a `beat` (seconds) after the last, on phones only the art's `reach` of the way — and a card's tags light up meanwhile, a `tag` apart
 */
const LOOP = {
  part: "motion-safe:animate-apart max-md:[--apart:var(--reach,1)]",
  beat: 0.12,
  lit: "motion-safe:animate-lit",
  tag: 0.25,
  // A ring of cut-outs: each flies in from outside the card (--move-x, --move-y), a `step` after
  // the last, the ring goes once round and they fly out again — each turning back to stay upright
  ring: "motion-safe:animate-orbit",
  coin: "motion-safe:animate-orbit-part",
  step: 0.07,
};

/** A cut-out of a card's art, at its place on the canvas. Decorative: the canvas carries the words */
function Part({ art, part, sizes, delay, className }) {
  const [x = 0, y = 0] = part.move ?? [];
  return (
    <Image
      src={`${SRC}/${part.file}.png`}
      alt=""
      width={part.w}
      height={part.h}
      sizes={sizes(part.w)}
      style={{
        left: share(part.x, art.width),
        top: share(part.y, art.height),
        width: share(part.w, art.width),
        "--move-x": share(x, part.w),
        "--move-y": share(y, part.h),
        ...(part.turn && { "--turn": `${part.turn}deg` }),
        ...(art.reach && { "--reach": art.reach }),
        // A ring's cut-out flies in late, but turns in step with its ring
        ...(delay && { animationDelay: art.ring ? `${delay}s, 0s` : `${delay}s` }),
      }}
      className={cn("absolute h-auto max-w-none", MOVE, className)}
    />
  );
}

/**
 * A dark card's art, covering it as one picture would (the canvas keeps the art's shape and is as
 * large as the card needs): the backdrop, and over it what moves — under the pointer, the cut-outs
 * going apart; or on their own, the cut-outs apart and back together in a loop, or flying in to
 * turn in their ring and out again, and the signs' screens changing their symbols (MeetZcomSigns)
 * — zcomCards' `art`
 */
function Art({ art, alt }) {
  const ratio = art.width / art.height;
  // The canvas is 40rem wide at most from md up; on phones, as wide as the card's height needs
  const sizes = (w) =>
    `(min-width: 48rem) ${Math.ceil((w / art.width) * 40)}rem, ${Math.ceil((w / art.width) * Math.max(20, 28 * ratio))}rem`;
  const parts = art.parts?.map((part, index) => (
    <Part
      key={part.file}
      art={art}
      part={part}
      sizes={sizes}
      delay={art.ring ? index * LOOP.step : art.loop ? index * LOOP.beat : 0}
      className={art.ring ? LOOP.coin : art.loop ? LOOP.part : HOVER.part}
    />
  ));
  return (
    <div
      role="img"
      aria-label={alt}
      className={cn(
        "[container-type:size] absolute inset-0 overflow-hidden",
        // Phones: a stage of its own under the words, edge to edge — never under them
        "max-md:relative max-md:inset-auto max-md:order-last max-md:-mx-6 max-md:mt-auto max-md:-mb-6 max-md:h-zcom-art max-md:shrink-0",
      )}
    >
      {/* Covering the card from md up. On phones the whole art in its stage, its edges fading into the
          card — or, a ring of cut-outs (off in the art's corner, its glow running to the art's edges),
          the art set in the card's own corner, only its top and left edges fading */}
      <div
        style={{ "--ratio": ratio, aspectRatio: `${art.width} / ${art.height}` }}
        className={cn(
          "absolute top-1/2 left-1/2 w-[max(100cqw,calc(var(--ratio)*100cqh))] -translate-1/2 max-md:w-[min(100cqw,calc(var(--ratio)*100cqh))]",
          art.ring
            ? "max-md:top-auto max-md:right-0 max-md:bottom-0 max-md:left-auto max-md:translate-0 max-md:mask-t-from-50% max-md:mask-l-from-50%"
            : "max-md:mask-radial-from-80% max-md:mask-radial-to-100% max-md:mask-radial-closest-side",
        )}
      >
        <Image src={`${SRC}/${art.back}.jpg`} alt="" fill sizes={sizes(art.width)} className="object-cover" />
        {art.ring ? (
          <div
            style={{ transformOrigin: `${share(art.ring.at[0], art.width)} ${share(art.ring.at[1], art.height)}` }}
            className={cn("absolute inset-0", LOOP.ring)}
          >
            {parts}
          </div>
        ) : (
          parts
        )}
        {art.signs && <EcommerceMeetZcomSigns art={art} />}
      </div>
    </div>
  );
}

/**
 * One card: its tag, title and line over its art — the light ones with their picture in a corner.
 * Six play on their own, over and over: the puzzle flies apart to the card's corners and fits
 * back together; the zero lifts off its bill as the plan's tags light up, then sets down as they go
 * out; both chats go on live, typed and answered, the AI one in Claude's tab (Chat); the
 * two signs keep changing their symbols, both at once, never the same one (MeetZcomSigns); and the
 * coins fly in from outside the card, turn once round in their ring and fly out again.
 * Under the pointer the assistant rises and the claw swings towards it, beside their chats.
 */
function Card({ card }) {
  const { light } = card;
  return (
    <li
      className={cn(
        "group relative flex w-zcom-card shrink-0 snap-center flex-col overflow-hidden rounded-3xl p-6 md:p-8",
        "min-h-112 md:min-h-0",
        // Phones: room between the words and the art's stage, which sits at the card's foot
        card.art && "max-md:gap-6",
        light ? "bg-linear-to-br from-surface to-glint/60 text-ink" : "bg-void text-paper",
        FRAMES[card.size],
      )}
    >
      {card.art ? (
        <Art art={card.art} alt={card.alt} />
      ) : card.orb ? (
        <EcommerceMeetZcomOrb className={cn("absolute right-0 bottom-0 w-1/2", MOVE, HOVER.ask)} />
      ) : card.claw ? (
        <EcommerceMeetZcomClaw alt={card.alt} className="top-0 right-0 w-1/3 md:w-3/5" />
      ) : (
        <Image
          src={`${SRC}/${card.image}.jpg`}
          alt={card.alt}
          width={620}
          height={690}
          sizes="(min-width: 48rem) 20rem, 50vw"
          className={cn(
            "pointer-events-none absolute h-auto mask-radial-from-55% mask-radial-to-80% object-contain",
            MOVE,
            HOVER[card.size],
            card.size === "ask" && "right-0 bottom-0 w-1/2",
            card.size === "chat" && "top-0 right-0 w-3/5",
          )}
        />
      )}
      <div
        className={cn(
          "relative flex flex-col gap-4",
          !light && "max-w-xs",
          card.size === "chat" && "max-w-3/5 md:max-w-44",
        )}
      >
        <p
          className={cn(
            "flex w-fit items-center gap-2 rounded-full px-2.5 py-1 text-label",
            light ? "bg-paper/80 text-ink" : "bg-paper/10 text-paper/85 ring-1 ring-paper/15",
          )}
        >
          <span aria-hidden="true" className="size-1.5 rounded-full bg-signal" />
          {card.tag}
        </p>
        <h3 className="text-subtitle">
          <ScrambleReveal lines={card.title} sound={false} />
        </h3>
        {card.line && (
          <p className={cn("text-body", LINES[card.size] ?? "max-w-2xs", light ? "text-muted" : "text-mist")}>
            {card.line}
          </p>
        )}
        {card.tags && (
          <ul className="flex flex-wrap gap-1.5">
            {card.tags.map((tag, index) => (
              <li
                key={tag}
                className="relative rounded-full px-2.5 py-1 text-caption text-paper/80 ring-1 ring-paper/20"
              >
                {tag}
                {/* Lit: the same tag, filled in, fading in over it in its turn */}
                <span
                  aria-hidden="true"
                  style={{ animationDelay: `${index * LOOP.tag}s` }}
                  className={cn("absolute inset-0 center rounded-full bg-paper text-void opacity-0", LOOP.lit)}
                >
                  {tag}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {card.chat && (
        <div className={cn("relative mt-auto pt-6", card.size === "ask" ? "md:w-3/5" : "")}>
          <Chat chat={card.chat} live />
        </div>
      )}
    </li>
  );
}

/**
 * Meet Zcom (the eCommerce page's white chapter): what Zcom adds, six cards. From md up, with
 * motion, the screen holds while the cards ride past on a track and the cart rides a line through
 * them — the cart a 3D model built of particles, like the hero's (ParticleShape), which trail behind it as it goes; the line
 * behind it filled in the brand blue, the way ahead dotted. On phones, with motion, the section is
 * pinned (ScrollTrigger) while the scroll carries the row of cards sideways till the last one is in
 * the middle, then lets the page go on; with reduced motion the cards are a row to swipe through.
 * Under the pointer each card plays its own small scene (Card) — CSS alone, by transform and
 * opacity. It covers the page's backdrop.
 */
export default function EcommerceMeetZcom() {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const trackRef = useRef(null);
  const listRef = useRef(null);
  const cartRef = useRef(null);
  const shapeRef = useRef(null);
  const passedRef = useRef(null);
  const aheadRef = useRef(null);
  const [wave, setWave] = useState(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 48rem) and (prefers-reduced-motion: no-preference)", () => {
        const stage = stageRef.current;
        const track = trackRef.current;
        let shape = null;

        // The line, in the track's own coordinates: a gentle wave the length of the track
        const measure = () => {
          const width = track.scrollWidth;
          const height = stage.clientHeight;
          const swing = WAVE.swing * height;
          const length = WAVE.length * stage.clientWidth;
          const y = (x) => WAVE.middle * height + swing * Math.sin((x / length) * Math.PI * 2 + 0.6);
          const points = Array.from({ length: WAVE.points + 1 }, (_, i) => (i / WAVE.points) * width);
          const d = points.map((x, i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y(x).toFixed(1)}`).join(" ");
          // The cart sets off at its place on the screen and ends in the middle of the room after the last card
          const from = WAVE.cart * stage.clientWidth;
          const to = stage.clientWidth - parseFloat(getComputedStyle(listRef.current).paddingRight) / 2;
          shape = { width, height, y, length, swing, from, to };
          setWave({ width, height, d });
          return width - stage.clientWidth;
        };
        let distance = measure();

        const place = (progress) => {
          if (!shape) return;
          const shift = distance * progress;
          gsap.set(track, { x: -shift });
          // The line slides under the cart, which crosses the screen meanwhile: at the end, it's at the line's
          const on = shape.from + (shape.to - shape.from) * progress;
          const at = shift + on;
          const slope =
            ((shape.swing * Math.PI * 2) / shape.length) * Math.cos((at / shape.length) * Math.PI * 2 + 0.6);
          const rotation = (Math.atan(slope) * 180) / Math.PI;
          if (cartRef.current) gsap.set(cartRef.current, { x: on, y: shape.y(at), rotation });
          // How far it's ridden along the line — its speed shakes its particles loose — and how it's turned (ParticleShape)
          shapeRef.current?.ride(at, rotation);
          passedRef.current?.setAttribute("width", String(at));
          aheadRef.current?.setAttribute("x", String(at));
        };

        const trigger = ScrollTrigger.create({
          trigger: sectionRef.current,
          start: "top top",
          end: "bottom bottom",
          onUpdate: (self) => place(self.progress),
          onRefresh: (self) => {
            distance = measure();
            place(self.progress);
          },
        });
        place(trigger.progress);
        return () => setWave(null);
      });

      // Phones, with motion: the section is pinned while the scroll carries the row of cards sideways,
      // card after card, till the last stands in the middle — then the page carries on down
      mm.add("(max-width: 47.99rem) and (prefers-reduced-motion: no-preference)", () => {
        const stage = stageRef.current;
        const list = listRef.current;
        const distance = () => Math.max(0, list.offsetWidth - stage.clientWidth);
        ScrollTrigger.create({
          trigger: stage,
          start: "top top",
          end: () => `+=${distance()}`,
          pin: true,
          anticipatePin: 1,
          scrub: true,
          invalidateOnRefresh: true,
          animation: gsap.to(list, { x: () => -distance(), ease: "none" }),
        });
      });
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} className="relative bg-paper text-ink md:motion-safe:h-zcom-track">
      {/* Phones with motion: a screen of its own, the words and the row centred in it, for the pin */}
      <div
        ref={stageRef}
        className="relative overflow-hidden py-section max-md:motion-safe:flex max-md:motion-safe:h-screen max-md:motion-safe:flex-col max-md:motion-safe:justify-center-safe md:motion-safe:sticky md:motion-safe:top-0 md:motion-safe:h-screen md:motion-safe:py-0"
      >
        <div className="container md:motion-safe:absolute md:motion-safe:top-24 md:motion-safe:left-0">
          <h2 className="text-title">
            <ScrambleReveal lines={["Meet Zcom."]} />
          </h2>
          <p className="mt-3 text-body text-muted md:max-w-sm">
            A store designed only for you, a team that runs it, and AI that helps it sell. One monthly plan.
          </p>
        </div>

        <div ref={trackRef} className="relative md:motion-safe:h-full">
          {wave && (
            // The line, behind the cards: filled in blue up to the cart, dotted from there on
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 overflow-visible"
              width={wave.width}
              height={wave.height}
            >
              <defs>
                <clipPath id="zcom-passed">
                  <rect ref={passedRef} x="0" y="0" width="0" height={wave.height} />
                </clipPath>
                <clipPath id="zcom-ahead">
                  <rect ref={aheadRef} x="0" y="0" width={wave.width} height={wave.height} />
                </clipPath>
              </defs>
              <path
                d={wave.d}
                fill="none"
                className="stroke-brand"
                strokeWidth="12"
                strokeLinecap="round"
                clipPath="url(#zcom-passed)"
              />
              <path
                d={wave.d}
                fill="none"
                className="stroke-ink/25"
                strokeWidth="3"
                strokeDasharray="1 7"
                strokeLinecap="round"
                clipPath="url(#zcom-ahead)"
              />
            </svg>
          )}
          <ul
            ref={listRef}
            className={cn(
              "no-scrollbar flex snap-x snap-mandatory gap-grid overflow-x-auto px-zcom-inset pt-stack md:px-gutter",
              // Phones with motion: the whole row, carried sideways by the pinned scroll — not swiped
              "max-md:motion-safe:w-max max-md:motion-safe:snap-none max-md:motion-safe:overflow-visible",
              "md:motion-reduce:flex-wrap md:motion-reduce:overflow-visible",
              "md:motion-safe:pr-zcom-tail md:motion-safe:h-full md:motion-safe:w-max md:motion-safe:snap-none md:motion-safe:items-center md:motion-safe:gap-24 md:motion-safe:overflow-visible md:motion-safe:pt-0 md:motion-safe:pl-zcom-lead",
            )}
          >
            {zcomCards.map((card) => (
              <Card key={card.tag} card={card} />
            ))}
          </ul>
        </div>

        {/* The cart, riding the line: across the screen, from its start to the line's end */}
        {wave && (
          <div ref={cartRef} aria-hidden="true" className="pointer-events-none absolute top-0 left-0">
            {/*
             * A 3D model built of particles, like the hero's, on a canvas half as large again as the
             * cart's box: room for the ones that stray. Without WebGL, its picture.
             */}
            <div className="relative aspect-6/5 w-40 -translate-x-1/2 -translate-y-4/5">
              <ParticleShape
                ref={shapeRef}
                shape="trolley"
                className="absolute -top-1/4 -left-1/4 size-3/2 max-w-none"
                fallback={
                  <Image
                    src="/images/ecommerce/meet-zcom/cart.png"
                    alt=""
                    width={480}
                    height={400}
                    sizes="10rem"
                    className="absolute inset-0 size-full"
                  />
                }
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
