import EcommerceOnePlaceDemo from "@/components/sections/ecommerce/EcommerceOnePlaceDemo";
import ScrambleReveal from "@/components/ui/ScrambleReveal";

/**
 * Run your whole store from one place: the heading and its line centred in a screen of their own,
 * held there (position: sticky) while Zcom's dashboard, in its window — a video's poster, a little
 * blurred under its play button (OnePlaceDemo) — scrolls up over them (the user, 2026-12-16: "100vh
 * section in center… sticky, and above it the play video frame will come over it"). Plain CSS, no
 * scroll script. See-through on the page's backdrop alone; nothing else animates in (the user,
 * 2026-12-12). On phones it just scrolls: no hold, no screen of its own (the user, 2026-12-17).
 */
export default function EcommerceOnePlace() {
  return (
    <section data-shape="none" className="relative pb-section text-paper">
      <div className="container flex flex-col items-center pt-section pb-stack text-center md:sticky md:top-0 md:h-screen md:justify-center md:py-0">
        <h2 className="text-title">
          <ScrambleReveal lines={["Run your whole store from one place."]} />
        </h2>
        <p className="mt-4 max-w-xl text-body text-mist">
          Products, stock, orders, payments, shipping and customers in one dashboard.
        </p>
      </div>

      {/* Over the held words as it scrolls up (md+); just below them on phones */}
      <div className="relative z-10 container">
        <div className="mx-auto max-w-demo-wide rounded-xl bg-paper/90 p-1.5 shadow-2xl shadow-void/50">
          <EcommerceOnePlaceDemo />
        </div>
      </div>
    </section>
  );
}
