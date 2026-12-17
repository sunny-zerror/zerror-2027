"use client";

import { RiAddLine, RiCloseLine } from "@remixicon/react";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { runWindows } from "@/data/runWindows";
import { cn } from "@/utils/cn";
import { blink } from "@/utils/motion";

/** The apps, each loaded only when its window first opens */
const APPS = {
  meet: dynamic(() => import("./MeetApp")),
  directions: dynamic(() => import("./DirectionsApp")),
  wireframes: dynamic(() => import("./WireframesApp")),
  motion: dynamic(() => import("./MotionApp")),
  code: dynamic(() => import("./CodeApp")),
  lighthouse: dynamic(() => import("./LighthouseApp")),
  deploy: dynamic(() => import("./DeployApp")),
  care: dynamic(() => import("./CareApp")),
};

/** How long the window takes to fade out (ms) — its app is taken down after it */
const FADE = 500;

/**
 * A step's plus in How it usually runs: it opens the step as a window over everything on the page —
 * the header and the sound toggle included (a modal dialog sits in the browser's top layer) — a Mac
 * window inset by the page gutter all round, fading in. Its red button, Escape or a click outside it
 * close it. The app inside is mounted while the window is open, so its timers and the camera stop
 * when it closes; the page behind holds still meanwhile (Lenis). `whole`: the button covers the
 * whole step, the plus still drawn bottom right (the phone agenda — tap anywhere on the step).
 */
export default function RunWindow({ app, label, whole = false }) {
  const dialogRef = useRef(null);
  const timer = useRef(null);
  const [shown, setShown] = useState(false);
  const { name, title } = runWindows[app].window;
  const App = APPS[app];

  const open = () => {
    clearTimeout(timer.current);
    setShown(true);
    dialogRef.current.showModal();
    window.lenis?.stop();
  };

  const close = () => dialogRef.current.close();

  const onClose = () => {
    window.lenis?.start();
    timer.current = setTimeout(() => setShown(false), FADE);
  };

  return (
    <>
      {whole ? (
        <button
          type="button"
          onClick={open}
          aria-haspopup="dialog"
          aria-label={`See it: ${label}`}
          className="group absolute inset-0 rounded-sm"
        >
          <span
            style={blink(Object.keys(APPS).indexOf(app))}
            className="absolute right-2.5 bottom-2.5 center size-6 animate-flicker rounded-xs bg-brand text-paper transition-colors duration-300 group-hover:bg-paper group-hover:text-brand"
          >
            <RiAddLine className="size-4" />
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={open}
          aria-haspopup="dialog"
          aria-label={`See it: ${label}`}
          style={blink(Object.keys(APPS).indexOf(app))}
          className="absolute right-2.5 bottom-2.5 center size-6 animate-flicker rounded-xs bg-brand text-paper transition-colors duration-300 hover:bg-paper hover:text-brand md:right-3 md:bottom-3 md:size-6.5"
        >
          <RiAddLine className="size-4" />
        </button>
      )}

      <dialog
        ref={dialogRef}
        onClose={onClose}
        onClick={(event) => event.target === event.currentTarget && close()}
        aria-label={`${name}: ${title}`}
        data-lenis-prevent
        className={cn(
          "m-auto h-run-window-height max-h-none w-run-window max-w-site overflow-hidden rounded-xl border border-app-line bg-app p-0 text-left text-paper shadow-2xl backdrop:bg-void/75 backdrop:backdrop-blur-sm",
          // Fades and grows in as it opens, out as it closes, its backdrop with it (display and
          // overlay held till the fade-out ends); with reduced motion it simply appears and goes
          "scale-98 opacity-0 transition-[opacity,scale,display,overlay] transition-discrete duration-500 ease-out-expo open:scale-100 open:opacity-100 starting:open:scale-98 starting:open:opacity-0",
          "backdrop:opacity-0 backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-500 backdrop:ease-in-out open:backdrop:opacity-100 starting:open:backdrop:opacity-0",
          "motion-reduce:transition-none motion-reduce:backdrop:transition-none",
        )}
      >
        <div className="flex h-full flex-col">
          <div className="relative flex h-10 shrink-0 items-center border-b border-app-line bg-app-panel px-4">
            <div className="group flex items-center gap-2">
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="relative center size-3.5 rounded-full bg-window-close text-ink/70 before:absolute before:-inset-2 before:content-[''] md:size-3"
              >
                <RiCloseLine className="size-3 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 md:size-2.5" />
              </button>
              <span aria-hidden="true" className="size-3.5 rounded-full bg-window-minimise md:size-3" />
              <span aria-hidden="true" className="size-3.5 rounded-full bg-window-zoom md:size-3" />
            </div>
            <p className="pointer-events-none absolute inset-x-24 truncate text-center text-ui-sm text-paper/60">
              <span className="text-paper">{name}</span>
              <span className="max-md:hidden"> — {title}</span>
            </p>
          </div>
          <div className="relative min-h-0 flex-1">{shown && <App />}</div>
        </div>
      </dialog>
    </>
  );
}
