"use client";

import { getImageProps } from "next/image";
import { createContext, use, useEffect, useMemo, useRef, useState } from "react";
import { preload } from "react-dom";
import { siteConfig } from "@/config/site";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cn } from "@/utils/cn";
import { whenEntered } from "@/utils/entry";

/**
 * The world's first frame as a picture (public/images/about/walk/first-frame-*.webp — drawn by the world
 * itself, at the walk's start, the pointer away): shown at once, while three.js and the models load,
 * then faded away over the live world (`fade` ms) once that's drawn its first frame. The camera keeps
 * the height of its view on any landscape screen and the width on any portrait one (about-world.js
 * resize: zoom), so one very wide picture and one very tall one, cropped to the screen (object-cover),
 * are that frame on every screen
 */
const START = {
  wide: { src: "/images/about/walk/first-frame-wide.webp", width: 2400, height: 1000 },
  // At a phone's full resolution (it was 600 wide: a 3× phone showed it twice its size, soft)
  tall: { src: "/images/about/walk/first-frame-tall.webp", width: 1200, height: 3000 },
  // Narrower than this, the camera keeps its view's width (zoom = aspect × 1.25 under 1)
  portrait: "(max-aspect-ratio: 4/5)",
  // As the picture's duration-700
  fade: 700,
};

/**
 * Till the world's in, the page holds still under its picture (the user, 2026-12-15: "don't start
 * scrolling… then my scrolling will get continued") — never longer than `limit` ms from the visitor's
 * entering (it once counted from the page's start, so on a slow phone the loading screen used it up
 * and the page scrolled on under a picture that stayed put — the manager, 2026-12-18: "jumps straight
 * to What we stand for"). Let go before the world's in, the picture goes as soon as the page moves:
 * it's only ever the walk's first frame
 */
const HOLD = { limit: 12000 };

/**
 * The room's models (about-world/room.js loads them): asked for with the page's HTML, so they're in by
 * the time three.js is
 */
const MODELS = ["/models/about/coffee-table.glb", "/models/about/lounge-chair.glb"];

/** The world's code (three.js with it): its download starts as soon as this module runs in the browser */
let worldCode = null;
const loadWorld = () => (worldCode ??= import("@/lib/webgl/about-world"));
if (typeof window !== "undefined") loadWorld();

const common = { alt: "", sizes: "100vw", quality: 75, loading: "eager", fetchPriority: "high" };
const { src: tallSrc, srcSet: tallSrcSet } = getImageProps({ ...common, ...START.tall }).props;
const { props: wideProps } = getImageProps({ ...common, ...START.wide });

/**
 * Where the scroll moves the world past the walk (ScrollTrigger positions): it climbs into the stars
 * as the walk's last screen goes up the screen (`climb`, on the walk — the team coming up), and comes
 * down onto the call's snow as the call's top comes up the screen (`descent`, on the call: the night
 * world's own stretch, night-world.js RISE)
 */
const ONWARD = {
  climb: { start: "bottom bottom", end: "bottom top" },
  descent: { start: "top bottom", end: "top top" },
};

/**
 * What the page tells the world, kept till the world is there (three.js comes in after the page) and
 * passed on from then
 */
function createRemote() {
  const values = { progress: 0, hover: null, climb: 0, descent: 0 };
  let world = null;
  const pass = (key, method) => (value) => {
    values[key] = value;
    world?.[method](value);
  };
  return {
    attach(next) {
      world = next;
      world?.setProgress(values.progress);
      world?.setHover(values.hover);
      world?.setClimb(values.climb);
      world?.setDescent(values.descent);
    },
    setProgress: pass("progress", "setProgress"),
    setHover: pass("hover", "setHover"),
    setClimb: pass("climb", "setClimb"),
    setDescent: pass("descent", "setDescent"),
  };
}

const WorldContext = createContext(null);

/**
 * About's world for the walk to drive — `world.setProgress` (the walk's scroll), `world.setHover`
 * (the lit value) — and whether it `failed` (the walk's frames stand in)
 */
export const useAboutWorld = () => use(WorldContext);

/**
 * About's one stage (the user, 2026-12-15: "make all the sections in a single three-JS part"): the
 * page's world (src/lib/webgl/about-world.js) held on the screen behind every section — the walk, the
 * team, the call — and the sections scrolling over it, see-through. The walk's scroll walks it
 * (AboutWalk); past the walk the camera climbs into the stars as the team comes up and holds there,
 * still, while the team scrolls over the universe; as the call comes up it comes down out of the
 * stars onto the call's snow (ONWARD). The pointer anywhere on the page turns the view a touch.
 *
 * It opens on a picture of the world's first frame (START), the page held still under it (HOLD)
 * till the world has drawn that frame live; then the picture fades away into it and the scroll is
 * let go. Where WebGL can't run (data-world="none") the walk's frames stand in, and the night's haze
 * behind the call (AboutJoin).
 */
