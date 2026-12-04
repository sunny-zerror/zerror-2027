import Image from "next/image";
import JoinForm from "@/components/sections/about/JoinForm";
import Eyebrow from "@/components/ui/Eyebrow";

/** Join us (About chapter 07): on the planet's land with its crystals, the page's one primary button */
export default function AboutJoin() {
  return (
    <section
      aria-labelledby="join-title"
      className="relative isolate flex min-h-svh items-center overflow-hidden bg-void text-paper"
    >
      <Image
        src="/images/about/join-planet.jpg"
        alt=""
        fill
        sizes="100vw"
        className="-z-10 object-cover object-bottom"
      />
      <div className="container flex flex-col items-center gap-6 py-section text-center md:-mt-section">
        <Eyebrow data-reveal="fade">Join us</Eyebrow>
        <h2 id="join-title" className="text-h2 leading-tight md:text-h1" data-heading-effect>
          Become a
          <br />
          Zerrorian
        </h2>
        <div className="mt-6" data-reveal="fade">
          <JoinForm />
        </div>
      </div>
    </section>
  );
}
