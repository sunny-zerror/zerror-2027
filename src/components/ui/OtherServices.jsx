"use client";

import { RiArrowRightLine } from "@remixicon/react";
import { Link } from "next-view-transitions";
import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import ParticleVolume from "@/components/ui/ParticleVolume";
import { siteConfig, siteRoutes } from "@/config/site";
import { otherServices } from "@/data/otherServices";
import { loadCal, openCal } from "@/lib/cal";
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

/** "Book a call": Cal.com's popup (src/lib/cal.js), its script fetched as the pointer or focus arrives */
function BookCall() {
  const calRef = useRef(null);
  const { calLink } = siteConfig.menuActions;
  if (!calLink) return null;

  const prepare = () => {
    loadCal()
      .then((cal) => {
        calRef.current = cal;
      })
      .catch(() => {});
  };

  // Not loaded yet (or blocked): the link opens the booking page in a new tab
  const book = (event) => {
    if (!calRef.current) return;
    event.preventDefault();
    openCal(calRef.current);
  };

  return (
    <Button
      href={`https://cal.com/${calLink}`}
      onPointerEnter={prepare}
      onFocus={prepare}
      onClick={book}
      className="shrink-0"
    >
      Book a call
    </Button>
  );
}

/** A service: its particle shape over the night haze, then its name and line — a link once its page exists */
function ServiceCard({ service, live }) {
  const cardRef = useRef(null);
  const linked = siteRoutes.some((route) => route.path === service.path);
  const Card = linked ? Link : "div";

  return (
    // Moving anywhere over the card stirs its particles
    <li ref={cardRef}>
      <Card
        {...(linked && { href: service.path })}
        className={cn(
          "flex h-full flex-col rounded-xl border border-paper/10 p-3 transition-colors duration-300",
          linked && "group hover:border-paper/25",
        )}
      >
        {/* The haze stands in until the shape starts, or for good without WebGL 2 */}
        <div className="relative aspect-video overflow-hidden rounded-lg bg-night-haze">
          {live && (
            <ParticleVolume
              shape={service.shape}
              view={VIEWS[service.shape] ?? VIEW}
              surfaceRef={cardRef}
              className="absolute inset-0"
            />
          )}
        </div>
        <div className="flex items-start justify-between gap-4 px-2 pt-5 pb-2">
          <div>
            <h3 className="h6">{service.title}</h3>
            <p className="mt-1.5 text-caption text-mist">{service.text}</p>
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
 * on. Each card's shape — a browser, a cart, a gear, a megaphone — is drawn by the hero's particles
 * (ParticleVolume): they gather onto it the first time the card is on screen, and the pointer stirs
 * them. Each card is its own WebGL canvas, so they only start once the section is a screen away,
 * one after another, and rest while off screen.
 */
export default function OtherServices({ current }) {
  const listRef = useRef(null);
  const [live, setLive] = useState(0);
  const services = otherServices.filter((service) => service.path !== current);
  const count = services.length;

  useEffect(() => {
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
    <section className="bg-night py-section text-paper md:pt-stack">
      <div className="container">
        <div className="flex items-start justify-between gap-grid">
          <h2 className="flex items-center gap-3 secondary-font text-caption text-mist" data-reveal="fade">
            <span aria-hidden="true" className="size-2 shrink-0 bg-brand" />
            Other services
          </h2>
          <div data-reveal="fade">
            <BookCall />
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
