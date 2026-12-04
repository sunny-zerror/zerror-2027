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
 * swings, how long a swing is (a share of the screen's width); and where on the screen the cart rides
 */
const WAVE = { middle: 0.74, swing: 0.12, length: 0.95, cart: 0.27, points: 160 };

function Chat({ chat }) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-paper p-3 text-caption text-ink shadow-xl shadow-ink/10">
      {chat.title && (
        <p className="flex items-center gap-1.5 px-1 text-ink/80">
          <span aria-hidden="true" className="size-3 rounded-full bg-brand/40" />
          {chat.title} <span className="text-ink/45">· {chat.note}</span>
        </p>
      )}
      {chat.messages.map(([who, text]) => (
        <p
          key={text}
          className={cn(
            "max-w-4/5 rounded-xl px-3 py-2",
            who === "you" ? "self-end bg-brand text-paper" : "self-start bg-surface text-ink",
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

/** One card: its tag, title and line over its art — the light ones with their art in a corner */
function Card({ card }) {
  const { light } = card;
  return (
    <li
      className={cn(
        "relative flex w-4/5 shrink-0 snap-start flex-col overflow-hidden rounded-3xl p-6 md:p-8",
        "min-h-112 md:min-h-0",
        light ? "bg-linear-to-br from-surface to-glint/60 text-ink" : "bg-void text-paper",
        FRAMES[card.size],
      )}
    >
      <Image
        src={`/images/ecommerce/meet-zcom/${card.image}.jpg`}
        alt={card.alt}
        fill={!light}
        width={light ? 620 : undefined}
        height={light ? 690 : undefined}
        sizes="(min-width: 48rem) 40rem, 80vw"
        className={cn(
          light
            ? "pointer-events-none absolute h-auto mask-radial-from-55% mask-radial-to-80% object-contain"
            : "object-cover",
          card.size === "ask" && "right-0 bottom-0 w-1/2",
          card.size === "chat" && "top-0 right-0 w-3/5",
        )}
      />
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
            {card.tags.map((tag) => (
              <li key={tag} className="rounded-full px-2.5 py-1 text-caption text-paper/80 ring-1 ring-paper/20">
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
              <span className="rounded-full bg-ink px-3 py-1 text-paper">{card.chat.tabs[0]}</span>
              <span className="rounded-full bg-paper/80 px-3 py-1">{card.chat.tabs[1]}</span>
            </p>
          )}
          <Chat chat={card.chat} />
        </div>
      )}
    </li>
  );
}

/**
 * Meet Zcom (the eCommerce page's white chapter): what Zcom adds, six cards. From md up, with
 * motion, the screen holds while the cards ride past on a track and the cart rides a line through
 * them — the line behind it filled in the brand blue, the way ahead dotted. On phones (and with
 * reduced motion) the cards are a row to swipe through. It covers the page's backdrop.
 */
export default function EcommerceMeetZcom() {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const trackRef = useRef(null);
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
          shape = { width, height, y, length, swing };
          setWave({ width, height, d });
          return width - stage.clientWidth;
        };
        let distance = measure();

        const place = (progress) => {
          if (!shape) return;
          const shift = distance * progress;
          gsap.set(track, { x: -shift });
          // The cart stays put on the screen; the line slides under it
          const at = shift + WAVE.cart * stage.clientWidth;
          const slope =
            ((shape.swing * Math.PI * 2) / shape.length) * Math.cos((at / shape.length) * Math.PI * 2 + 0.6);
          if (cartRef.current)
            gsap.set(cartRef.current, {
              x: WAVE.cart * stage.clientWidth,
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
            className={cn(
              "no-scrollbar flex snap-x snap-mandatory gap-grid overflow-x-auto px-gutter pt-stack",
              "md:motion-reduce:flex-wrap md:motion-reduce:overflow-visible",
              "md:motion-safe:h-full md:motion-safe:snap-none md:motion-safe:items-center md:motion-safe:gap-24 md:motion-safe:overflow-visible md:motion-safe:px-zcom-lead md:motion-safe:pt-0",
            )}
          >
            {zcomCards.map((card) => (
              <Card key={card.image} card={card} />
            ))}
          </ul>
        </div>

        {/* The cart, riding the line where the screen holds it */}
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
