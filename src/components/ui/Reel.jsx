"use client";

import { RiVolumeMuteLine, RiVolumeUpLine } from "@remixicon/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/utils/cn";

/** How much of the reel must be on screen for it to play */
const IN_VIEW = 0.25;

/**
 * A reel (`src`: a video in public/videos/<page>/), the width of the container. It plays on a
 * loop, muted; scrolled (mostly) away it pauses. The button bottom right turns the sound on (or
 * back off) — it stays muted until the visitor asks for it.
 */
export default function Reel({ src, className }) {
  const videoRef = useRef(null);
  // What the visitor wants (the button), and whether it's audible right now (the icon)
  const soundRef = useRef(false);
  const [audible, setAudible] = useState(false);
  const applyRef = useRef(() => {});

  useEffect(() => {
    const video = videoRef.current;
    let inView = false;

    // Plays only in view; sound only when wanted — if the browser still refuses, play on muted
    const apply = () => {
      if (!inView) {
        video.muted = true;
        video.pause();
        return;
      }
      video.muted = !soundRef.current;
      video.play().catch(() => {
        video.muted = true;
        video.play().catch(() => {});
      });
    };

    const observer = new IntersectionObserver(
      // Several changes can come at once, oldest first: the last is where it is now
      (entries) => {
        inView = entries.at(-1).isIntersecting;
        apply();
      },
      { threshold: IN_VIEW },
    );
    observer.observe(video);

    const sync = () => setAudible(!video.muted);
    video.addEventListener("volumechange", sync);
    applyRef.current = apply;

    return () => {
      observer.disconnect();
      video.removeEventListener("volumechange", sync);
    };
  }, []);

  function toggleSound() {
    soundRef.current = videoRef.current.muted;
    applyRef.current();
  }

  return (
    // See-through: the page's backdrop and its shape stay on behind the reel (ParticleStage)
    <section data-shape="center" className={cn("section", className)}>
      <div className="container">
        <h2 className="sr-only">Our reel</h2>
        <div className="relative aspect-video overflow-hidden rounded-sm">
          <video ref={videoRef} src={src} autoPlay muted loop playsInline preload="auto" className="cover" />

          <button
            type="button"
            onClick={toggleSound}
            aria-label={audible ? "Turn the sound off" : "Turn the sound on"}
            aria-pressed={audible}
            className="absolute right-3 bottom-3 center size-10 rounded-full bg-night/60 text-paper backdrop-blur-sm transition-colors duration-300 hover:bg-brand md:right-5 md:bottom-5 md:size-12"
          >
            {audible ? (
              <RiVolumeUpLine aria-hidden="true" className="size-5" />
            ) : (
              <RiVolumeMuteLine aria-hidden="true" className="size-5" />
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
