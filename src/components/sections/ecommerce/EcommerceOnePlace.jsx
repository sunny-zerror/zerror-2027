import EcommerceOnePlaceDemo from "@/components/sections/ecommerce/EcommerceOnePlaceDemo";
import ScrambleReveal from "@/components/ui/ScrambleReveal";

/**
 * Run your whole store from one place: the heading and its line centred, as See one in action has
 * them, and Zcom's dashboard under them in its window — a video's poster, a little blurred under its
 * play button (OnePlaceDemo). See-through on the page's backdrop alone. Nothing here animates in — no
 * heading or picture reveal as it loads or scrolls on (the user, 2026-12-12): it is simply there.
 */
export default function EcommerceOnePlace() {
  return (
    <section data-shape="none" className="relative pb-section text-paper">
      <div className="container flex flex-col items-center justify-center py-section text-center">
        <h2 className="h2 secondary-font">
          <ScrambleReveal lines={["Run your whole store from one place."]} />
        </h2>
        <p className="mt-4 max-w-xl text-body-lg text-mist">
          Products, stock, orders, payments, shipping and customers in one dashboard.
        </p>
      </div>

      <div className="container">
        <div className="mx-auto max-w-demo-wide rounded-xl bg-paper/90 p-1.5 shadow-2xl shadow-void/50">
          <EcommerceOnePlaceDemo />
        </div>
      </div>
    </section>
  );
}
