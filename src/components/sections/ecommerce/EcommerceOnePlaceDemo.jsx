"use client";

import Image from "next/image";
import { useState } from "react";
import Button from "@/components/ui/Button";

/** The dashboard's walkthrough (public/videos/ecommerce/) */
const VIDEO = "/videos/ecommerce/dashboard.mp4";

/**
 * Zcom's dashboard in its window, as its video's poster: the picture just out of focus and dimmed
 * under the site's button in the middle. Pressed, the video loads and plays in the picture's
 * place, with the browser's controls; when it ends — or can't be played — the poster and its
 * button come back. Nothing of the video is fetched before that.
 */
export default function EcommerceOnePlaceDemo() {
  const [playing, setPlaying] = useState(false);
  const stop = () => setPlaying(false);

  return (
    <div className="relative overflow-hidden rounded-lg">
      <Image
        src="/images/ecommerce/dashboard.jpg"
        alt="Zcom's dashboard: a store's sales, orders and visitors for the last 30 days, with the day's to-do list"
        width={2080}
        height={1181}
        sizes="(min-width: 48rem) 72rem, 100vw"
        className="h-auto w-full"
      />
      {playing ? (
        <video
          // The keyboard goes with it: from the button, now gone, to the video's controls
          ref={(video) => video?.focus({ preventScroll: true })}
          src={VIDEO}
          controls
          autoPlay
          playsInline
          onEnded={stop}
          onError={stop}
          className="absolute inset-0 cover bg-void"
        />
      ) : (
        <div className="absolute inset-0 center bg-void/25 backdrop-blur-poster">
          <Button icon="play" size="sm" tone="dark" onClick={() => setPlaying(true)}>
            Play video
          </Button>
        </div>
      )}
    </div>
  );
}
