"use client";

import { RiArrowRightUpLine } from "@remixicon/react";
import { getImageProps } from "next/image";
import { useRouter } from "next/navigation";
import { Link, useTransitionRouter } from "next-view-transitions";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { projects } from "@/data/projects";
import { gsap, useGSAP } from "@/lib/gsap";
import { cutToPage, PAGE_CUT, plainClick, rushSpeed } from "@/lib/page-cut";
import { cn } from "@/utils/cn";
import { prefersReducedMotion } from "@/utils/motion";

/** The label beside the pointer: this far right of it and below it, px — and from the screen's edge */
const LABEL = { x: 16, y: 20, edge: 16 };

/**
 * The Work grid: every project's cover on an endless grid that bends toward the viewer at the edges
 * (src/lib/webgl/work-grid.js), filling the screen. Drag it, swipe it or scroll it; the card under
 * the pointer lifts and a label beside the pointer names it — the project and its result, or what
 * the client does — and a click opens its page. From the keyboard, each project is a link: focused,
 * its card glides to the middle with the label under it. Opening one, the grid races on up and the
 * project's page comes up through the ice cut (src/lib/page-cut.js) — with reduced motion it simply
 * opens. `onFail` hears that WebGL 2 isn't there.
 */
export default function WorkGrid({ onFail }) {
  const stageRef = useRef(null);
  const labelRef = useRef(null);
  const gridRef = useRef(null);
  const moveLabelRef = useRef(null);
  const router = useTransitionRouter();
  // The cut's own: it sends the page on itself, once the picture covers the screen
  const cutRouter = useRouter();
  const [hovered, setHovered] = useState(null);
  const [focused, setFocused] = useState(null);
  // What the label shows — kept while it fades out
  const [labelled, setLabelled] = useState(null);
  const shown = focused ?? hovered;
  const project = labelled === null ? null : projects[labelled];

  // Each cover through Next's image optimiser, 640 px wide — what the grid draws into its texture
  const covers = useMemo(
    () => projects.map(({ cover }) => getImageProps({ src: cover, alt: "", width: 256, height: 341 }).props.src),
    [],
  );

  const hover = useEffectEvent((index) => {
    setHovered(index);
    if (index !== null) setLabelled(index);
  });
  // The project's page through the cut, the grid racing on — true if it's under way
  const leave = (index) => {
    const { slug, image } = projects[index];
    return cutToPage(`/work/${slug}`, {
      picture: image,
      router: cutRouter,
      drift: "transform",
      rush: () =>
        gridRef.current?.rush({
          speed: rushSpeed(),
          duration: PAGE_CUT.rush.duration,
        }) ?? Promise.resolve(),
    });
  };
  const open = useEffectEvent((index) => {
    if (!leave(index)) router.push(`/work/${projects[index].slug}`);
  });
  const fail = useEffectEvent(() => onFail?.());

  useEffect(() => {
    let grid;
    let cancelled = false;
    // three.js is only downloaded by pages that draw with it
    import("@/lib/webgl/work-grid").then(({ createWorkGrid }) => {
      if (cancelled) return;
      grid = createWorkGrid(stageRef.current, {
        covers,
        onHover: (index) => hover(index),
        onOpen: (index) => open(index),
      });
      gridRef.current = grid;
      if (!grid) fail();
    });
    return () => {
      cancelled = true;
      grid?.dispose();
      gridRef.current = null;
    };
  }, [covers]);

  // The label glides after the pointer — or jumps, when it's just appearing
  useGSAP(() => {
    const label = labelRef.current;
    const duration = prefersReducedMotion() ? 0 : 0.35;
    const x = gsap.quickTo(label, "x", { duration, ease: "power3.out" });
    const y = gsap.quickTo(label, "y", { duration, ease: "power3.out" });
    moveLabelRef.current = (left, top, jump) => {
      if (jump) {
        x(left, left);
        y(top, top);
      } else {
        x(left);
        y(top);
      }
    };
  });

  const follow = (event) => {
    if (event.pointerType === "touch" || focused !== null) return;
    const box = stageRef.current.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = labelRef.current;
    const pointerX = event.clientX - box.left;
    const pointerY = event.clientY - box.top;
    // Below and right of the pointer — before it near the right edge, above it near the bottom
    const left = pointerX + LABEL.x + width > box.width - LABEL.edge ? pointerX - LABEL.x - width : pointerX + LABEL.x;
    const top =
      pointerY + LABEL.y + height > box.height - LABEL.edge ? pointerY - LABEL.y - height : pointerY + LABEL.y;
    moveLabelRef.current?.(left, top, shown === null);
  };

  // A project's link focused (or let go) from the keyboard — once the grid is there to show it
  const focus = (index) => {
    const anchor = gridRef.current?.focus(index) ?? null;
    setFocused(anchor ? index : null);
    if (!anchor) return;
    setLabelled(index);
    moveLabelRef.current?.(anchor.x - labelRef.current.offsetWidth / 2, anchor.y + LABEL.edge, true);
  };

  return (
    <div className="absolute inset-0">
      {/* The grid: it takes the drags, clicks and scrolls itself, Lenis leaves them alone */}
      <div
        ref={stageRef}
        aria-hidden="true"
        data-lenis-prevent
        onPointerMove={follow}
        className="absolute inset-0 cursor-grab touch-none select-none"
      />

      <div
        ref={labelRef}
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-0 left-0 flex origin-top-left items-center gap-3 rounded-lg bg-night/80 p-1.5 pr-4 ring-1 ring-paper/10 backdrop-blur-md transition-[opacity,scale] duration-300 ease-out-expo",
          shown !== null ? "scale-100 opacity-100" : "scale-90 opacity-0",
        )}
      >
        <span className="center size-8 shrink-0 rounded-md bg-brand">
          <RiArrowRightUpLine className="size-4" />
        </span>
        {project && (
          <span className="flex flex-col whitespace-nowrap">
            <span className="text-caption leading-snug">{project.title}</span>
            <span className="text-label text-mist">{project.result ?? project.industry}</span>
          </span>
        )}
      </div>

      {/* For the keyboard and screen readers, every project as a link */}
      <ul className="sr-only">
        {projects.map(({ slug, title, industry, result }, index) => (
          <li key={slug}>
            <Link
              href={`/work/${slug}`}
              onFocus={() => focus(index)}
              onBlur={() => focus(null)}
              onClick={(event) => plainClick(event) && leave(index) && event.preventDefault()}
            >
              {title}: {result ?? industry}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
