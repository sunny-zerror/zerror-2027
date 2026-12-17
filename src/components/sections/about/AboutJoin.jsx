import JoinForm from "@/components/sections/about/JoinForm";
import Eyebrow from "@/components/ui/Eyebrow";
import ScrambleReveal from "@/components/ui/ScrambleReveal";

/**
 * Join us (About chapter 07): the page's world come down out of the stars onto the planet at night
 * as its top comes up the screen (AboutStage, about-world.js — the Home hero's land and sky without
 * its gate, solid blue crystals on the snow, the land Home's call and the contact page stand on too),
 * and the page's one primary button. No world of its own and no transition: it scrolls up after the
 * team, see-through over the page's (the user, 2026-12-15). Where WebGL can't run, the night's haze
 * stands in behind it.
 */
export default function AboutJoin() {
  return (
    <section
      data-about-call
      aria-labelledby="join-title"
      className="relative isolate flex min-h-screen items-center overflow-hidden text-paper"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 hidden bg-night-haze group-data-[world=none]/about:block"
      />
      <div className="container flex flex-col items-center gap-6 py-section text-center md:-mt-section">
        <Eyebrow data-reveal="fade">Join us</Eyebrow>
        <h2 id="join-title" className="text-h2 leading-tight md:text-h1">
          <ScrambleReveal lines={["Become a", "Zerrorian"]} />
        </h2>
        <div className="mt-6" data-reveal="fade">
          <JoinForm />
        </div>
      </div>
    </section>
  );
}
