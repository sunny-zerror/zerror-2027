import JoinForm from "@/components/sections/about/JoinForm";
import Eyebrow from "@/components/ui/Eyebrow";
import ScrambleReveal from "@/components/ui/ScrambleReveal";
import NightWorld from "@/components/ui/NightWorld";

/**
 * Its world is made this far ahead of it coming on screen — from about the walk's lake on, its
 * dearer steps on the moments the reader rests (night-world.js BUILD), so it's live on arrival
 * rather than finishing as the call comes up (three.js is already in for the walk by then)
 */
const AHEAD = "600% 0px";

/**
 * Join us (About chapter 07): the planet at night, live (NightWorld — the Home hero's land and sky
 * without its gate, solid blue crystals on the snow, the backdrop Home's call and the contact page
 * share), and the page's one primary button. It simply scrolls up after the team: About's one cut
 * is the walk's into the team (the user, 2026-12-10).
 */
export default function AboutJoin() {
  return (
    <section
      aria-labelledby="join-title"
      className="relative isolate flex min-h-svh items-center overflow-hidden bg-void text-paper"
    >
      <NightWorld ahead={AHEAD} rise className="-z-10" />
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
