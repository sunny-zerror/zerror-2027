"use client";

import { RiArrowRightLine } from "@remixicon/react";
import { Link } from "next-view-transitions";
import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import DecodeSwap from "@/components/ui/DecodeSwap";
import ParticleVolume from "@/components/ui/ParticleVolume";
import { siteConfig, siteRoutes } from "@/config/site";
import { otherServices } from "@/data/otherServices";
import { siteSound } from "@/lib/audio/site-sound";
import { cn } from "@/utils/cn";

/**
 * How every card frames its shape: about ¾ of the card's height, face on — never turned. The
 * browser, the cart and the megaphone are wider than tall, so that's larger than the hero's; the
 * gear, as tall as it's wide, would fill the card at that size, so it stays a little smaller.
 */
const VIEW = { left: 0, width: 1, scale: 1.5, turn: 0 };
const VIEWS = { gear: { ...VIEW, scale: 1.15 } };

/** Milliseconds between the cards' particle shapes starting, so their setup never lands in one frame */
const STAGGER = 300;

/**
 * A service: its particle shape over the night haze, then its name and line — a link once its page
 * exists, and then, pointed at, the card turns brand blue, its words white (the user, 2026-12-14; paper with ink words before).
 * Its picture stays night: on a page with a backdrop the shape is drawn behind the card, through the
 * picture, so the paper is no background of the card's — which would cover it — but floods out of
 * the picture's box (shadow-flood), clipped to the card.
 */
function ServiceCard({ service, live }) {
  const cardRef = useRef(null);
  const linked = siteRoutes.some((route) => route.path === service.path);
  const Card = linked ? Link : "div";
  // Hovered or focused, its name and line decode in again, with the manifesto cue (as More work's cards)
  const [replay, setReplay] = useState(0);
  const decode = () => {
    setReplay((count) => count + 1);
    siteSound.play("manifesto");
  };

  return (
    // Moving anywhere over the card stirs its particles
    <li ref={cardRef}>
      <Card
        {...(linked && { href: service.path })}
        onMouseEnter={decode}
        onFocus={decode}
        className={cn(
          "flex h-full flex-col overflow-hidden rounded-xl border border-paper/10 p-3 transition-colors duration-300",
          linked && "group hover:border-brand focus-visible:border-brand",
        )}
      >
        {/*
         * Over a page's particle backdrop (ParticleStage), see-through: the backdrop's shape splits
         * into this one here and gives it its haze. Otherwise, or with reduced motion, the card draws
         * its own — its haze standing in till then, or for good without WebGL 2.
         */}
        <div
          data-split-target={service.shape}
          data-split-scale={(VIEWS[service.shape] ?? VIEW).scale}
          className="relative aspect-video overflow-hidden rounded-lg bg-night-haze shadow-flood shadow-transparent transition-shadow duration-300 group-hover:shadow-brand group-focus-visible:shadow-brand md:on-backdrop:bg-transparent md:on-backdrop:bg-none"
        >
          {live && (
            <ParticleVolume
              shape={service.shape}
              view={VIEWS[service.shape] ?? VIEW}
              surfaceRef={cardRef}
              className="absolute inset-0"
            />
          )}
        </div>
        {/* Positioned, so it's drawn over the picture's flood rather than under it */}
        <div className="relative flex items-start justify-between gap-4 px-2 pt-5 pb-2">
          <div>
            <h3 className="text-subtitle">
              <DecodeSwap text={service.title} replay={replay} speed={30} />
            </h3>
            <p className="mt-1.5 text-body text-mist transition-colors duration-300 group-hover:text-paper group-focus-visible:text-paper">
              <DecodeSwap text={service.text} replay={replay} speed={30} />
            </p>
          </div>
          {linked && (
            <RiArrowRightLine
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 transition-transform duration-300 group-hover:translate-x-1"
            />
          )}
        </div>
      </Card>
    </li>
  );
}

/**
 * Other services, an expertise page's last section: on night, the eyebrow and "Book a call" up
 * top, then a card per service (src/data/otherServices.js) but the one at `current`, the page it's
 * on. Each card's shape — a browser, a cart, a gear, a megaphone — is made of the hero's particles:
 * on a page with a particle backdrop (ParticleStage) the section is see-through and the hero's own
 * shape splits into the cards' as it scrolls in (data-shape="split"), each card's picture a target
 * (data-split-target); the backdrop goes black around the pictures under it, so the section is
 * black all the same (the user, 2026-12-14); on phones, with no split, it's black itself (bg-void). Without one, or with reduced motion, each card draws
 * its own (ParticleVolume):
 * its particles gather onto it the first time the card is on screen, and the pointer stirs them.
 * Each is its own WebGL canvas then, so they only start once the section is a screen away, one
 * after another, and rest while off screen.
 */
export default function OtherServices({ current }) {
  const { bookCall } = siteConfig.menuActions;
  const listRef = useRef(null);
  const [live, setLive] = useState(0);
  const services = otherServices.filter((service) => service.path !== current);
  const count = services.length;

  useEffect(() => {
    // The backdrop's shape is splitting into the cards: they draw none of their own (phones: no
    // split, every card draws its own from the start)
    const split =
      document.querySelector("[data-stage]") &&
      !window.matchMedia("(prefers-reduced-motion: reduce), (max-width: 47.99rem)").matches;
    if (split) return;

    const timers = [];
    const observer = new IntersectionObserver(
      // Several changes can come at once (a busy moment): in range in any of them is enough
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        for (let index = 0; index < count; index++) {
          timers.push(window.setTimeout(() => setLive(index + 1), index * STAGGER));
        }
      },
      { rootMargin: "100% 0px" },
    );
    observer.observe(listRef.current);
    return () => {
      observer.disconnect();
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [count]);

  return (
    // Phones: no split and the backdrop is off past the hero, so the section brings its own black
    <section data-shape="split" className="bg-void py-section text-paper md:bg-transparent md:pt-stack">
      <div className="container">
        <div className="flex items-start justify-between gap-grid">
          <h2 className="flex items-center gap-3 secondary-font text-caption text-mist" data-reveal="fade">
            <span aria-hidden="true" className="size-2 shrink-0 bg-brand" />
            Other services
          </h2>
          <div data-reveal="fade">
            {bookCall && (
              <Button href={bookCall} className="shrink-0">
                Book a call
              </Button>
            )}
          </div>
        </div>

        <ul ref={listRef} data-reveal="stagger" className="mt-stack grid gap-grid md:mt-section md:grid-cols-3">
          {services.map((service, index) => (
            <ServiceCard key={service.title} service={service} live={index < live} />
          ))}
        </ul>
      </div>
    </section>
  );
}
