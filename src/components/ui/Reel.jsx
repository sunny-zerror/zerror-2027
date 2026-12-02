"use client";

import { RiPlayFill } from "@remixicon/react";
import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";

/** How much of the reel must stay on screen for it to keep playing */
const IN_VIEW = 0.25;

/**
 * A reel (`src`: a video in public/videos/<page>/), the width of the container. It waits behind a
 * play button; playing it turns the sound on. Scrolled (mostly) out of view, it pauses and mutes
 * until played again.
 */
export default function Reel({ src }) {
  const videoRef = useRef(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    const observer = new IntersectionObserver(
      // Several changes can come at once, oldest first: the last is where it is now
      (entries) => {
        if (entries.at(-1).isIntersecting) return;
        video.pause();
        video.muted = true;
      },
      { threshold: IN_VIEW },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  function play() {
    const video = videoRef.current;
    video.muted = false;
    video.play();
  }

  return (
    <section className="section bg-night">
      <div className="container">
        <h2 className="sr-only">Our reel</h2>
        <div className="relative aspect-video overflow-hidden rounded-sm">
          <video
            ref={videoRef}
            src={`${src}#t=0.1`}
            preload="metadata"
            playsInline
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onClick={() => videoRef.current.pause()}
            className="cover"
          />

          {!playing && (
            <div className="absolute inset-0 center bg-night/40">
              <Button onClick={play} icon={RiPlayFill}>
                Play reel
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
