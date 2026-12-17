"use client";

import { useEffect, useRef, useState } from "react";
import WhatWeDoArrows from "@/components/sections/home/what-we-do/WhatWeDoArrows";
import WhatWeDoNames from "@/components/sections/home/what-we-do/WhatWeDoNames";
import Eyebrow from "@/components/ui/Eyebrow";
import ParticleVolume from "@/components/ui/ParticleVolume";
import { homeServices } from "@/data/homeServices";
import { siteSound } from "@/lib/audio/site-sound";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { PARALLAX_SCROLL } from "@/lib/ice-cut";
import { prefersReducedMotion } from "@/utils/motion";

/**
 * The object's place (particle-volume.js LAND, as view.landing): its larger side `width` of the
 * stage's middle five-sixths (no more than `height` of its height), its centre `at` of the way down,
 * face on (`tilt` 0), seen through the IGLOO clone's own lens in its links room (`fov` 30°), over its
 * footer floor (`platform`, igloo-floor.js) at the clone's own size beside it (`podium` 1), inside
 * its forcefield and under its ring of light (`room`, igloo-room.js) — every shape centred, floating
 * where the clone's do, the floor's top 0.345 under its middle — so the room reaches across the
 * screen round it. The engine is fixed behind the page, so object and room `ride` the stage: they
 * come in and go with it, and stay while it's held, full size. Going on to Clients its camera `pull`s
 * away as the clone's does out of its links room (view.pull, particle-volume.js PULL: backing off and
 * tilting down — ZOOM_OUT), the floor shrinking to its whole round, and the room blends into the night
 * at the chapter's top and foot (EDGES) — the user, 2026-12-16: "full large section… when reaching
 * its last point, then make it small, zoom out… then blur at bottom". On phones (`phone`) the room
 * fills the screen top to foot (the user, 2026-12-16: "complete 100 vh… that top ring… at top of my
 * screen… platform will align at bottom", the names over it): the ring stands 0.6 of the shape's size
 * above its centre and the floor's near edge 1.61 below it, so a shape 0.443 of the screen's height,
 * centred 0.366 down, puts the ring a tenth down and the floor's edge just past the foot (past a
 * phone's toolbar too) — no wider than the screen (`phoneWidth` of the middle five-sixths; globals.css
 * --spacing-service-shape matches it)
 */
const LANDING = {
  width: 0.48,
  phoneWidth: 1.2,
  height: 0.6,
  at: 0.46,
  tilt: 0,
  fov: 30,
  podium: 1,
  platform: "floor",
  room: true,
  ride: true,
  pull: true,
  phone: { height: 0.443, at: 0.366, pullTilt: 0 },
};

/** Where the arrows sit on phones: level with the shape's centre there (LANDING.phone.at) */
const PHONE_LEVEL = LANDING.phone.at;

/**
 * The room blending into the page's black sky (particle-volume.js view.edges — the user, 2026-12-16:
 * the platform "smoothly blend with my black… blur in the edges"; later: "top and bottom side, not
 * left or right"): fading, and blurring up to `blur` px, over the first `head` of the screen below the
 * chapter's top and the last `foot` of it above its foot — so it's gone by the time Clients comes up
 * under it. On phones (`phone`) the room stands higher up its tall screen, well above the chapter's
 * foot, so once that foot leaves the screen's the fade sweeps up `sweep` times as fast as it does,
 * taking the room while it shrinks on screen (the user, 2026-12-16: on mobile it should scale and
 * fade out the same way)
 */
const EDGES = { head: 0.2, foot: 0.3, blur: 10, phone: { head: 0.2, foot: 0.3, blur: 10, sweep: 3 } };

/**
 * The room's controls — its arrows, its names, the keyboard's arrow keys — are on while it's held on
 * screen: from once the chapter has come `revealed` of the way up out of the hero (all but in place)
 * till the cut out to Clients is as far from its end; a finger swiping across the room changes
 * the service when it's dragged `swipe` px at `speed` px a second (the clone's numbers)
 */
const CONTROLS = { revealed: 0.8, swipe: 100, speed: 1000 };

/**
 * The room's particles' sound (particle-volume.js ROOM_SOUND) is all there while the room fills the
 * screen and gone once it's `reach` of a screen out of it either way (the clone's faded with its
 * room's scroll)
 */
const SOUND = { reach: 0.5 };

