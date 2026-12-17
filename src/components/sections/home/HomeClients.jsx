"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import Eyebrow from "@/components/ui/Eyebrow";
import { homeClients } from "@/data/homeClients";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { warmUp } from "@/lib/webgl/cover";
import { cn } from "@/utils/cn";
import { blink } from "@/utils/motion";

/** A logo's box: its size at 1x (rem, the 1440 design's px / 16), never wider than most of its cell */
const logoBox = ({ width }) => ({ width: `min(${width / 16}rem, 80%)` });

/** Its logos come once the section is this near (an IntersectionObserver rootMargin): in long before it's on screen */
const AHEAD = "300% 0px";

/** As the site's staggered reveals start (GlobalAnimations): the grid's top this far down the screen */
const REVEAL_START = "top 88%";

/** The engine — asked for as soon as this runs in the browser, to be made behind Home's loading curtain */
const loadEngine = () => import("@/lib/webgl/clients-grid");
if (typeof window !== "undefined") loadEngine().catch(() => {});

/**
 * Clients (Home chapter 05), drawn by WebGL like every other Home section (the user, 2026-12-15:
 * src/lib/webgl/clients-grid.js) over the page's one sky — the stars behind the hero, What we do and
 * the closing call (src/lib/page-sky.js) — with no background of its own. The page lays it out — the
 * label, a grid of cells, each client's name — and the canvas draws it there as it
 * scrolls: the grid's hairlines with a plus on every crossing, and each logo in particles blinking on
 * its own beat (as the footer's pieces do). As the grid comes into view the logos come in one by one, row by row. Hovered, a cell fills
 * with the brand blue, its particles give way to the real logo and the client's name shows bottom
 * left (a tap, on a phone). The logos are the proof — no heading, the label only.
 *
 * It comes in right after What we do as the page scrolls — no transition between them (the user,
 * 2026-12-16: "remove that transition between them"): no ice crack, no parallax, no zoom; the
 * engine is made with its cut done and its grid at full size (`cut: 1`, `zoom: 1`). Where WebGL
 * can't run the logos are pictures in the grid, as they were.
 *
 * Its WebGL and shaders — what would stall a frame of What we do above it — are made as the page
 * loads, behind Home's loading curtain (cover.js; or straight away if that's up); its logos once the
 * section's near.
 */
export default function HomeClients() {
  const sectionRef = useRef(null);
  const hostRef = useRef(null);
  const gridRef = useRef(null);
  const engineRef = useRef(null);
  // What the engine is to start with, should it come after them: the logos in — no cut, full size
  const startRef = useRef({ reveal: false, cut: 1, zoom: 1 });
  // A finger, not a mouse: a tap shows a cell
  const touchRef = useRef(false);
  const [hovered, setHovered] = useState(null);
  // "live" once it's drawn, "none" where it can't be
  const [state, setState] = useState(null);
  const fallback = state === "none";

  useEffect(() => {
    const section = sectionRef.current;
    let engine = null;
    let cancelled = false;
    // The engine and its shaders: resolves once they're made (or have failed)
    let made = null;
    const make = () =>
      (made ??= loadEngine()
        .then(({ createClientsGrid }) => {
          if (cancelled) return undefined;
          engine = createClientsGrid(hostRef.current, {
            section,
            cells: [...gridRef.current.children],
            clients: homeClients,
            ...startRef.current,
          });
          engineRef.current = engine;
          if (!engine) setState("none");
          else engine.ready.then((live) => !cancelled && setState(live ? "live" : "none"));
          return engine?.prepared;
        })
        .catch((error) => {
          console.warn("Clients could not be drawn:", error);
          if (!cancelled) setState("none");
        }));
    // Behind the loading curtain if it's down — else now
    if (!warmUp(make)) make();
    // Its logos, once the section's near
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        make().then(() => engine?.load());
      },
      { rootMargin: AHEAD },
    );
    observer.observe(section);
    return () => {
      cancelled = true;
      observer.disconnect();
      engine?.dispose();
      engineRef.current = null;
    };
  }, []);

  // The cell the pointer's on: it fills, its real logo comes
  useEffect(() => {
    engineRef.current?.setHover(hovered);
  }, [hovered, state]);

  useGSAP(
    () => {
      // The logos come in as the grid comes into view, and go again back above it
      const reveal = (on) => () => {
        startRef.current.reveal = on;
        engineRef.current?.reveal(on);
      };
      ScrollTrigger.create({
        trigger: gridRef.current,
        start: REVEAL_START,
        onEnter: reveal(true),
        onLeaveBack: reveal(false),
      });
    },
    { scope: sectionRef },
  );

  const point = (index) => (event) => {
    touchRef.current = event.pointerType === "touch";
    if (!touchRef.current) setHovered(index);
  };
  const leave = (index) => (event) => {
    if (event.pointerType !== "touch") setHovered((current) => (current === index ? null : current));
  };
  const tap = (index) => () => {
    if (touchRef.current) setHovered((current) => (current === index ? null : index));
  };

  return (
    <section
      aria-labelledby="clients-title"
      ref={sectionRef}
      className="section relative isolate overflow-clip text-paper"
    >
      {/* The canvas, one screen tall, held on screen while the section scrolls past */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div ref={hostRef} className="sticky top-0 h-screen w-full" />
      </div>

      <div className="container">
        <Eyebrow as="h2" id="clients-title" data-reveal="fade">
          Clients
        </Eyebrow>

        <ul
          ref={gridRef}
          className={cn(
            "mt-stack grid grid-cols-2 md:mt-section md:grid-cols-4",
            fallback && "border-t border-l border-paper/10",
          )}
        >
          {homeClients.map((client, index) => (
            <li
              key={client.key}
              data-hovered={hovered === index || undefined}
              onPointerEnter={point(index)}
              onPointerLeave={leave(index)}
              onClick={tap(index)}
              className={cn(
                "group relative center aspect-4/3",
                fallback &&
                  "border-r border-b border-paper/10 transition-colors duration-300 ease-out data-hovered:bg-brand",
              )}
            >
              {fallback && (
                <span className="block" style={logoBox(client)}>
                  <span style={blink(index)} className="block animate-flicker group-data-hovered:animate-none">
                    <Image
                      src={`/images/home/clients/${client.key}-particles.png`}
                      alt=""
                      width={client.width * 2}
                      height={client.height * 2}
                      sizes="(min-width: 48rem) 17rem, 40vw"
                      className="h-auto w-full"
                    />
                  </span>
                </span>
              )}
              {/* The client's name: what the cell says to a screen reader, and shown on hover */}
              <span className="absolute bottom-3 left-3 text-label text-paper opacity-0 transition-opacity duration-300 ease-out group-data-hovered:opacity-100 md:bottom-4 md:left-4">
                {client.name}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
