import Image from "next/image";
import ContactPaths from "@/components/sections/contact/ContactPaths";
import ContactWorld from "@/components/sections/contact/ContactWorld";
import { siteConfig } from "@/config/site";

/**
 * The contact page, a screen tall (taller when a long month or a small screen needs it): the
 * planet's land at night with its crystals — live, the Home and About calls' world (ContactWorld),
 * over its still till it's in — the title low on the left, and on the right ContactPaths: first
 * "Start a project or schedule a call?", then that one's steps, up just under the header, their
 * buttons at the bottom right, level with the title. The world is always one screen, held still
 * against it, so the panels coming and going never resize it; from md up the title stays low on
 * the screen while a taller panel scrolls past.
 */
export default function ContactBrief() {
  return (
    <section className="relative isolate min-h-svh overflow-clip bg-void text-paper">
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <div className="sticky top-0 h-svh">
          <Image
            src="/images/contact/planet.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-bottom"
          />
          <ContactWorld />
          {/* The form's side darkened a touch, so its lines read over the land */}
          <div className="absolute inset-0 bg-linear-to-l from-void/60 via-void/20 to-transparent" />
        </div>
      </div>

      <div className="container grid min-h-svh gap-stack pt-page pb-section md:grid-cols-2 md:gap-grid md:pt-header md:pb-stack">
        <h1
          className="text-h2 leading-tight md:sticky md:bottom-stack md:row-start-1 md:self-end md:pb-2"
          data-heading-effect
        >
          <span className="sr-only">Contact {siteConfig.name}: </span>
          Tell us about
          <br />
          your brand.
        </h1>
        <div className="flex flex-col md:col-start-2 md:row-start-1 md:pt-10" data-reveal="fade">
          <ContactPaths />
        </div>
      </div>
    </section>
  );
}