/**
 * Going on to Clients, the camera pulls away (the zoom out) evenly with the scroll — no ease of its
 * own, so it keeps the page's (Lenis's) pace — as far as `to` of the clone's pull: from when the
 * chapter's foot is `from` of a screen below the screen's foot till it's `by` of the way up it. So
 * it's done with the room still mid-screen, the floor shrunk to its whole round and its foot fading
 * into the night (EDGES.foot) below it, Clients clear underneath (the user, 2026-12-16: "go with this
 * zoom value… properly sync… that bottom faded thing should be visible after my complete zoom out").
 * On phones (`phone`) the floor is far wider than the screen, so it pulls all the way out (the
 * clone's whole pull, straight back: LANDING.phone.pullTilt) and sooner, for the room to be seen
 * shrinking before the fade (EDGES.phone) takes it
 */
const ZOOM_OUT = { to: 0.7, from: 0.3, by: 0.3, phone: { to: 1, from: 0.2, by: 0.2 } };

/** Narrower than this, the room's phone layout (LANDING.phone, EDGES.phone, ZOOM_OUT.phone): md, as globals.css */
const PHONE = "(width < 48rem)";

const count = homeServices.length;
const clamp = (value) => Math.min(Math.max(value, 0), 1);

/**
 * What we do (Home chapter 03), laid out as the IGLOO clone's links room: one service at a time,
 * its object made of pixel particles floating face on over the clone's footer floor, inside its
 * forcefield and under its ring of light; beside it the clone's two arrows, and at the foot of the
 * room its names, the current one framed — the way to its page. With the sound on, the particles
 * play the clone's sound for them, swelling as the pointer moves over them.
 *
 * The room is held on screen while the scroll goes through the services, a screen of scroll for
 * each (globals.css --spacing-what-we-do, the user, 2026-12-09): the nearest one shows. As it comes,
 * the object changes as the clone's did — its particles stirred while the shape under them changes
 * (particle-volume.js ENTRY) — the floor's rings spin on, the names decode into their new places,
 * the arrow that way blinks, and with the sound on the clone's long blip plays. The arrows (or the
 * keyboard's arrow keys, or a swipe) scroll to the service before or after — none past the first or
 * the last. Nothing changes on its own, and the object doesn't turn.
 *
 * It comes up right after the statement as the page scrolls — no transition, no gap (the user,
 * 2026-12-15: "remove the transition present above my what we do section… that white space as
 * well"), the room riding up with the chapter. It goes on to Clients, right after it, the same way:
 * plain scroll, no transition (the user, 2026-12-16: "remove that transition between them").
 *
 * Its particle engine is also the Home page's backdrop: fixed behind the whole page, it draws the
 * page's one sky (page-sky.js — the hero's stars, the user 2026-12-15: the same universe behind every
 * section) while the sections scroll over it. None of them has a background of its own — the hero and
 * the closing call leave their skies out and see through to it, the statement, this chapter and
 * Clients are drawn over it — only the footer covers it. The object and its room only show while the
 * chapter's on screen — all there from the first, riding up with it. Past the chapter only the
 * sky goes on.
 */
