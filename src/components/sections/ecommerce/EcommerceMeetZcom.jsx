"use client";

import { RiArrowUpLine } from "@remixicon/react";
import Image from "next/image";
import { useRef, useState } from "react";
import { zcomCards } from "@/data/zcom";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cn } from "@/utils/cn";

/** Each card's frame on the track (desktop), and how far it sits off the middle — they step up and down */
const FRAMES = {
  wide: "md:w-160 md:h-104 md:-translate-y-8",
  tall: "md:w-104 md:h-140 md:translate-y-10",
  ask: "md:w-160 md:h-128 md:-translate-y-6",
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

/** A chat with the store, as live text. With `replay`, its messages come in again, one after another, under the pointer */
function Chat({ chat, replay }) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-paper p-3 text-caption text-ink shadow-xl shadow-ink/10">
      {chat.title && (
        <p className="flex items-center gap-1.5 px-1 text-ink/80">
          <span aria-hidden="true" className="size-3 rounded-full bg-brand/40" />
          {chat.title} <span className="text-ink/45">· {chat.note}</span>
        </p>
      )}
      {chat.messages.map(([who, text], index) => (
        <p
          key={text}
          style={replay ? { animationDelay: `${index * STEP}s` } : undefined}
          className={cn(
            "max-w-4/5 rounded-xl px-3 py-2",
            who === "you" ? "self-end bg-brand text-paper" : "self-start bg-surface text-ink",
            replay && "motion-safe:group-hover:animate-rise",
          )}
        >
          {text}
        </p>
      ))}
      <p className="flex items-center justify-between rounded-full px-3 py-1.5 text-ink/45 ring-1 ring-brand/40">
        {chat.placeholder}
        <span aria-hidden="true" className="center size-5 rounded-full bg-brand text-paper">
          <RiArrowUpLine className="size-3" />
        </span>
      </p>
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
  // The ring goes round (--turn), each thing on it turning back to stay upright
  ring: "duration-1000 motion-safe:group-hover:rotate-(--turn)",
  upright: "duration-1000 motion-safe:group-hover:-rotate-(--turn)",
  // The light cards' pictures: the assistant rises a little, the claw swings on its rod
  ask: "motion-safe:group-hover:-translate-y-3 motion-safe:group-hover:scale-105",
  chat: "origin-top motion-safe:group-hover:animate-sway",
};
/** One after another: the tags light up, the chat's messages come in */
const STEPS = ["delay-0", "delay-100", "delay-200", "delay-300"];
const STEP = 0.14;

/** A cut-out of a card's art, at its place on the canvas. Decorative: the canvas carries the words */
function Part({ art, part, sizes, className }) {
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
      }}
      className={cn("absolute h-auto max-w-none", MOVE, className)}
    />
  );
}

/**
 * A dark card's art, covering it as one picture would (the canvas keeps the art's shape and is as
 * large as the card needs): the backdrop, and over it what moves under the pointer — the cut-outs
 * going apart, or round their ring; the screens going dark in turn (zcomCards' `art`)
 */
function Art({ art, alt }) {
  const ratio = art.width / art.height;
  // The canvas is 40rem wide at most from md up; on phones, as wide as the card's height needs
  const sizes = (w) =>
    `(min-width: 48rem) ${Math.ceil((w / art.width) * 40)}rem, ${Math.ceil((w / art.width) * Math.max(20, 28 * ratio))}rem`;
  const parts = art.parts?.map((part) => (
    <Part key={part.file} art={art} part={part} sizes={sizes} className={art.ring ? HOVER.upright : HOVER.part} />
  ));
  return (
    <div role="img" aria-label={alt} className="[container-type:size] absolute inset-0 overflow-hidden">
      <div
        style={{ width: `max(100cqw, ${ratio * 100}cqh)`, aspectRatio: `${art.width} / ${art.height}` }}
        className="absolute top-1/2 left-1/2 -translate-1/2"
      >
        <Image src={`${SRC}/${art.back}.jpg`} alt="" fill sizes={sizes(art.width)} className="object-cover" />
        {art.ring ? (
          <div
            style={{
              transformOrigin: `${share(art.ring.at[0], art.width)} ${share(art.ring.at[1], art.height)}`,
              "--turn": `${art.ring.turn}deg`,
            }}
            className={cn("absolute inset-0", MOVE, HOVER.ring)}
          >
            {parts}
          </div>
        ) : (
          parts
        )}
        {art.lights?.map((corners, index) => {
          const xs = corners.map(([x]) => x);
          const ys = corners.map(([, y]) => y);
          const [left, top] = [Math.min(...xs), Math.min(...ys)];
          const [width, height] = [Math.max(...xs) - left, Math.max(...ys) - top];
          return (
            <span
              key={corners.join()}
              style={{
                left: share(left, art.width),
                top: share(top, art.height),
                width: share(width, art.width),
                height: share(height, art.height),
                clipPath: `polygon(${corners.map(([x, y]) => `${share(x - left, width)} ${share(y - top, height)}`).join(", ")})`,
              }}
              className={cn(
                "absolute bg-void opacity-0",
                index % 2 ? "motion-safe:group-hover:animate-sign-late" : "motion-safe:group-hover:animate-sign",
              )}
            />
          );
        })}
      </div>
    </div>
  );
}

