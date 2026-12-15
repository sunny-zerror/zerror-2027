"use client";

import { useEffect, useRef, useState } from "react";
import WhatWeDoArrows from "@/components/sections/home/what-we-do/WhatWeDoArrows";
import WhatWeDoNames from "@/components/sections/home/what-we-do/WhatWeDoNames";
import Eyebrow from "@/components/ui/Eyebrow";
import ParticleVolume from "@/components/ui/ParticleVolume";
import { homeServices } from "@/data/homeServices";
import { siteSound } from "@/lib/audio/site-sound";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cutMask, ICE_CUT, PARALLAX_SCROLL } from "@/lib/ice-cut";
import { prefersReducedMotion } from "@/utils/motion";

/**
 * The object's place (particle-volume.js LAND, as view.landing): its larger side `width` of the
 * stage's middle five-sixths (no more than `height` of its height), its centre `at` of the way down,
 * face on (`tilt` 0), seen through the IGLOO clone's own lens in its links room (`fov` 30°), over its
 * footer floor (`platform`, igloo-floor.js) at the clone's own size beside it (`podium` 1), inside
 * its forcefield and under its ring of light (`room`, igloo-room.js) — every shape centred, floating
 * where the clone's do, the floor's top 0.345 under its middle — so the room reaches across the
 * screen round it. The engine is fixed behind the page, so object and room `ride` the stage: they
 * come in and go with it, and stay while it's held. Cutting away to Clients its camera `pull`s away
 * as the clone's does out of its links room (view.pull, particle-volume.js PULL: backing off and
 * tilting down — the room shrinking away; the user, 2026-12-15: the clone's zoom out, not the wide
 * angle of 2026-12-11, which went on 2026-12-14)
 */
const LANDING = {
  width: 0.48,
  height: 0.6,
  at: 0.46,
  tilt: 0,
  fov: 30,
  podium: 1,
  platform: "floor",
  room: true,
  ride: true,
  pull: true,
};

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
 * well"), the room riding up with the chapter. It goes on to Clients, right after it, as the
 * clone's scenes hand over — never held (the user, 2026-12-15): the clone's slanted crack sweeping the
 * screen over it, the room running on ahead of the scroll a little as its camera pulls away as the
 * clone's does out of its links room — shrinking and tilting off — Clients trailing in below. The
 * engine cuts its side, the words follow the crack.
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
  // The room held on screen: its words and the object's landing — what shows below the crack coming
  // in, and above it leaving
  const stageRef = useRef(null);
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
  // ahead (`formed`), as the floor is — leaving, cut out to Clients (`cutOut`; `cut`, the way in out of
  // the hero, has none now: it stays 0). Behind it all, the page's one sky (`backdrop` "stars",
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
    hidden: false,
    cut: 0,
    cutOut: 0,
    pull: 0,
    wide: 0,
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

  // In out of the statement, the chapter scrolls up as the page does — no cut, no gap before it (the
  // user, 2026-12-15: "remove the transition present above my what we do section… that white space as
  // well"); `arrive` (its top up the screen, 0–1) times its controls and sound. Out to Clients as the IGLOO clone's scenes hand over — scrolling as
  // the page does, never held, Clients right after it (the user, 2026-12-15: "same section
  // transition… same spacing… zoom… parallax… y-axis movement… don't make any section sticky"): over
  // the one screen of scroll in which its foot goes up the screen (PARALLAX_SCROLL.leave, `leave`) the
  // clone's own crack sweeps the screen — slanted (ICE_CUT.slope, view.leaveSlope), the engine cutting
  // its side, the page's sky beyond it (view.cutNight), the words following — while the room runs on
  // ahead of the scroll as the clone's first scene drifts (ICE_CUT.parallax × progress³ of a screen) and
  // its camera pulls away as the clone's does out of its links room (view.pull: backing off, tilting
  // down — the zoom out). Clients trails in below the crack (IceCut clone). With reduced motion the
  // room scrolls off as ever, the camera still, the crack crossing it
  useGSAP(
    () => {
      const stage = stageRef.current;
      const cuts = { arrive: 0, leave: 0 };
      const apply = () => {
        const { arrive, leave } = cuts;
        const screen = window.innerHeight;
        const calm = prefersReducedMotion();
        const leaving = leave > 0 && leave < 1;
        // Leaving, its foot up the screen with the page, and further up by the clone's drift
        const drift = leaving && !calm ? ICE_CUT.parallax * leave ** 3 : 0;
        stage.style.transform = drift ? `translate3d(0, ${(-drift * screen).toFixed(2)}px, 0)` : "";
        // The words follow the crack leaving: the section's foot (the stage's) as far up the screen as
        // the page and the drift have it
        const mask = cutMask(
          { leave },
          {
            bottom: (leave + drift) * screen,
            screen,
            slope: ICE_CUT.slope,
            width: window.innerWidth,
            height: stage.offsetHeight,
          },
        );
        Object.assign(stage.style, { maskImage: mask, webkitMaskImage: mask });
        view.cutOut = leave;
        view.leaveSlope = ICE_CUT.slope;
        // The camera pulling away as the crack climbs — back where it was once the room's gone
        view.pull = leaving && !calm ? leave : 0;
        // The page's sky beyond the crack leaving — Clients is drawn over it there (the user,
        // 2026-12-15: one sky behind every section; it was black, never the night's blue glow)
        view.cutNight = true;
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
        Object.assign(stage.style, { transform: "", maskImage: "", webkitMaskImage: "" });
        Object.assign(view, { cut: 0, cutOut: 0, pull: 0, cutNight: false, wide: 0, soundStrength: 0 });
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
      <div className="pointer-events-none fixed inset-0 -z-10 bg-void">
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
      <div ref={stageRef} className="pointer-events-none sticky top-0 h-svh">
        <div ref={landRef} aria-hidden="true" className="absolute inset-y-0 left-1/2 w-5/6 -translate-x-1/2" />

        <Eyebrow as="h2" id="what-we-do-title" className="absolute top-page left-gutter md:top-12">
          What we do
        </Eyebrow>

        {/* Beside the object: the clone's arrows — none past the first service or the last */}
        <WhatWeDoArrows
          on={live}
          ways={{ [-1]: active > 0, 1: active < count - 1 }}
          level={LANDING.at}
          blinks={blinks}
          onChange={change}
          onHover={hoverArrow}
        />

        {/* At the foot of the room: the names, the current one framed — its link to the service's page */}
        <WhatWeDoNames on={live} active={active} services={homeServices} onHover={() => siteSound.play("switch")} />
      </div>
    </section>
  );
}
