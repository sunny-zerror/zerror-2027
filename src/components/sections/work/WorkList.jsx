"use client";

import { RiArrowRightUpLine } from "@remixicon/react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Link } from "next-view-transitions";
import { useRef, useState } from "react";
import { projects } from "@/data/projects";
import { gsap, useGSAP } from "@/lib/gsap";
import { cutToPage, plainClick } from "@/lib/page-cut";
import { cn } from "@/utils/cn";
import { prefersReducedMotion } from "@/utils/motion";

/** From md up: the project, what they do, the year, the result, and the arrow's square */
const COLUMNS = "md:grid-cols-[minmax(0,9fr)_minmax(0,7fr)_minmax(0,2fr)_minmax(0,6fr)_2rem]";

/** The cover's corner sits this far from the pointer — and from the screen's edges — px */
const PEEK_GAP = 16;

/**
 * The Work list: a row per project (src/data/projects.js) — its name, what the client does, the year
 * and the result, if there's one to show — each a link to its page. Under a mouse, the row lights up
 * with the brand square at its end, and the project's 3:4 cover glides after the pointer, its corner
 * by it. The rows rise in, one after another, as the list opens. Opening one, the page rushes on down
 * and the project's page comes up through the ice cut (src/lib/page-cut.js) — with reduced motion it
 * simply opens.
 */
export default function WorkList() {
  const rootRef = useRef(null);
  const peekRef = useRef(null);
  const movePeekRef = useRef(null);
  const [active, setActive] = useState(null);
  const [peeking, setPeeking] = useState(false);
  // The cut's own: it sends the page on itself, once the picture covers the screen
  const cutRouter = useRouter();

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-row]", { opacity: 0, y: 24, duration: 0.9, stagger: 0.035, ease: "expo.out" });
      });

      const peek = peekRef.current;
      const duration = prefersReducedMotion() ? 0 : 0.5;
      const x = gsap.quickTo(peek, "x", { duration, ease: "power3.out" });
      const y = gsap.quickTo(peek, "y", { duration, ease: "power3.out" });
      movePeekRef.current = (left, top, jump) => {
        if (jump) {
          x(left, left);
          y(top, top);
        } else {
          x(left);
          y(top);
        }
      };
      return () => mm.revert();
    },
    { scope: rootRef },
  );

  // Its bottom-left corner by the pointer — on its other side near the right edge, kept on screen
  const follow = (event) => {
    if (event.pointerType !== "mouse") return;
    const { offsetWidth: width, offsetHeight: height } = peekRef.current;
    const right = event.clientX + PEEK_GAP + width > window.innerWidth - PEEK_GAP;
    const left = right ? event.clientX - PEEK_GAP - width : event.clientX + PEEK_GAP;
    const top = Math.max(PEEK_GAP, event.clientY + PEEK_GAP - height);
    movePeekRef.current?.(left, top, !peeking);
  };

  return (
    <div ref={rootRef} className="container">
      <div aria-hidden="true" className={cn("hidden gap-x-grid px-3 pb-3 text-label text-mist md:grid", COLUMNS)}>
        <span>Project</span>
        <span>What they do</span>
        <span>Year</span>
        <span>Result</span>
      </div>

      <ol onPointerMove={follow} onPointerLeave={() => setPeeking(false)} className="border-t border-paper/15">
        {projects.map((project, index) => (
          <li key={project.slug} data-row>
            <Link
              href={`/work/${project.slug}`}
              onClick={(event) => {
                if (!plainClick(event)) return;
                if (cutToPage(`/work/${project.slug}`, { picture: project.image, router: cutRouter })) {
                  event.preventDefault();
                  setPeeking(false);
                }
              }}
              onPointerEnter={(event) => {
                if (event.pointerType !== "mouse") return;
                // By the pointer straight away — a row can also arrive under a still one, as the page scrolls
                follow(event);
                setActive(index);
                setPeeking(true);
              }}
              className={cn(
                "group grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-grid gap-y-1 border-b border-paper/10 py-4 transition-colors duration-300 hover:bg-paper/5 focus-visible:bg-paper/5 md:h-16 md:items-center md:px-3 md:py-0",
                COLUMNS,
              )}
            >
              <span className="text-body-lg">{project.title}</span>
              <span className="text-caption text-mist max-md:col-start-1 max-md:row-start-2">{project.industry}</span>
              <span className="text-label text-mist tabular-nums max-md:col-start-2 max-md:row-start-1 max-md:justify-self-end">
                {project.year}
              </span>
              <span className="text-caption max-md:col-start-2 max-md:row-start-2 max-md:justify-self-end">
                {project.result ?? (
                  <span aria-hidden="true" className="text-mist max-md:hidden">
                    —
                  </span>
                )}
              </span>
              <span
                aria-hidden="true"
                className="hidden size-8 scale-75 items-center justify-center justify-self-end rounded-md bg-brand opacity-0 transition-[opacity,scale] duration-300 ease-out-expo group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100 md:flex"
              >
                <RiArrowRightUpLine className="size-4" />
              </span>
            </Link>
          </li>
        ))}
      </ol>

      {/* The cover beside the pointer — a mouse's only: on touch it's never shown, nor its pictures fetched */}
      <div
        ref={peekRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-20 hidden w-work-peek pointer-fine:block"
      >
        <div
          className={cn(
            "relative aspect-3/4 origin-bottom-left overflow-hidden bg-paper/5 transition-[opacity,scale] duration-300 ease-out-expo",
            peeking && active !== null ? "scale-100 opacity-100" : "scale-90 opacity-0",
          )}
        >
          {projects.map((project, index) => (
            <Image
              key={project.slug}
              src={project.cover}
              alt={project.alt}
              fill
              sizes="14.3rem"
              className={cn(
                "object-cover transition-opacity duration-300",
                index === active ? "opacity-100" : "opacity-0",
              )}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