export default function HomeWhatWeDo() {
  const sectionRef = useRef(null);
  // Where the object lands: the stage's middle five-sixths, so it leaves room for the words either side
  const landRef = useRef(null);
  // A finger's press on the room: where and when, to tell a swipe
  const pressRef = useRef(null);
  // The held scroll through the services (its ScrollTrigger), and the service it has brought
  const stepsRef = useRef(null);
  const stepRef = useRef(0);
  // The service in view, and the way the last change went (1 on, −1 back; 0 none yet)
  const [{ active, direction }, setStep] = useState({ active: 0, direction: 0 });
  // The room held on screen, its controls on (CONTROLS)
  const [live, setLive] = useState(false);
  // Each arrow's blinks so far (by direction)
  const [blinks, setBlinks] = useState({});
  // The particle engine's view: landed (land 1) in its room on the stage (landRef), floating
  // (LANDING), changing as the clone's did and playing its particles' sound (as loud as the room is
  // in view, soundStrength), and the other shapes, baked ahead so each change is instant. Until the
  // chapter comes in, the backdrop alone (presence 0); no entrance — the shape all there, settled
  // ahead (`formed`), as the floor is — no ice cut either way, the room blending into the night at the
  // chapter's top and foot (`headAt`, `footAt`, `edges`). Behind it all, the page's one sky (`backdrop` "stars",
  // page-sky.js — the user, 2026-12-15: the same universe behind every section, no blue gradient)
  const [view] = useState(() => ({
    backdrop: "stars",
    left: 0,
    width: 1,
    scale: 1,
    turn: 0,
    presence: 0,
    land: 1,
    landing: LANDING,
    switch: "igloo",
    sound: true,
    soundStrength: 0,
    formed: true,
    // The chapter's top and foot on screen (0 top → 1 bottom): the room fades into the night at both
    headAt: 1,
    footAt: 2,
    edges: EDGES,
    // Into the pull away as it goes on to Clients, no further than ZOOM_OUT.to of it
    pull: 0,
    pullTo: ZOOM_OUT.to,
    hidden: false,
    // Steadier while the mouse is still: 30% of the particles' wander (all of it while it moves)
    calm: 0.3,
    shapes: homeServices.slice(1).map((service) => service.shape),
  }));
  const service = homeServices[active];

  /** An arrow blinks: the one back (−1) or on (1) */
  const blink = (way) => setBlinks((current) => ({ ...current, [way]: (current[way] ?? 0) + 1 }));

  /** The service before (−1) or after (1): the page scrolls to its place in the held scroll, which brings it */
  const change = (way) => {
    const steps = stepsRef.current;
    const index = stepRef.current + way;
    if (!steps || index < 0 || index >= count) return;
    const y = steps.start + (index / (count - 1)) * (steps.end - steps.start);
    if (window.lenis) window.lenis.scrollTo(y);
    else window.scrollTo({ top: y });
  };

  /** The pointer onto an arrow: it blinks, with the clone's tick */
  const hoverArrow = (way) => {
    blink(way);
    siteSound.play("arrow");
  };

  // The controls come on with the clone's long blip
  useEffect(() => {
    if (live) siteSound.play("switch");
  }, [live]);

  // The keyboard's arrow keys, while the controls are on (not while typing somewhere)
  useEffect(() => {
    if (!live) return undefined;
    const onKey = (event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.target.closest?.("input, textarea, select, [contenteditable]")) return;
      if (event.key === "ArrowRight") change(1);
      else if (event.key === "ArrowLeft") change(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useGSAP(
    () => {
      // The object with the chapter on screen; past it, paused
      const show = ({ progress }) => {
        view.presence = progress > 0 && progress < 1 ? 1 : 0;
        view.hidden = progress >= 1;
      };
      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: "top bottom",
        end: "bottom top",
        // Every change — a jump right past it too, which toggles nothing
        onUpdate: show,
        onRefresh: show,
      });

      // The held scroll, a screen of it for each service: the nearest one shows — the arrow its way
      // blinks and the clone's long blip plays (not for one the page opens on)
      const showAt = ({ progress }, opening = false) => {
        const index = Math.round(progress * (count - 1));
        const was = stepRef.current;
        if (index === was) return;
        stepRef.current = index;
        const way = Math.sign(index - was);
        setStep({ active: index, direction: way });
        if (opening) return;
        blink(way);
        siteSound.play("switch");
      };
      stepsRef.current = ScrollTrigger.create({
        trigger: sectionRef.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => showAt(self),
        onRefresh: (self) => showAt(self, true),
      });

      return () => {
        stepsRef.current = null;
        Object.assign(view, { presence: 0, hidden: false });
      };
    },
    { scope: sectionRef },
  );

  // The chapter scrolls up as the page does, in out of the statement and on out to Clients — no
  // transition either side (the user, 2026-12-15: none above it; 2026-12-16: "remove that transition
  // between them", Clients): no crack, no drift. `arrive` (its top up the screen, 0–1) and `leave` (its
  // foot up the screen) time its controls and sound; the room fades into the night at the chapter's
  // top and foot wherever they are on the screen (view.headAt, view.footAt, EDGES), the camera pulling
  // away as it goes (ZOOM_OUT — the user, 2026-12-16)
  useGSAP(
    () => {
      const cuts = { arrive: 0, leave: 0 };
      const phone = window.matchMedia(PHONE);
      const edges = () => {
        const { top, bottom } = sectionRef.current.getBoundingClientRect();
        const foot = bottom / window.innerHeight;
        // Phones pull away further and sooner, and their fade sweeps up the screen faster than the
        // chapter's foot does (EDGES.phone, ZOOM_OUT.phone)
        const zoomOut = phone.matches ? ZOOM_OUT.phone : ZOOM_OUT;
        view.edges = phone.matches ? EDGES.phone : EDGES;
        view.pullTo = zoomOut.to;
        view.headAt = top / window.innerHeight;
        view.footAt = phone.matches && foot < 1 ? 1 - (1 - foot) * EDGES.phone.sweep : foot;
        // The zoom out, evenly with the scroll over ZOOM_OUT's stretch — none with reduced motion, and
        // none once the chapter's gone (its room with it)
        const leave = 1 - foot;
        const zoom = clamp((leave + zoomOut.from) / (zoomOut.from + zoomOut.by));
        view.pull = !prefersReducedMotion() && foot > 0 ? zoom : 0;
      };
      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: "top bottom",
        end: "bottom top",
        onUpdate: edges,
        onRefresh: edges,
      });
      const apply = () => {
        const { arrive, leave } = cuts;
        // The zoom out, as it goes on to Clients — none with reduced motion
        setLive(arrive >= CONTROLS.revealed && leave <= 1 - CONTROLS.revealed);
        // The particles' sound, all there while the room's held, easing out as it goes either way
        const near = clamp((Math.min(arrive, 1 - leave) - (1 - SOUND.reach)) / SOUND.reach);
        view.soundStrength = near * near * (3 - 2 * near);
      };
      const track = (side) => (self) => {
        cuts[side] = self.progress;
        apply();
      };
      ScrollTrigger.create({
        trigger: sectionRef.current,
        ...PARALLAX_SCROLL.arrive,
        onUpdate: track("arrive"),
        onRefresh: track("arrive"),
      });
      ScrollTrigger.create({
        trigger: sectionRef.current,
        ...PARALLAX_SCROLL.leave,
        onUpdate: track("leave"),
        onRefresh: track("leave"),
      });
      return () => {
        Object.assign(view, { pull: 0, headAt: 1, footAt: 2, soundStrength: 0 });
      };
    },
    { scope: sectionRef },
  );

  // A finger swiped across the room, fast and far enough: the service after (swiped left) or before
  const press = (event) => {
    pressRef.current = live && event.pointerType === "touch" ? { x: event.clientX, at: performance.now() } : null;
  };
  const release = (event) => {
    const start = pressRef.current;
    pressRef.current = null;
    if (!start || event.pointerType !== "touch") return;
    const dragged = event.clientX - start.x;
    const speed = Math.abs(dragged) / Math.max((performance.now() - start.at) / 1000, 0.001);
    if (Math.abs(dragged) > CONTROLS.swipe && speed > CONTROLS.speed) change(dragged < 0 ? 1 : -1);
  };

  return (
    <section
      ref={sectionRef}
      id="what-we-do"
      aria-labelledby="what-we-do-title"
      onPointerDown={press}
      onPointerUp={release}
      onPointerCancel={() => (pressRef.current = null)}
      className="relative mt-what-we-do-gap h-what-we-do touch-pan-y text-paper"
    >
      {/* The page's backdrop — its one sky: fixed behind everything, taking no room (black till WebGL draws) */}
      {/* 100vh, not inset-0: a phone's address bar coming and going never resizes the canvas (that redrew it — a flicker) */}
      <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-screen bg-void">
        <ParticleVolume
          shape={homeServices[0].shape}
          morph={service.shape}
          direction={direction}
          view={view}
          surfaceRef={sectionRef}
          landRef={landRef}
          className="absolute inset-0"
        />
      </div>

      {/* For screen readers, the service the scroll (or an arrow) has brought */}
      <p aria-live="polite" className="sr-only">
        {service.name}
      </p>

      {/* The room, held on screen through the services: its words and the object's landing */}
      <div className="pointer-events-none sticky top-0 h-screen">
        <div ref={landRef} aria-hidden="true" className="absolute inset-y-0 left-1/2 w-5/6 -translate-x-1/2" />

        <Eyebrow as="h2" id="what-we-do-title" className="absolute top-page left-gutter md:top-12">
          What we do
        </Eyebrow>

        {/* Beside the object: the clone's arrows — none past the first service or the last */}
        <WhatWeDoArrows
          on={live}
          ways={{ [-1]: active > 0, 1: active < count - 1 }}
          level={LANDING.at}
          phoneLevel={PHONE_LEVEL}
          blinks={blinks}
          onChange={change}
          onHover={hoverArrow}
        />

        {/* On phones the floor reaches the foot of the screen, under the names: the night darkens it
            there so they read over it */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1/4 bg-linear-to-t from-void/70 to-transparent md:hidden"
        />

        {/* At the foot of the room: the names, the current one framed — its link to the service's page */}
        <WhatWeDoNames on={live} active={active} services={homeServices} onHover={() => siteSound.play("switch")} />
      </div>
    </section>
  );
}
