import {
  RiAddLine,
  RiArrowDownSLine,
  RiHeartLine,
  RiImageLine,
  RiMenuLine,
  RiSearchLine,
  RiShoppingBagLine,
} from "@remixicon/react";
import Image from "next/image";
import { shop } from "@/data/runWindows";
import { cn } from "@/utils/cn";

/*
 * nobo.'s site, as How it usually runs' windows draw it — every page drawn to its frame (shop-frame:
 * its spacing and type are in the page's own pixels, globals.css, so it reads the same at any size).
 * `wire` draws a page as its wireframe (grey boxes where the photos go); `sizes`: the photos' widths
 * on screen.
 */

/**
 * A photo — or, in a wireframe, the grey box with an image mark where it will go. With `play` it
 * settles in from a little larger (the Motion window).
 */
function Photo({ item, wire, sizes, play, className }) {
  return (
    <div className={cn("relative overflow-hidden bg-line", className)}>
      {wire ? (
        <RiImageLine className="absolute top-1/2 left-1/2 size-8 -translate-1/2 text-muted" />
      ) : (
        <Image
          src={item.image}
          alt={item.alt}
          fill
          sizes={sizes}
          className={cn("cover", play && "animate-site-settle")}
        />
      )}
    </div>
  );
}

/** The bag, with how many things are in it */
function Bag() {
  return (
    <span className="relative">
      <RiShoppingBagLine className="size-5" />
      <span className="absolute -top-1.5 -right-2 center size-4 rounded-full bg-ink text-shop-tiny text-paper">
        {shop.bag}
      </span>
    </span>
  );
}

/** The bar and the menu along the top of every page */
function Header({ phone }) {
  if (phone) {
    return (
      <>
        <p className="center h-8 bg-ink text-shop-small tracking-wide text-paper uppercase">{shop.bar[0]}</p>
        <div className="flex h-14 items-center justify-between border-b border-line px-5">
          <RiMenuLine className="size-5" />
          <span className="accent-font text-shop-title">{shop.name}</span>
          <Bag />
        </div>
      </>
    );
  }
  return (
    <>
      <p className="flex h-9 items-center justify-between bg-ink px-12 text-shop-small tracking-wide text-paper uppercase">
        {shop.bar.map((item) => (
          <span key={item}>{item}</span>
        ))}
      </p>
      <div className="flex h-18 items-center justify-between border-b border-line px-12">
        <span className="accent-font text-shop-title">{shop.name}</span>
        <span className="flex gap-8 text-shop-small tracking-wide uppercase">
          {shop.links.map((link) => (
            <span key={link}>{link}</span>
          ))}
        </span>
        <span className="flex gap-5">
          <RiSearchLine className="size-5" />
          <RiHeartLine className="size-5" />
          <Bag />
        </span>
      </div>
    </>
  );
}

/** A product: its photo (with its tag and the heart), name and price. `hotspot`: outlined in Figma's prototype blue */
function Product({ item, wire, sizes, hotspot, className, style }) {
  return (
    <li style={style} className={className}>
      <div className={cn("relative", hotspot && "outline-2 outline-offset-2 outline-brand")}>
        <Photo item={item} wire={wire} sizes={sizes} className="aspect-3/4" />
        {item.tag && (
          <span className="absolute top-3 left-3 bg-paper px-2 py-1 text-shop-tiny tracking-wide uppercase">
            {item.tag}
          </span>
        )}
        <RiHeartLine className="absolute top-3 right-3 size-4.5" />
      </div>
      <p className="mt-3 text-shop-body">{item.name}</p>
      <p className="text-shop-small text-muted">{item.price}</p>
    </li>
  );
}

/** A row of products under its title, four across (two on a phone) */
function Shelf({ title, items, phone, wire, sizes, hotspot, rise, rising }) {
  return (
    <div className={phone ? "px-5 py-8" : "px-12 py-14"}>
      <div className="flex items-end justify-between">
        <p className="text-shop-title">{title}</p>
        <span className="text-shop-small text-muted underline">{shop.more}</span>
      </div>
      <ul className={cn("grid", phone ? "mt-4 grid-cols-2 gap-x-3 gap-y-6" : "mt-6 grid-cols-4 gap-6")}>
        {items.map((item, index) => (
          <Product
            key={item.name}
            item={item}
            wire={wire}
            sizes={sizes}
            hotspot={hotspot && index === items.length - 1}
            className={rising}
            {...rise?.(500 + index * 120)}
          />
        ))}
      </ul>
    </div>
  );
}

/**
 * nobo.'s homepage, down to its first shelf: a desktop page, or with `phone` the page on a phone
 * (the whole live site is LiveSite.jsx). `play` opens it as its motion is planned (words rise in, photos settle); `hotspot` outlines
 * the first shelf's last product, the one its prototype opens.
 */
