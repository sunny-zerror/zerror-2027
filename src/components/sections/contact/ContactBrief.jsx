import Image from "next/image";
import ContactForm from "@/components/sections/contact/ContactForm";
import ContactWorld from "@/components/sections/contact/ContactWorld";
import { siteConfig } from "@/config/site";

/**
 * The contact page, one screen tall (from md up exactly the screen; phones grow with the form): the
 * planet's land at night with its crystals — live, the Home and About calls' world (ContactWorld),
 * over its still till it's in — the title low on the left, and the brief (ContactForm)
 * up on the right just under the header, its buttons at the bottom right, level with the title.
 */
export default function ContactBrief() {
  return (
    <section className="relative isolate min-h-svh overflow-hidden bg-void text-paper md:h-svh">
      <Image
        src="/images/contact/planet.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-10 object-cover object-bottom"
      />
      <ContactWorld />
      {/* The form's side darkened a touch, so its lines read over the land */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-l from-void/60 via-void/20 to-transparent"
      />

      <div className="container grid min-h-svh gap-stack pt-page pb-section md:h-full md:min-h-0 md:grid-cols-2 md:gap-grid md:pt-header md:pb-stack">
        <h1 className="text-h2 leading-tight md:row-start-1 md:self-end md:pb-2" data-heading-effect>
          <span className="sr-only">Contact {siteConfig.name}: </span>
          Tell us about
          <br />
          your brand.
        </h1>
        <div className="md:col-start-2 md:row-start-1 md:min-h-0 md:pt-10" data-reveal="fade">
          <ContactForm />
        </div>
      </div>
    </section>
  );
}
