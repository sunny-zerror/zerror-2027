"use client";

import Lenis from "lenis";
import { useEffect, useRef, useState } from "react";
import { runWindows } from "@/data/runWindows";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import LiveSite from "./LiveSite";
import { AddressBar } from "./parts";

const { summary, url, care } = runWindows.care;

/**
 * After — 30 days of free fixes: the finished site, live in Chrome — the whole homepage to scroll
 * through (LiveSite, laid out as on a phone when the window is narrow), smooth-scrolled by its own
 * Lenis (the page's is stopped while the window is open), the days of free fixes left beside its
 * address, and, with a mouse, the site's own cursor: a clay dot that grows into a label
 * ("View", "Shop") over whatever carries data-cursor.
 */
export default function CareApp() {
  const wrapRef = useRef(null);
  const scrollerRef = useRef(null);
  const cursorRef = useRef(null);
  const [phone, setPhone] = useState(null);

  // The site's layout follows the window's width (it reports once as it starts watching)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setPhone(entry.contentRect.width < 768));
    observer.observe(scrollerRef.current);
    return () => observer.disconnect();
  }, []);

  // Smooth scrolling inside the window, as on the site itself (LenisScroll's settings), on GSAP's
  // ticker so the site's scroll animations move with it. Made once the site is in, for its height.
  useEffect(() => {
    const wrapper = scrollerRef.current;
    if (phone === null || !wrapper.firstElementChild) return;
    const lenis = new Lenis({
      wrapper,
      content: wrapper.firstElementChild,
      autoRaf: false,
      lerp: 0.1,
      wheelMultiplier: 0.7,
      gestureOrientation: "vertical",
    });
    const tick = (time) => lenis.raf(time * 1000);
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, [phone]);

  useGSAP(
    () => {
      const wrap = wrapRef.current;
      const cursor = cursorRef.current;
      const mm = gsap.matchMedia();
      mm.add("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
        gsap.set(cursor, { scale: 0.2, opacity: 0 });
        const toX = gsap.quickTo(cursor, "x", { duration: 0.4, ease: "power3" });
        const toY = gsap.quickTo(cursor, "y", { duration: 0.4, ease: "power3" });
        let label = "";
        const move = (event) => {
          const box = wrap.getBoundingClientRect();
          toX(event.clientX - box.left);
          toY(event.clientY - box.top);
          const over = event.target.closest?.("[data-cursor]")?.dataset.cursor ?? "";
          if (over === label) return;
          label = over;
          cursor.firstChild.textContent = over;
          gsap.to(cursor, { scale: over ? 1 : 0.2, duration: 0.5, ease: "expo.out" });
        };
        const show = () => gsap.to(cursor, { opacity: 1, duration: 0.3 });
        const hide = () => gsap.to(cursor, { opacity: 0, duration: 0.3 });
        const scroller = scrollerRef.current;
        scroller.addEventListener("pointermove", move);
        scroller.addEventListener("pointerenter", show);
        scroller.addEventListener("pointerleave", hide);
        return () => {
          scroller.removeEventListener("pointermove", move);
          scroller.removeEventListener("pointerenter", show);
          scroller.removeEventListener("pointerleave", hide);
        };
      });
    },
    { scope: wrapRef },
  );

  return (
    <div className="flex h-full flex-col bg-paper text-ink">
      <p className="sr-only">{summary}</p>
      <div ref={wrapRef} aria-hidden="true" className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        <AddressBar url={url}>
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-paper px-3 py-1.5 text-ui-sm">
            <span className="size-2 rounded-full bg-score-good" />
            {care}
          </span>
        </AddressBar>
        <div ref={scrollerRef} className="@container-size min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {phone !== null && <LiveSite scroller={scrollerRef} phone={phone} />}
        </div>
        <span
          ref={cursorRef}
          className="pointer-events-none absolute top-0 left-0 z-10 -mt-10 -ml-10 center size-20 rounded-full bg-shop-clay text-ui-sm text-shop-cream opacity-0"
        >
          <span />
        </span>
      </div>
    </div>
  );
}
