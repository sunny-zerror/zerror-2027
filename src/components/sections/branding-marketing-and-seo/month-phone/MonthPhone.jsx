"use client";

import { RiBarChart2Line, RiCalendarLine, RiFileTextLine, RiLayoutGridLine, RiWifiFill } from "@remixicon/react";
import { useEffect, useRef } from "react";
import { cn } from "@/utils/cn";
import { CalendarScreen, InsightsScreen, PostsScreen, ReportScreen } from "./screens";

/** The tab bar's tabs — one per step of the month (src/data/howAMonthRuns.js) — and the screen each opens */
const TABS = [
  { id: "calendar", label: "Calendar", icon: RiCalendarLine, Screen: CalendarScreen },
  { id: "posts", label: "Posts", icon: RiLayoutGridLine, Screen: PostsScreen },
  { id: "insights", label: "Insights", icon: RiBarChart2Line, Screen: InsightsScreen },
  { id: "report", label: "Report", icon: RiFileTextLine, Screen: ReportScreen },
];

/** The most of its card the phone fills, across and down */
const FIT = { width: 0.9, height: 0.88 };

/** Its scale until it's measured — about right on a laptop */
const FIRST_SCALE = 0.7;

/** The signal bars, lowest first */
const BARS = ["h-1", "h-1.5", "h-2", "h-2.5"];

/** The time, then signal, Wi-Fi and battery — either side of the Dynamic Island */
function StatusBar() {
  return (
    <div className="absolute inset-x-0 top-0 z-20 flex h-12 items-center justify-between px-8 pt-1 text-phone-sm font-semibold">
      <span>9:41</span>
      <span className="flex items-center gap-1.5">
        <span className="flex items-end gap-0.5">
          {BARS.map((height) => (
            <span key={height} className={cn("w-0.75 rounded-full bg-current", height)} />
          ))}
        </span>
        <RiWifiFill className="size-4" />
        <span className="flex items-center gap-px">
          <span className="h-3 w-6 rounded-sm p-0.5 ring-1 ring-current/35">
            <span className="block h-full w-4/5 rounded-xs bg-current" />
          </span>
          <span className="h-1 w-0.5 rounded-r-full bg-current/35" />
        </span>
      </span>
    </div>
  );
}

/**
 * The tab bar, in Liquid Glass: a frosted capsule floating over the screen, what runs under it
 * blurred through, light catching its rim. A lens of glass sits over the open tab and slides to
 * the next — overshooting a touch and stretching as it goes, like a drop of liquid.
 */
function TabBar({ active }) {
  const index = TABS.findIndex((tab) => tab.id === active);

  return (
    <div className="absolute inset-x-4 bottom-6 z-20 rounded-full bg-paper/60 p-1 shadow-xl ring-1 inset-ring-1 shadow-ink/10 ring-ink/5 inset-ring-paper/60 backdrop-blur-lg backdrop-saturate-150">
      <span className="pointer-events-none absolute inset-0 rounded-full bg-linear-to-b from-paper/70 via-transparent to-paper/20" />
      <div className="relative">
        <span
          style={{ translate: `${index * 100}% 0` }}
          className="absolute inset-y-0 left-0 w-1/4 transition-[translate] duration-700 ease-liquid"
        >
          {/* A new key each move restarts the stretch */}
          <span
            key={index}
            className="block size-full animate-lens rounded-full bg-ink/6 shadow-sm inset-ring-1 shadow-ink/10 inset-ring-paper/80"
          />
        </span>
        <ul className="relative grid grid-cols-4">
          {TABS.map(({ id, label, icon: Icon }) => (
            <li
              key={id}
              className={cn(
                "flex flex-col items-center gap-0.5 py-1.5 text-phone-2xs font-medium transition-colors duration-500",
                id === active ? "text-ink" : "text-ink/45",
              )}
            >
              <Icon className="size-5" />
              {label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/**
 * How a month runs' phone: an iPhone on a card of night haze, open on the step's `tab` — its screen
 * crossfades to the tab's own and the tab bar's lens slides over. Built at one size and scaled as
 * a whole to fit the card, so it keeps an iPhone's proportions at any size. Hidden from screen
 * readers: the steps beside it say what it shows.
 */
export default function MonthPhone({ tab, className }) {
  const boxRef = useRef(null);
  const phoneRef = useRef(null);

  useEffect(() => {
    const box = boxRef.current;
    const phone = phoneRef.current;
    const fit = () => {
      const scale = Math.min(
        (box.clientWidth * FIT.width) / phone.offsetWidth,
        (box.clientHeight * FIT.height) / phone.offsetHeight,
      );
      box.style.setProperty("--phone-scale", scale.toFixed(4));
    };
    // The card changes size with the screen, the phone with the root font size
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    observer.observe(phone);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={boxRef}
      aria-hidden="true"
      style={{ "--phone-scale": FIRST_SCALE }}
      className={cn("relative overflow-hidden rounded-3xl bg-night-haze", className)}
    >
      <div
        ref={phoneRef}
        className="absolute top-1/2 left-1/2 w-96 -translate-1/2 scale-(--phone-scale) rounded-phone bg-ink p-2.5 shadow-2xl ring-4 shadow-ink/60 ring-line"
      >
        <div className="relative aspect-phone overflow-hidden rounded-phone-screen bg-paper secondary-font text-ink">
          {TABS.map(({ id, Screen }) => (
            <div
              key={id}
              className={cn(
                "absolute inset-0 transition-[opacity,translate] duration-500 ease-out-expo",
                id === tab ? "opacity-100" : "translate-y-3 opacity-0",
              )}
            >
              <Screen />
            </div>
          ))}
          <StatusBar />
          {/* The Dynamic Island */}
          <span className="absolute top-2.5 left-1/2 z-30 h-8 w-28 -translate-x-1/2 rounded-full bg-ink" />
          <TabBar active={tab} />
          {/* The home indicator */}
          <span className="absolute bottom-2 left-1/2 z-30 h-1 w-32 -translate-x-1/2 rounded-full bg-ink" />
        </div>
      </div>
    </div>
  );
}
