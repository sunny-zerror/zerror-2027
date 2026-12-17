"use client";

import { RiCheckLine, RiCloseLine } from "@remixicon/react";
import { useRef } from "react";
import { platformComparison, platforms } from "@/data/platformComparison";
import { gsap, useGSAP } from "@/lib/gsap";
import { cn } from "@/utils/cn";
import ScrambleReveal from "@/components/ui/ScrambleReveal";

/** A tick in brand blue, or a cross in a dim ring — read out as yes or no */
function Mark({ yes }) {
  return (
    <span
      data-mark
      className={cn(
        "inline-flex size-5 items-center justify-center rounded-full",
        yes ? "bg-brand text-paper" : "border border-paper/25 bg-paper/5 text-paper/80",
      )}
    >
      {yes ? <RiCheckLine aria-hidden="true" size={12} /> : <RiCloseLine aria-hidden="true" size={11} />}
      <span className="sr-only">{yes ? "Yes" : "No"}</span>
    </span>
  );
}

/**
 * Why brands choose Zcom: the heading top left, the line top right, and under them Zcom against the
 * other platforms (src/data/platformComparison.js), its column picked out in brand blue. See-through
 * on the page's backdrop alone (data-shape="none": the landed cart has gone by now).
 *
 * As it scrolls in, the rows rise in one after another, Zcom's column fills with blue from the top
 * down, and the marks pop in row by row — once, and not at all with reduced motion. On phones the
 * table scrolls sideways, the features held at the left.
 */
export default function EcommerceWhyZcom() {
  const tableRef = useRef(null);

  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        const rows = tableRef.current.querySelectorAll("tr");
        gsap
          .timeline({ scrollTrigger: { trigger: tableRef.current, start: "top 80%", once: true } })
          .from(rows, { opacity: 0, y: 14, duration: 0.7, stagger: 0.06, ease: "power3.out" })
          .from("[data-zcom-band]", { scaleY: 0, duration: 0.45, stagger: 0.06, ease: "power2.out" }, 0.1)
          .from("[data-mark]", { scale: 0.5, opacity: 0, duration: 0.4, stagger: 0.015, ease: "back.out(2)" }, 0.3);
      });
    },
    { scope: tableRef },
  );

  return (
    <section data-shape="none" className="relative py-section text-paper">
      <div className="container flex flex-col gap-4 md:flex-row md:items-start md:justify-between md:gap-grid">
        <h2 className="text-title">
          <ScrambleReveal lines={["Why brands", "choose Zcom."]} accent="choose Zcom." accentClassName="not-italic" />
        </h2>
        <p className="text-body text-mist md:max-w-xs md:text-right">
          Others sell you a platform. <br className="max-md:hidden" />
          Zcom comes with the team.
        </p>
      </div>

      <div className="container mt-stack">
        {/* The whole table on the screen at any width, no sideways scroll (the user, 2026-12-17): on
            phones the platforms' names run up their narrow columns */}
        <div className="overflow-hidden rounded-xl border border-paper/15">
          {/* isolate: Zcom's blue sits under the cells' content, never behind the page */}
          <table ref={tableRef} className="isolate w-full table-fixed border-collapse text-caption">
            <caption className="sr-only">Zcom compared with Shopify, WooCommerce and Squarespace</caption>
            <colgroup>
              <col className="w-[44%] md:w-2/5" />
              {platforms.map((platform) => (
                <col key={platform} />
              ))}
            </colgroup>
            <thead>
              <tr className="border-b border-paper/15">
                <th scope="col" className="px-3 py-5 text-left align-bottom font-normal md:px-6 md:align-middle">
                  Features
                </th>
                {platforms.map((platform, index) => (
                  <th
                    key={platform}
                    scope="col"
                    className={cn(
                      "relative px-1 py-4 text-center font-normal md:px-2 md:py-5",
                      index === 0 && "h6 primary-font",
                    )}
                  >
                    {/* Zcom's column, picked out: solid blue at the top, a wash of it down the rows */}
                    {index === 0 && (
                      <span aria-hidden="true" data-zcom-band className="absolute inset-0 -z-10 origin-top bg-brand" />
                    )}
                    <span className="inline-block max-md:rotate-180 max-md:[writing-mode:vertical-rl]">{platform}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {platformComparison.map(({ feature, has }) => (
                <tr key={feature} className="border-b border-paper/10 last:border-b-0">
                  <th scope="row" className="px-3 py-3.5 text-left font-normal md:px-6">
                    {feature}
                  </th>
                  {has.map((yes, index) => (
                    <td key={platforms[index]} className="relative px-1 py-3.5 text-center md:px-2">
                      {index === 0 && (
                        <span
                          aria-hidden="true"
                          data-zcom-band
                          className="absolute inset-0 -z-10 origin-top bg-brand/15"
                        />
                      )}
                      <Mark yes={yes} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
