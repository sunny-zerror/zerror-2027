"use client";

import { RiPauseFill, RiPlayFill } from "@remixicon/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/utils/cn";
import { prefersReducedMotion } from "@/utils/motion";

/**
 * A project's reel behind its opening (ProjectHero): muted and looping, fading in over the still as
 * it starts — on its own unless the visitor prefers reduced motion — with Pause / Play low on the
 * right (on phones, up under the header, clear of the name and its line).
 */
export default function ProjectReel({ src }) {
  const videoRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    // Refused (a data saver, say): the still stays, and Play is there
    videoRef.current.play().catch(() => {});
  }, []);

  const toggle = () => {
    const video = videoRef.current;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  };

  return (
    <>
      <video
        ref={videoRef}
        src={src}
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
        tabIndex={-1}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onPlaying={() => setShown(true)}
        className={cn(
          "absolute inset-0 -z-20 size-full object-cover transition-opacity duration-1000",
          shown ? "opacity-100" : "opacity-0",
        )}
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 container flex justify-end pb-section max-md:top-header max-md:bottom-auto max-md:pt-grid max-md:pb-0">
        <button type="button" onClick={toggle} className="group pointer-events-auto flex items-center gap-3 text-label">
          <span className="center size-9 rounded-md bg-brand transition-transform duration-200 group-active:scale-95 md:size-10">
            {playing ? (
              <RiPauseFill aria-hidden="true" className="size-4" />
            ) : (
              <RiPlayFill aria-hidden="true" className="size-4" />
            )}
          </span>
          {playing ? "Pause" : "Play"}
          <span className="sr-only"> the reel</span>
        </button>
      </div>
    </>
  );
}
