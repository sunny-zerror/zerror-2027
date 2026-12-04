import Image from "next/image";

/**
 * Run your whole store from one place: the heading top left, the line top right, and Zcom's
 * dashboard under them in its window. See-through on the page's backdrop alone.
 */
export default function EcommerceOnePlace() {
  return (
    <section data-shape="none" className="relative py-section text-paper">
      <div className="container flex flex-col gap-4 md:flex-row md:items-start md:justify-between md:gap-grid">
        <h2 className="h5 secondary-font" data-heading-effect>
          Run your whole store <br />
          <span className="text-mist">from one place.</span>
        </h2>
        <p className="max-w-xs text-caption text-mist md:text-right">
          Products, stock, orders, payments, shipping and customers in one dashboard.
        </p>
      </div>

      <div className="container mt-stack md:mt-section">
        <div className="mx-auto max-w-demo rounded-xl bg-paper/90 p-1.5 shadow-2xl shadow-void/50" data-img-effect>
          <Image
            src="/images/ecommerce/dashboard.jpg"
            alt="Zcom's dashboard: a store's sales, orders and visitors for the last 30 days, with the day's to-do list"
            width={2080}
            height={1181}
            sizes="(min-width: 48rem) 64rem, 100vw"
            className="h-auto w-full rounded-lg"
          />
        </div>
      </div>
    </section>
  );
}
