"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import TeamCaption from "./TeamCaption";

/** A card's width: a quarter of the screen from md (four across, edge to edge), half on phones */
const SIZES = "(min-width: 48rem) 25vw, 50vw";

/**
 * A team card (AboutTeam): the person's particle portrait at rest; hovered — or focused from the
 * keyboard, or tapped on a touch screen (a second tap puts it back) — their photo fades in over it,
 * 300 ms ease-out, and their name and role come (TeamCaption). With reduced motion it's the same
 * plain crossfade (the designer, 2026-12-18): its 300 ms kept over the site's instant changes.
 *
 * The portraits at rest load early, preloaded from the page's head (the design team found the team
 * "a bit slow" to load), a tiny copy of each standing in meanwhile; each photo right after its
 * portrait, long before anyone gets to hover it — and till it's in, the portrait shows through. The
 * photo says nothing to a screen reader: the portrait already says who it is.
 */
export default function TeamPortrait({ name, role, rest, photo, blur }) {
  const [tapped, setTapped] = useState(false);
  const [restIn, setRestIn] = useState(false);
  const touchRef = useRef(false);

  return (
    <figure
      tabIndex={0}
      data-reveal-item
      data-tapped={tapped || undefined}
      onPointerDown={(event) => {
        touchRef.current = event.pointerType === "touch";
      }}
      onClick={() => {
        if (touchRef.current) setTapped((on) => !on);
      }}
      className="group relative aspect-4/5 overflow-hidden focus-visible:outline-hidden"
    >
      <Image
        src={rest}
        alt={`${name}, ${role}`}
        fill
        sizes={SIZES}
        preload
        placeholder="blur"
        blurDataURL={blur}
        onLoad={() => setRestIn(true)}
        className="object-cover"
      />
      <Image
        src={photo}
        alt=""
        fill
        sizes={SIZES}
        loading={restIn ? "eager" : "lazy"}
        className="object-cover opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100 group-focus-visible:opacity-100 group-data-tapped:opacity-100 motion-reduce:duration-300!"
      />
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-2/5 bg-linear-to-t from-void/90 to-transparent transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:hover)]:opacity-0"
      />
      <TeamCaption name={name} role={role} className="absolute inset-x-3 bottom-3 md:inset-x-6 md:bottom-6" />
      {/* The keyboard's focus: a ring just inside the card, over its pictures (an outline would be under them) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden ring-2 ring-paper ring-inset group-focus-visible:block"
      />
    </figure>
  );
}
