import ContactPaths from "@/components/sections/contact/ContactPaths";
import NightWorld from "@/components/ui/NightWorld";
import { siteConfig } from "@/config/site";

/**
 * The contact page, a screen tall (taller when a step, an error or a small screen needs it): the
 * planet at night — the Home hero's land and sky without its gate, solid blue crystals on the snow,
 * the backdrop the Home and About calls share (NightWorld), its model fetched with the page — and in
 * the middle of the screen ContactPaths: first "How can we help?" with its two cards, then the one
 * picked, with a Back to the cards. The world is always one screen, held still against it, so the
 * panels coming and going never resize it; black till it's in, no picture first. The page's h1 is
 * for screen readers and search only; the question is the first thing seen. No footer after it
 * (data-no-footer).
 */
export default function ContactBrief() {
  return (
    <section data-no-footer className="relative isolate min-h-screen overflow-clip bg-void text-paper">
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <div className="sticky top-0 h-screen">
          <NightWorld preload />
          {/* The middle darkened a touch, so the panel's lines read over the land — not as far out as the crystals */}
          <div className="absolute inset-0 bg-radial-[closest-side] from-void/60 via-void/30 to-transparent" />
        </div>
      </div>

      <h1 className="sr-only">Contact {siteConfig.name}</h1>

      <div className="container flex min-h-screen flex-col items-center justify-center py-header">
        <div className="my-stack flex w-full max-w-contact flex-col" data-reveal="fade">
          <ContactPaths />
        </div>
      </div>
    </section>
  );
}
