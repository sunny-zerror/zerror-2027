"use client";

import { RiPlayFill } from "@remixicon/react";
import Image from "next/image";
import { useState } from "react";

/** The dashboard's walkthrough (public/videos/ecommerce/) */
const VIDEO = "/videos/ecommerce/dashboard.mp4";

/**
 * Zcom's dashboard in its window, as its video's poster: the picture a little blurred and dimmed
 * under a play button in the middle. Pressed (anywhere on the picture), the video loads and plays
 * in its place, with the browser's controls; when it ends — or can't be played — the poster and
 * its button come back. Nothing of the video is fetched before that.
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
        sizes="(min-width: 48rem) 64rem, 100vw"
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
        <button
          type="button"
          onClick={() => setPlaying(true)}
          aria-label="Play the dashboard's video"
          className="group absolute inset-0 center bg-void/25 backdrop-blur-xs"
        >
          <span className="relative center size-16 md:size-20">
            <span aria-hidden="true" className="absolute inset-0 rounded-full bg-brand/50 motion-safe:animate-ping" />
            <span className="relative center size-full rounded-full bg-brand text-paper shadow-xl shadow-void/40 transition-transform duration-300 ease-out-expo group-hover:scale-110">
              <RiPlayFill aria-hidden="true" className="size-7 md:size-9" />
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
