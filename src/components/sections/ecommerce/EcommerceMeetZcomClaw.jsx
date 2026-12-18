"use client";

import Image from "next/image";
import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { cn } from "@/utils/cn";

/** How far the claw swings from its rod (degrees) and drifts along it (px) with the pointer at the card's edge */
const SWING = { turn: 9, drift: 14 };

/**
 * Meet Zcom's Works with your AI card: the claw holding Claude's tag and a blank silver one, cut out
 * of its background (public/images/ecommerce/meet-zcom/chat-claw-claude.png — the second tag's mark
 * taken off, 2026-12-18: only Claude's connector is confirmed). Under the pointer it
 * swings from its rod, the tags following the pointer left and right across the card, and settles
 * back when the pointer leaves (the user, 2026-12-16). Still for touch and reduced motion.
 */
export default function EcommerceMeetZcomClaw({ alt, className }) {
  const clawRef = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)", () => {
        const claw = clawRef.current;
        const card = claw.closest("li");
        const turn = gsap.quickTo(claw, "rotation", { duration: 1.1, ease: "power3.out" });
        const drift = gsap.quickTo(claw, "x", { duration: 1.1, ease: "power3.out" });

        // The pointer's place across the card, −1 (left edge) to 1 (right): the tags swing towards it
        const onMove = (event) => {
          const box = card.getBoundingClientRect();
          const across = gsap.utils.clamp(-1, 1, ((event.clientX - box.left) / box.width) * 2 - 1);
          turn(-across * SWING.turn);
          drift(across * SWING.drift);
        };
        const onLeave = () => {
          turn(0);
          drift(0);
        };
        card.addEventListener("pointermove", onMove, { passive: true });
        card.addEventListener("pointerleave", onLeave);
        return () => {
          card.removeEventListener("pointermove", onMove);
          card.removeEventListener("pointerleave", onLeave);
        };
      });
    },
    { scope: clawRef },
  );

  return (
    <Image
      ref={clawRef}
      src="/images/ecommerce/meet-zcom/chat-claw-claude.png"
      alt={alt}
      width={539}
      height={769}
      sizes="(min-width: 48rem) 22rem, 55vw"
      className={cn("pointer-events-none absolute h-auto origin-top", className)}
    />
  );
}
