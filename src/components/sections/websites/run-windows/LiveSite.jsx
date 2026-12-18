"use client";

import { RiAddLine, RiArrowDownLine, RiArrowRightUpLine } from "@remixicon/react";
import Image from "next/image";
import { useId, useRef } from "react";
import { liveSite } from "@/data/runWindows";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cn } from "@/utils/cn";

const { name, links, bag, hero, marquee, manifesto, newIn, categories, story, bestsellers, lookbook, footer } =
  liveSite;

/** The manifesto's words */
const WORDS = manifesto.text.split(" ");

/** A chapter's label: (01) — Our idea */
function Label({ className, children }) {
  return <p className={cn("text-shop-small tracking-widest uppercase", className)}>{children}</p>;
}

/** A photo filling its box — with `parallax`, a little taller than it, to move slower than the page */
function Photo({ item, sizes, className, parallax = false, children, ...props }) {
  return (
    <div className={cn("relative overflow-hidden", className)} {...props}>
      <div
        data-parallax={parallax || undefined}
        className={cn("absolute inset-x-0", parallax ? "-top-16 -bottom-16" : "inset-y-0")}
      >
        <Image src={item.image} alt={item.alt} fill sizes={sizes} className="cover" />
      </div>
      {children}
    </div>
  );
}

/** The hero's round badge (place it with `className`, absolutely): its line round the rim, turning, an arrow down the middle */
function Badge({ className }) {
  const id = useId();
  return (
    <span className={cn("center", className)}>
      <svg data-badge viewBox="0 0 100 100" className="absolute inset-0">
        <defs>
          <path id={id} d="M50 50m-38 0a38 38 0 1 1 76 0a38 38 0 1 1-76 0" />
        </defs>
        <text fontSize="8.6" letterSpacing="1.5" className="fill-current uppercase">
          <textPath href={`#${id}`}>{hero.badge}</textPath>
        </text>
      </svg>
      <RiArrowDownLine className="size-1/4" />
    </span>
  );
}

/**
 * nobo.'s live site, the whole homepage, scrolling inside the Care window (`scroller`, a size
 * container: a screen of it is h-site-screen) — an award-style shop that scrolls straight through,
 * nothing pinned or sticky (the user's call, 2026-12-18): the hero's photo opening out between huge
 * italic lines, a marquee, the manifesto lighting up word by word, the week's pieces in a staggered
 * grid, the three edits, the story with its figures counting up, the bestsellers, the lookbook
 * drifting at three speeds, and the footer's wordmark rising. Laid out for a phone with `phone`.
 * Hover targets carry data-cursor: CareApp's cursor reads it.
 */
