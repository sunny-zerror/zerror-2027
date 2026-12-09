import Image from "next/image";
import BookACallForm from "@/components/sections/book-a-call/BookACallForm";
import { siteConfig } from "@/config/site";

/**
 * The Book a call page, laid out as the contact page is (ContactBrief): the planet's land at night
 * — the same still, so it's already in the browser's cache coming from there — the title low on the
 * left, and the booking (BookACallForm) up on the right, its buttons at the bottom right, level
 * with the title. A screen tall, and taller when a long month or a small screen needs it. Nothing
 * here moves but the title and the form coming in: a still image and plain CSS, light on any device.
 */
export default function BookACallScreen() {
  return (
    <section className="relative isolate min-h-svh overflow-hidden bg-void text-paper">
      <Image
        src="/images/contact/planet.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-10 object-cover object-bottom"
      />
      {/* The booking's side darkened a touch, so its card and lines read over the land */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-l from-void/60 via-void/20 to-transparent"
      />

      <div className="container grid min-h-svh gap-stack pt-page pb-section md:grid-cols-2 md:gap-grid md:pt-header md:pb-stack">
        <h1 className="text-h2 leading-tight md:row-start-1 md:self-end md:pb-2" data-heading-effect>
          Book a call
          <br />
          <span className="text-paper/60">with the team.</span>
          <span className="sr-only"> A video call with {siteConfig.name}.</span>
        </h1>
        <div className="flex flex-col md:col-start-2 md:row-start-1 md:pt-10" data-reveal="fade">
          <BookACallForm />
        </div>
      </div>
    </section>
  );
}
