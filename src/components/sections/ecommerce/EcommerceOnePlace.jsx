import EcommerceOnePlaceDemo from "@/components/sections/ecommerce/EcommerceOnePlaceDemo";

/**
 * Run your whole store from one place: the heading top left, the line top right, and Zcom's
 * dashboard under them in its window — a video's poster, a little blurred under its play button
 * (OnePlaceDemo). See-through on the page's backdrop alone. Nothing here animates in — no heading
 * or picture reveal as it loads or scrolls on (the user, 2026-12-12): it is simply there.
 */
export default function EcommerceOnePlace() {
  return (
    <section data-shape="none" className="relative py-section text-paper">
      <div className="container flex flex-col gap-4 md:flex-row md:items-start md:justify-between md:gap-grid">
        <h2 className="h5 secondary-font">
          Run your whole store <br />
          <span className="text-mist">from one place.</span>
        </h2>
        <p className="max-w-xs text-caption text-mist md:text-right">
          Products, stock, orders, payments, shipping and customers in one dashboard.
        </p>
      </div>

      <div className="container mt-stack md:mt-section">
        <div className="mx-auto max-w-demo-wide rounded-xl bg-paper/90 p-1.5 shadow-2xl shadow-void/50">
          <EcommerceOnePlaceDemo />
        </div>
      </div>
    </section>
  );
}