export function ShopHome({ phone = false, wire = false, play = false, hotspot = false, sizes, className }) {
  const { hero } = shop;
  // With `play`, a block rises in `delay` ms after the page opens
  const rising = play ? "animate-site-rise" : undefined;
  const rise = play ? (delay) => ({ style: { animationDelay: `${delay}ms` } }) : undefined;
  const shelf = { title: shop.shelf, items: shop.products, phone, wire, sizes, hotspot, rise, rising };

  if (phone) {
    return (
      <div className={cn("shop-frame-phone bg-paper secondary-font text-ink", className)}>
        <Header phone />
        <Photo item={hero} wire={wire} sizes={sizes} play={play} className="aspect-4/5" />
        <div {...rise?.(150)} className={cn("px-5 py-8", rising)}>
          <p className="accent-font text-shop-headline">{hero.title}</p>
          <p className="mt-3 text-shop-body text-muted">{hero.text}</p>
          <span className="mt-6 center h-12 bg-ink text-shop-small tracking-wide text-paper uppercase">
            {hero.action}
          </span>
        </div>
        <Shelf {...shelf} />
      </div>
    );
  }

  return (
    <div className={cn("shop-frame bg-paper secondary-font text-ink", className)}>
      <Header />
      <div className="grid h-140 grid-cols-2">
        <div className="flex flex-col items-start justify-center px-12">
          <p {...rise?.(0)} className={cn("accent-font text-shop-hero", rising)}>
            {hero.title}
          </p>
          <p {...rise?.(150)} className={cn("mt-5 max-w-90 text-shop-body text-muted", rising)}>
            {hero.text}
          </p>
          <span
            {...rise?.(300)}
            className={cn("mt-8 bg-ink px-7 py-3.5 text-shop-small tracking-wide text-paper uppercase", rising)}
          >
            {hero.action}
          </span>
        </div>
        <Photo item={hero} wire={wire} sizes={sizes} play={play} />
      </div>
      <Shelf {...shelf} />
    </div>
  );
}

/** A product's page on a desktop: the photo, and beside it the name, price, sizes, the button and the details */
export function ShopProduct({ wire = false, sizes, className }) {
  const { product } = shop;
  return (
    <div className={cn("shop-frame bg-paper secondary-font text-ink", className)}>
      <Header />
      <p className="flex gap-2 px-12 py-4 text-shop-small text-muted">
        {["Home", ...product.crumbs, product.name].map((crumb, index) => (
          <span key={crumb}>
            {index > 0 && "/ "}
            {crumb}
          </span>
        ))}
      </p>
      <div className="grid grid-cols-2 gap-14 px-12">
        <Photo item={product} wire={wire} sizes={sizes} className="aspect-4/5" />
        <div className="pt-6">
          <p className="text-shop-small tracking-wide text-muted uppercase">{product.tag}</p>
          <p className="mt-2 accent-font text-shop-headline">{product.name}</p>
          <p className="mt-3 text-shop-title">{product.price}</p>
          <p className="mt-8 text-shop-small">
            Colour: <span className="text-muted">{product.colour}</span>
          </p>
          <p className="mt-6 text-shop-small">Size</p>
          <span className="mt-2 flex gap-2">
            {product.sizes.map((size) => (
              <span
                key={size}
                className={cn(
                  "center h-11 w-14 border text-shop-small",
                  size === product.size ? "border-ink bg-ink text-paper" : "border-line",
                )}
              >
                {size}
              </span>
            ))}
          </span>
          <span className="mt-8 center h-14 bg-ink text-shop-small tracking-wide text-paper uppercase">
            {product.action}
          </span>
          <p className="mt-3 text-center text-shop-small text-muted">{shop.bar[2]}</p>
          <p className="mt-8 text-shop-body text-muted">{product.text}</p>
          <ul className="mt-8 border-b border-line">
            {product.details.map((detail) => (
              <li key={detail} className="flex items-center justify-between border-t border-line py-4 text-shop-small">
                {detail}
                <RiAddLine className="size-4" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/** A collection's page on a desktop: its title, the filters and two rows of products */
export function ShopCollection({ wire = false, sizes, className }) {
  const { collection } = shop;
  return (
    <div className={cn("shop-frame bg-paper secondary-font text-ink", className)}>
      <Header />
      <div className="flex items-end justify-between px-12 pt-10 pb-6">
        <p className="accent-font text-shop-headline">{collection.title}</p>
        <p className="text-shop-small text-muted">{collection.count}</p>
      </div>
      <div className="flex items-center justify-between border-y border-line px-12 py-4 text-shop-small">
        <span className="flex gap-3">
          {collection.filters.map((filter) => (
            <span key={filter} className="flex items-center gap-1 border border-line px-3 py-1.5">
              {filter}
              <RiArrowDownSLine className="size-3.5" />
            </span>
          ))}
        </span>
        <span className="flex items-center gap-1">
          Sort: {collection.sort}
          <RiArrowDownSLine className="size-3.5" />
        </span>
      </div>
      <ul className="grid grid-cols-4 gap-x-6 gap-y-10 px-12 pt-8 pb-14">
        {[...shop.products, ...shop.bestsellers.items].map((item) => (
          <Product key={item.name} item={item} wire={wire} sizes={sizes} />
        ))}
      </ul>
    </div>
  );
}