/**
 * One card: its tag, title and line over its art — the light ones with their picture in a corner.
 * Under the pointer each does its own thing: the puzzle comes apart, the zero lifts off its bill
 * as the plan's tags light up, the assistant rises as its chat plays through, the claw swings as
 * the chat changes hands, the signs take turns, the coins go round.
 */
function Card({ card }) {
  const { light } = card;
  return (
    <li
      className={cn(
        "group relative flex w-4/5 shrink-0 snap-start flex-col overflow-hidden rounded-3xl p-6 md:p-8",
        "min-h-112 md:min-h-0",
        light ? "bg-linear-to-br from-surface to-glint/60 text-ink" : "bg-void text-paper",
        FRAMES[card.size],
      )}
    >
      {card.art ? (
        <Art art={card.art} alt={card.alt} />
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
      <div className={cn("relative flex flex-col gap-4", !light && "max-w-xs", card.size === "chat" && "max-w-44")}>
        <p
          className={cn(
            "flex w-fit items-center gap-2 rounded-full px-2.5 py-1 text-label",
            light ? "bg-paper/80 text-ink" : "bg-paper/10 text-paper/85 ring-1 ring-paper/15",
          )}
        >
          <span aria-hidden="true" className="size-1.5 rounded-full bg-signal" />
          {card.tag}
        </p>
        <h3 className="h4 leading-tight">
          {card.title.map((line, index) => (
            <span key={line} className="block">
              {line}
              {index < card.title.length - 1 && " "}
            </span>
          ))}
        </h3>
        {card.line && (
          <p className={cn("max-w-2xs text-caption", light ? "text-ink/65" : "text-paper/70")}>{card.line}</p>
        )}
        {card.tags && (
          <ul className="flex flex-wrap gap-1.5">
            {card.tags.map((tag, index) => (
              <li
                key={tag}
                className={cn(
                  "rounded-full px-2.5 py-1 text-caption text-paper/80 ring-1 ring-paper/20 transition-colors duration-300",
                  "motion-safe:group-hover:bg-paper motion-safe:group-hover:text-void",
                  STEPS[index % STEPS.length],
                )}
              >
                {tag}
              </li>
            ))}
          </ul>
        )}
      </div>
      {card.chat && (
        <div className={cn("relative mt-auto pt-6", card.size === "ask" ? "md:w-3/5" : "")}>
          {card.chat.tabs && (
            <p className="mb-2 flex gap-1.5 text-caption">
              <span className="rounded-full bg-ink px-3 py-1 text-paper transition-colors duration-300 motion-safe:group-hover:bg-paper/80 motion-safe:group-hover:text-ink">
                {card.chat.tabs[0]}
              </span>
              <span className="rounded-full bg-paper/80 px-3 py-1 transition-colors duration-300 motion-safe:group-hover:bg-ink motion-safe:group-hover:text-paper">
                {card.chat.tabs[1]}
              </span>
            </p>
          )}
          <Chat chat={card.chat} replay={card.size === "ask"} />
        </div>
      )}
    </li>
  );
}

/**
 * Meet Zcom (the eCommerce page's white chapter): what Zcom adds, six cards. From md up, with
 * motion, the screen holds while the cards ride past on a track and the cart rides a line through
 * them — the line behind it filled in the brand blue, the way ahead dotted. On phones (and with
 * reduced motion) the cards are a row to swipe through. Under the pointer each card plays its own
 * small scene (Card) — CSS alone, by transform and opacity. It covers the page's backdrop.
 */
export default function EcommerceMeetZcom() {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const trackRef = useRef(null);
  const listRef = useRef(null);
  const cartRef = useRef(null);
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
          if (cartRef.current)
            gsap.set(cartRef.current, {
              x: on,
              y: shape.y(at),
              rotation: (Math.atan(slope) * 180) / Math.PI,
            });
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
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} className="relative bg-paper text-ink md:motion-safe:h-zcom-track">
      <div
        ref={stageRef}
        className="relative overflow-hidden py-section md:motion-safe:sticky md:motion-safe:top-0 md:motion-safe:h-svh md:motion-safe:py-0"
      >
        <div className="container md:motion-safe:absolute md:motion-safe:top-24 md:motion-safe:left-0">
          <h2 className="h5 secondary-font" data-heading-effect>
            Meet Zcom.
          </h2>
          <p className="mt-3 max-w-sm text-body text-muted">
            Every platform gives you the basics. Zcom adds a team and intelligence to help you grow.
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
              "no-scrollbar flex snap-x snap-mandatory gap-grid overflow-x-auto px-gutter pt-stack",
              "md:motion-reduce:flex-wrap md:motion-reduce:overflow-visible",
              "md:motion-safe:h-full md:motion-safe:w-max md:motion-safe:snap-none md:motion-safe:items-center md:motion-safe:gap-24 md:motion-safe:overflow-visible md:motion-safe:pt-0 md:motion-safe:pr-zcom-tail md:motion-safe:pl-zcom-lead",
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
            <Image
              src="/images/ecommerce/meet-zcom/cart.png"
              alt=""
              width={480}
              height={400}
              sizes="10rem"
              className="h-auto w-40 -translate-x-1/2 -translate-y-4/5"
            />
          </div>
        )}
      </div>
    </section>
  );
}
