"use client";

import { RiArrowRightLine } from "@remixicon/react";
import { Link } from "next-view-transitions";
import Image from "next/image";
import { useState } from "react";
import DecodeSwap from "@/components/ui/DecodeSwap";
import { siteSound } from "@/lib/audio/site-sound";

/**
 * One More work card: the still, the name, what the client does — a link to its page. Hovered or
 * focused, its name and line decode in again (DecodeSwap's replay; user, 2026-12-15).
 */
export default function ProjectMoreWorkCard({ project }) {
  const [replay, setReplay] = useState(0);
  const decode = () => {
    setReplay((count) => count + 1);
    siteSound.play("manifesto");
  };

  return (
    <Link
      href={`/work/${project.slug}`}
      onMouseEnter={decode}
      onFocus={decode}
      className="group flex h-full flex-col rounded-xl border border-paper/10 p-3 transition-colors duration-300 hover:border-brand hover:bg-brand focus-visible:border-brand focus-visible:bg-brand"
    >
      <div className="relative aspect-video overflow-hidden rounded-lg bg-paper/5">
        <Image
          src={project.image}
          alt={project.imageAlt}
          fill
          sizes="(min-width: 48rem) 30vw, 100vw"
          className="object-cover transition-transform duration-700 ease-out-expo group-hover:scale-105"
        />
      </div>
      <div className="flex items-start justify-between gap-4 px-2 pt-5 pb-2">
        <div>
          <h3 className="text-subtitle">
            <DecodeSwap text={project.title} replay={replay} speed={30} />
          </h3>
          <p className="mt-1.5 text-body text-mist transition-colors duration-300 group-hover:text-paper group-focus-visible:text-paper">
            <DecodeSwap text={project.industry} replay={replay} speed={30} />
          </p>
        </div>
        <RiArrowRightLine
          aria-hidden="true"
          className="mt-0.5 size-5 shrink-0 transition-transform duration-300 group-hover:translate-x-1"
        />
      </div>
    </Link>
  );
}
