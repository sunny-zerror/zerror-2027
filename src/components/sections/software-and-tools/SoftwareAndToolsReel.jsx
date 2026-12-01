"use client";

import { useEffect, useRef, useState } from "react";
import PixelButton from "@/components/ui/PixelButton";

/** How much of the reel must stay on screen for it to keep playing */
const IN_VIEW = 0.25;

/**
 * The studio reel, the width of the container. It waits behind a play button; playing it turns
 * the sound on. Scrolled (mostly) out of view, it pauses and mutes until played again.
 */
export default function SoftwareAndToolsReel() {
  const videoRef = useRef(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) return;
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
            src="/videos/software-and-tools/reel.mp4#t=0.1"
            preload="metadata"
            playsInline
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onClick={() => videoRef.current.pause()}
            className="cover"
          />

          {!playing && (
            <div className="absolute inset-0 center bg-night/40">
              <PixelButton onClick={play} className="px-6">
                Play reel
              </PixelButton>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
