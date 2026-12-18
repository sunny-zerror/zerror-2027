import Button from "@/components/ui/Button";
import NightWorld from "@/components/ui/NightWorld";
import ScrambleReveal from "@/components/ui/ScrambleReveal";

/**
 * The 404, a screen tall: the planet at night — the backdrop Home's call and the contact page share
 * (NightWorld: the hero's land and sky without its gate, solid blue crystals on the snow, the pointer
 * turning the view), its model fetched with the page — and in the middle "404" over "Page not
 * found." scrambling in, and the way back home. No footer after it (data-no-footer).
 */
export default function NotFoundHero() {
  return (
    <section data-no-footer className="relative isolate min-h-screen overflow-clip bg-void text-paper">
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <NightWorld preload />
        {/* The middle darkened a touch, so the words read over the land — not as far out as the crystals */}
        <div className="absolute inset-0 bg-radial-[closest-side] from-void/80 via-void/55 to-transparent" />
      </div>

      <div className="container flex min-h-screen flex-col items-center justify-center py-header text-center">
        <div className="flex flex-col items-center" data-reveal="fade">
          <h1 className="text-h1 text-paper md:text-display">
            <ScrambleReveal
              lines={["404", ["Page ", "not found."]]}
              accent="not found."
              accentClassName="secondary-font"
            />
          </h1>
          <p className="mt-6 max-w-contact text-body-lg text-mist">
            The page you&apos;re looking for has drifted off into the night — moved, renamed or never here at all.
          </p>
          <Button href="/" className="mt-stack">
            Back to home
          </Button>
        </div>
      </div>
    </section>
  );
}