export default function LiveSite({ scroller, phone }) {
  const rootRef = useRef(null);

  useGSAP(
    () => {
      const box = scroller.current;
      const q = gsap.utils.selector(rootRef);
      const on = (trigger, extra) => ({ trigger, scroller: box, ...extra });

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // The hero opening: the photo opens out from its middle as it settles, the lines rise, the rest fades up
        gsap
          .timeline({ defaults: { ease: "expo.out" } })
          .from(q("[data-hero-photo]"), { clipPath: "inset(45% 45% 45% 45%)", duration: 1.8 }, 0)
          .from(q("[data-hero-photo] img"), { scale: 1.3, duration: 2.2 }, 0)
          .from(q("[data-hero-line]"), { yPercent: 110, duration: 1.4, stagger: 0.12 }, 0.25)
          .from(q("[data-hero-fade]"), { opacity: 0, y: 24, duration: 1.2, stagger: 0.08 }, 0.7);
        gsap.to(q("[data-badge]"), {
          rotation: 360,
          duration: 18,
          ease: "none",
          repeat: -1,
          transformOrigin: "50% 50%",
        });

        // The manifesto, word by word as it scrolls through
        gsap.fromTo(
          q("[data-word]"),
          { opacity: 0.12 },
          {
            opacity: 1,
            stagger: 0.1,
            ease: "none",
            scrollTrigger: on(q("[data-manifesto]")[0], { start: "top 80%", end: "bottom 40%", scrub: true }),
          },
        );

        // Photos moving a little slower than their frames
        q("[data-parallax]").forEach((image) =>
          gsap.fromTo(
            image,
            { yPercent: -8 },
            {
              yPercent: 8,
              ease: "none",
              scrollTrigger: on(image.parentElement, { start: "top bottom", end: "bottom top", scrub: true }),
            },
          ),
        );

        // The lookbook's columns, each at its own speed
        q("[data-drift]").forEach((column) => {
          const drift = Number(column.dataset.drift);
          gsap.fromTo(
            column,
            { yPercent: drift },
            {
              yPercent: -drift,
              ease: "none",
              scrollTrigger: on(column.parentElement, { start: "top bottom", end: "bottom top", scrub: true }),
            },
          );
        });

        // The story's figures counting up as they come into view
        q("[data-count]").forEach((figure) => {
          const counter = { value: 0 };
          figure.textContent = "0";
          gsap.to(counter, {
            value: Number(figure.dataset.count),
            duration: 2,
            ease: "expo.out",
            onUpdate: () => (figure.textContent = Math.round(counter.value)),
            scrollTrigger: on(figure, { start: "top 92%" }),
          });
        });

        // Blocks rising into place, and the footer's wordmark letter by letter
        q("[data-rise]").forEach((block) =>
          gsap.from(block, {
            y: 60,
            opacity: 0,
            duration: 1.3,
            ease: "expo.out",
            scrollTrigger: on(block, { start: "top 92%" }),
          }),
        );
        gsap.from(q("[data-wordmark] span"), {
          yPercent: 100,
          duration: 1.4,
          ease: "expo.out",
          stagger: 0.07,
          scrollTrigger: on(q("[data-wordmark]")[0], { start: "top 98%" }),
        });
      });

      // Measured again once the window has finished opening
      const timer = setTimeout(() => ScrollTrigger.refresh(), 700);
      return () => clearTimeout(timer);
    },
    { scope: rootRef, dependencies: [phone] },
  );

  const gutter = phone ? "px-5" : "px-10";

  return (
    <div
      ref={rootRef}
      className={cn("relative bg-shop-cream secondary-font text-ink", phone ? "shop-frame-phone" : "shop-frame")}
    >
      {/* The menu, over the hero */}
      <div
        className={cn(
          "absolute inset-x-0 top-0 z-20 flex items-center justify-between text-shop-cream",
          gutter,
          phone ? "h-14" : "h-20",
        )}
      >
        <span className="accent-font text-shop-title italic">{name}</span>
        {!phone && (
          <span className="flex gap-10 text-shop-small tracking-widest uppercase">
            {links.map((link) => (
              <span key={link}>{link}</span>
            ))}
          </span>
        )}
        <span className="flex items-center gap-6 text-shop-small tracking-widest uppercase">
          Bag ({bag})
          <span className="flex flex-col gap-1.5">
            <span className="h-px w-6 bg-shop-cream" />
            <span className="h-px w-4 self-end bg-shop-cream" />
          </span>
        </span>
      </div>

      {/* Hero */}
      <section className="relative h-site-screen overflow-hidden bg-ink text-shop-cream">
        <div
          data-hero-photo
          className={cn("absolute", phone ? "inset-x-5 top-20 h-1/2" : "top-1/2 left-1/2 h-3/4 w-2/5 -translate-1/2")}
        >
          <Photo item={hero} sizes="(min-width: 48rem) 40vw, 90vw" parallax className="size-full" />
        </div>
        <p
          className={cn(
            "absolute accent-font italic mix-blend-difference",
            phone ? "bottom-36 left-5 text-shop-hero" : "top-1/4 left-10 text-shop-display",
          )}
        >
          <span className="block overflow-hidden pb-2">
            <span data-hero-line className="block">
              {hero.lines[0]}
            </span>
          </span>
          {phone && (
            <span className="block overflow-hidden pb-2">
              <span data-hero-line className="block">
                {hero.lines[1]}
              </span>
            </span>
          )}
        </p>
        {!phone && (
          <p className="absolute right-10 bottom-1/4 accent-font text-shop-display italic mix-blend-difference">
            <span className="block overflow-hidden pb-2">
              <span data-hero-line className="block">
                {hero.lines[1]}
              </span>
            </span>
          </p>
        )}
        <p
          data-hero-fade
          className={cn(
            "absolute max-w-64 text-shop-body text-shop-cream/80",
            phone ? "bottom-18 left-5" : "bottom-28 left-10",
          )}
        >
          {hero.text}
        </p>
        <Badge
          className={cn("absolute text-shop-cream", phone ? "top-18 right-8 size-20" : "top-28 right-14 size-28")}
        />
        <div
          data-hero-fade
          className={cn(
            "absolute bottom-6 flex justify-between text-shop-small tracking-widest text-shop-cream/70 uppercase",
            phone ? "inset-x-5" : "inset-x-10",
          )}
        >
          <span>{hero.season}</span>
          {!phone && <span>{hero.fabrics}</span>}
          <span className="flex items-center gap-2">
            {hero.scroll}
            <RiArrowDownLine className="size-3.5 animate-bounce motion-reduce:animate-none" />
          </span>
        </div>
      </section>

      {/* Marquee */}
      <div className={cn("overflow-hidden", phone ? "py-8" : "py-14")}>
        <div className="-rotate-2 bg-shop-clay py-4 text-shop-cream">
          <div className="flex w-max animate-marquee motion-reduce:animate-none">
            {[0, 1].map((copy) => (
              <span key={copy} className="flex">
                {[...marquee, ...marquee].map((word, index) => (
                  <span
                    key={index}
                    className={cn(
                      "flex items-center accent-font italic",
                      phone ? "gap-5 pr-5 text-shop-headline" : "gap-10 pr-10 text-shop-display",
                    )}
                  >
                    {word}
                    <span className={cn("rounded-full bg-shop-cream", phone ? "size-2" : "size-4")} />
                  </span>
                ))}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* (01) Manifesto */}
      <section className={cn("grid", gutter, phone ? "gap-6 py-16" : "grid-cols-4 gap-10 py-32")}>
        <Label className="text-shop-clay">{manifesto.label}</Label>
        <div
          data-manifesto
          className={cn("col-span-3", phone ? "text-shop-headline leading-tight" : "text-shop-statement")}
        >
          {WORDS.map((word, index) => {
            const photo = manifesto.photos.find((item) => item.after === index);
            return (
              <span key={index}>
                <span data-word>{word}</span>{" "}
                {photo && (
                  <Photo
                    item={photo}
                    sizes="8rem"
                    className={cn("mr-2 inline-block rounded-full align-middle", phone ? "h-8 w-16" : "h-12 w-26")}
                  />
                )}
              </span>
            );
          })}
        </div>
      </section>

      {/* (02) The week's pieces, in a staggered grid */}
      <section className={cn("bg-ink text-shop-cream", gutter, phone ? "py-16" : "py-32")}>
        <div className="flex items-end justify-between gap-4">
          <div>
            <Label className="text-shop-clay">{newIn.label}</Label>
            <p className={cn("mt-3 accent-font italic", phone ? "text-shop-hero" : "text-shop-display")}>
              {newIn.title}
            </p>
          </div>
          <span className="text-shop-small tracking-widest uppercase underline underline-offset-4">{newIn.more}</span>
        </div>
        <ul
          className={cn(
            "grid items-start",
            phone ? "mt-8 grid-cols-2 gap-x-3 gap-y-8" : "mt-16 grid-cols-4 gap-x-6 gap-y-14",
          )}
        >
          {newIn.items.map((item, index) => (
            <li
              key={item.name}
              data-rise
              data-cursor="View"
              className={cn("group", index % 2 === 1 && (phone ? "mt-10" : "mt-24"))}
            >
              <div className="relative aspect-3/4 overflow-hidden bg-paper">
                <Image
                  src={item.image}
                  alt={item.alt}
                  fill
                  sizes="25vw"
                  className="cover transition-transform duration-1000 ease-out-expo group-hover:scale-108"
                />
                {item.tag && (
                  <span className="absolute top-3 left-3 bg-shop-clay px-2 py-1 text-shop-tiny tracking-widest text-shop-cream uppercase">
                    {item.tag}
                  </span>
                )}
              </div>
              <p className="mt-3 flex justify-between gap-3 text-shop-small">
                <span>{item.name}</span>
                <span className="text-shop-cream/60">{item.price}</span>
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* (03) The edits, side by side (one under another on a phone) */}
      <section className={cn(gutter, phone ? "py-16" : "py-32")}>
        <div className={cn("flex", phone ? "flex-col gap-4" : "items-end justify-between gap-10")}>
          <div>
            <Label className="text-shop-clay">{categories.label}</Label>
            <p className={cn("mt-3 accent-font italic", phone ? "text-shop-hero" : "text-shop-display")}>
              {categories.title}
            </p>
          </div>
          <p className="max-w-72 text-shop-body text-muted">{categories.text}</p>
        </div>
        <div className={cn("grid items-start", phone ? "mt-8 gap-4" : "mt-14 grid-cols-3 gap-6")}>
          {categories.items.map((item, index) => (
            <Photo
              key={item.name}
              item={item}
              sizes={phone ? "100vw" : "33vw"}
              parallax
              data-rise
              data-cursor={categories.action}
              className={cn("group", phone ? "aspect-4/5" : "aspect-3/4", !phone && index === 1 && "mt-16")}
            >
              <span className="absolute inset-0 bg-linear-to-t from-ink/70 via-transparent to-transparent" />
              <span className="absolute top-5 left-5 text-shop-small tracking-widest text-shop-cream">
                0{index + 1}
              </span>
              <span className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-3 text-shop-cream">
                <span className="accent-font text-shop-hero italic">{item.name}</span>
                <span className="flex shrink-0 items-center gap-2 rounded-full border border-shop-cream/60 px-4 py-2 text-shop-tiny tracking-widest uppercase transition-colors duration-500 group-hover:bg-shop-cream group-hover:text-ink">
                  {item.count}
                  <RiArrowRightUpLine className="size-3.5" />
                </span>
              </span>
            </Photo>
          ))}
        </div>
      </section>

      {/* (04) Story, with its figures */}
      <section className={cn("grid", gutter, phone ? "gap-8 py-16" : "grid-cols-12 gap-10 py-32")}>
        <Photo
          item={story}
          sizes="40vw"
          parallax
          data-cursor="View"
          className={phone ? "aspect-4/5" : "col-span-5 h-170"}
        />
        <div className={cn("flex flex-col justify-between gap-10", !phone && "col-span-6 col-start-7 py-2")}>
          <div data-rise>
            <Label className="text-shop-clay">{story.label}</Label>
            <p className={cn("mt-6 accent-font italic", phone ? "text-shop-hero" : "text-shop-display")}>
              {story.title}
            </p>
            <p className="mt-6 max-w-110 text-shop-body text-muted">{story.text}</p>
          </div>
          <dl className="grid grid-cols-3 gap-4 border-t border-ink/15 pt-6">
            {story.stats.map((stat) => (
              <div key={stat.label}>
                <dd className={cn("accent-font italic", phone ? "text-shop-headline" : "text-shop-hero")}>
                  <span data-count={stat.value}>{stat.value}</span>
                  {stat.suffix}
                </dd>
                <dt className="mt-2 text-shop-small text-muted">{stat.label}</dt>
              </div>
            ))}
          </dl>
          <span className="flex items-center gap-3 self-start rounded-full bg-ink px-6 py-3.5 text-shop-small tracking-widest text-shop-cream uppercase">
            {story.action}
            <RiArrowRightUpLine className="size-4" />
          </span>
        </div>
      </section>

      {/* (05) Bestsellers */}
      <section className={cn(gutter, phone ? "pb-16" : "pb-32")}>
        <div className="flex items-end justify-between border-b border-ink/15 pb-5">
          <div>
            <Label className="text-shop-clay">{bestsellers.label}</Label>
            <p className={cn("mt-3 accent-font italic", phone ? "text-shop-headline" : "text-shop-statement")}>
              {bestsellers.title}
            </p>
          </div>
          <span className="text-shop-small tracking-widest uppercase underline underline-offset-4">
            {bestsellers.more}
          </span>
        </div>
        <ul className={cn("grid", phone ? "mt-6 grid-cols-2 gap-x-3 gap-y-8" : "mt-10 grid-cols-4 gap-5")}>
          {bestsellers.items.map((item, index) => (
            <li key={item.name} data-rise data-cursor="View" className="group">
              <div className="relative aspect-3/4 overflow-hidden bg-paper">
                <Image
                  src={item.image}
                  alt={item.alt}
                  fill
                  sizes="25vw"
                  className="cover transition-transform duration-1000 ease-out-expo group-hover:scale-108"
                />
                <span className="absolute top-3 left-3 text-shop-tiny tracking-widest">0{index + 1}</span>
                <span className="absolute inset-x-0 bottom-0 flex translate-y-full items-center justify-between bg-ink px-4 py-3 text-shop-small tracking-widest text-shop-cream uppercase transition-transform duration-500 ease-out-expo group-hover:translate-y-0">
                  {bestsellers.action}
                  <RiAddLine className="size-4" />
                </span>
              </div>
              <p className="mt-3 flex justify-between gap-3 text-shop-small">
                <span>{item.name}</span>
                <span className="text-muted">{item.price}</span>
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* (06) Lookbook, then the footer */}
      <section className={cn("overflow-hidden bg-ink text-shop-cream", gutter, phone ? "pt-16" : "pt-32")}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Label className="text-shop-clay">{lookbook.label}</Label>
          <p className={cn("accent-font italic", phone ? "text-shop-headline" : "text-shop-display")}>
            {lookbook.title}
          </p>
        </div>
        <div className={cn("grid items-start", phone ? "mt-10 grid-cols-2 gap-3" : "mt-20 grid-cols-3 gap-6")}>
          {(phone ? [0, 1] : [0, 1, 2]).map((column) => (
            <div
              key={column}
              data-drift={[6, -4, 10][column]}
              className={cn("flex flex-col gap-6", column === 1 && (phone ? "mt-12" : "mt-28"))}
            >
              {lookbook.photos
                .filter((_, index) => index % (phone ? 2 : 3) === column)
                .map((item, index) => (
                  <Photo
                    key={item.alt}
                    item={item}
                    sizes="30vw"
                    data-cursor="View"
                    className={index % 2 ? "aspect-3/4" : "aspect-4/5"}
                  />
                ))}
            </div>
          ))}
        </div>
      </section>

      <footer className={cn("bg-ink text-shop-cream", gutter, phone ? "pt-16 pb-6" : "pt-32 pb-8")}>
        <div className={cn("grid border-t border-shop-cream/15 pt-12", phone ? "gap-10" : "grid-cols-2 gap-16")}>
          <div>
            <p className={cn("accent-font italic", phone ? "text-shop-headline" : "text-shop-statement")}>
              {footer.title}
            </p>
            <p className="mt-3 text-shop-small text-shop-cream/60">{footer.text}</p>
            <span className="mt-8 flex items-center justify-between border-b border-shop-cream/40 pb-4 text-shop-title text-shop-cream/60">
              {footer.placeholder}
              <RiArrowRightUpLine className="size-6 text-shop-cream" />
            </span>
          </div>
          <div className="grid grid-cols-3 gap-6">
            {footer.columns.map((column) => (
              <div key={column.title}>
                <p className="text-shop-small tracking-widest text-shop-clay uppercase">{column.title}</p>
                <ul className="mt-4 flex flex-col gap-2 text-shop-small">
                  {column.links.map((link) => (
                    <li key={link}>{link}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <p
          data-wordmark
          className={cn(
            "mt-16 flex justify-center overflow-hidden accent-font italic",
            phone ? "text-shop-display" : "text-shop-giant",
          )}
        >
          {[...name].map((letter, index) => (
            <span key={index} className="inline-block pb-4">
              {letter}
            </span>
          ))}
        </p>
        <div
          className={cn(
            "mt-6 flex border-t border-shop-cream/15 pt-5 text-shop-small tracking-widest text-shop-cream/60 uppercase",
            phone ? "flex-col gap-2" : "justify-between",
          )}
        >
          <span>{footer.legal}</span>
          <span>{footer.city}</span>
          <span>{footer.credit}</span>
        </div>
      </footer>
    </div>
  );
}