export default function AboutStage({ children }) {
  const rootRef = useRef(null);
  const hostRef = useRef(null);
  const [remote] = useState(createRemote);
  // "live" once the world runs, "none" where it can't
  const [state, setState] = useState(null);
  // The opening picture: "on", "fading" once the world's first frame is drawn, then "gone"
  const [cover, setCover] = useState("on");
  // Waited long enough (HOLD.limit): the scroll goes free, the world or not
  const [waited, setWaited] = useState(false);
  const held = cover === "on" && state !== "none" && !waited;

  // The picture for this screen asked for with the page's HTML
  const image = { as: "image", imageSizes: common.sizes, fetchPriority: "high" };
  preload(wideProps.src, { ...image, imageSrcSet: wideProps.srcSet, media: `not all and ${START.portrait}` });
  preload(tallSrc, { ...image, imageSrcSet: tallSrcSet, media: START.portrait });
  MODELS.forEach((model) => preload(model, { as: "fetch", crossOrigin: "anonymous" }));

  // The world (three.js comes with its code, loadWorld)
  useEffect(() => {
    let world = null;
    let cancelled = false;
    loadWorld().then(({ createAboutWorld }) => {
      if (cancelled) return;
      world = createAboutWorld(hostRef.current, {
        surface: rootRef.current,
        logo: siteConfig.logoLight,
        covered: true,
        onShown: () => setCover((current) => (current === "on" ? "fading" : current)),
      });
      remote.attach(world);
      setState(world ? "live" : "none");
    });
    return () => {
      cancelled = true;
      remote.attach(null);
      world?.dispose();
    };
  }, [remote]);

  // The picture fades away, then goes
  useEffect(() => {
    if (cover !== "fading") return undefined;
    const timer = setTimeout(() => setCover("gone"), START.fade);
    return () => clearTimeout(timer);
  }, [cover]);

  // The page held still till the world's in — from the visitor's entering (the loading screen holds
  // it before), every frame, as a menu or a form closing would let it go — then let go. Entering, it
  // starts at the top: the walk's first stop, the picture's frame (whatever moved it behind the
  // loading screen — a scroll restored, a fling — unless the address asks for a section)
  useEffect(() => {
    if (!held) return undefined;
    let frame = 0;
    let limit = 0;
    let holding = false;
    let cancelled = false;
    const hold = () => {
      window.lenis?.stop();
      frame = requestAnimationFrame(hold);
    };
    whenEntered().then(() => {
      if (cancelled) return;
      if (!window.location.hash && window.scrollY > 0) window.lenis?.scrollTo(0, { immediate: true, force: true });
      holding = true;
      limit = setTimeout(() => setWaited(true), HOLD.limit);
      hold();
    });
    return () => {
      cancelled = true;
      clearTimeout(limit);
      cancelAnimationFrame(frame);
      if (holding) window.lenis?.start();
    };
  }, [held]);

  // Let go before the world's in: the picture goes once the page moves off the walk's first frame
  useEffect(() => {
    if (!waited || cover !== "on") return undefined;
    const moved = () => {
      if (window.scrollY > 2) setCover("fading");
    };
    window.addEventListener("scroll", moved, { passive: true });
    return () => window.removeEventListener("scroll", moved);
  }, [waited, cover]);

  useGSAP(
    () => {
      const root = rootRef.current;
      const follow = (set) => {
        const update = ({ progress }) => set(progress);
        return { onUpdate: update, onRefresh: update };
      };
      const walk = root.querySelector("[data-about-walk]");
      const call = root.querySelector("[data-about-call]");
      if (walk) ScrollTrigger.create({ trigger: walk, ...ONWARD.climb, ...follow(remote.setClimb) });
      if (call) ScrollTrigger.create({ trigger: call, ...ONWARD.descent, ...follow(remote.setDescent) });
    },
    { scope: rootRef },
  );

  const stage = useMemo(() => ({ world: remote, failed: state === "none" }), [remote, state]);

  return (
    <WorldContext value={stage}>
      <div ref={rootRef} data-world={state ?? undefined} className="group/about relative bg-void text-paper">
        {/* The world, held on the screen from the walk's first screen to the call's last */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="sticky top-0 h-screen w-full">
            <div ref={hostRef} className="absolute inset-0" />
            {/* Its first frame, till it's drawn live (START) */}
            {cover !== "gone" && state !== "none" && (
              <picture>
                <source media={START.portrait} srcSet={tallSrcSet} sizes={common.sizes} />
                <img
                  {...wideProps}
                  alt=""
                  className={cn(
                    "absolute inset-0 size-full object-cover transition-opacity duration-700",
                    cover === "fading" && "opacity-0",
                  )}
                />
              </picture>
            )}
          </div>
        </div>
        {children}
      </div>
    </WorldContext>
  );
}
