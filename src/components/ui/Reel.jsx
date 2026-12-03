"use client";

import { RiVolumeMuteLine, RiVolumeUpLine } from "@remixicon/react";
import { useEffect, useRef, useState } from "react";

/** How much of the reel must be on screen for it to play with sound */
const IN_VIEW = 0.25;

/**
 * A reel (`src`: a video in public/videos/<page>/), the width of the container. It plays on a
 * loop from the start, muted; on screen it turns its sound on, scrolled (mostly) away it mutes
 * and pauses. The button bottom right turns the sound off (or back on) for good.
 *
 * Browsers only allow sound after the visitor has clicked, tapped or typed somewhere on the page:
 * until then it stays muted, and the sound comes on with their first click.
 */
export default function Reel({ src }) {
  const videoRef = useRef(null);
  // What the visitor wants (the button), and whether it's audible right now (the icon)
  const soundRef = useRef(true);
  const [audible, setAudible] = useState(false);
  const applyRef = useRef(() => {});
  const buttonRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    let inView = false;

    // Sound on only in view, wanted, and allowed; if the browser still refuses, play on muted
    const apply = () => {
      if (!inView) {
        video.muted = true;
        video.pause();
        return;
      }
      const allowed = navigator.userActivation?.hasBeenActive ?? true;
      video.muted = !(soundRef.current && allowed);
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

    // The first click, tap or key anywhere lets the sound on — but one on the sound button is that button's own
    const unlock = (event) => {
      if (buttonRef.current?.contains(event.target)) return;
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      apply();
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);

    const sync = () => setAudible(!video.muted);
    video.addEventListener("volumechange", sync);
    applyRef.current = apply;

    return () => {
      observer.disconnect();
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      video.removeEventListener("volumechange", sync);
    };
  }, []);

  function toggleSound() {
    const video = videoRef.current;
    soundRef.current = video.muted;
    applyRef.current();
  }

  return (
    // See-through: the page's backdrop and its shape stay on behind the reel (ParticleStage)
    <section data-shape="center" className="section">
      <div className="container">
        <h2 className="sr-only">Our reel</h2>
        <div className="relative aspect-video overflow-hidden rounded-sm">
          <video ref={videoRef} src={src} autoPlay muted loop playsInline preload="auto" className="cover" />

          <button
            ref={buttonRef}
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
