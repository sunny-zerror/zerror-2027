"use client";

import { useSyncExternalStore } from "react";
import WorkGrid from "@/components/sections/work/WorkGrid";
import WorkList from "@/components/sections/work/WorkList";
import Eyebrow from "@/components/ui/Eyebrow";
import { cn } from "@/utils/cn";

const VIEWS = [
  { key: "grid", label: "Grid" },
  { key: "list", label: "List" },
];

/** Fired when the view changes from here — replaceState fires no event of its own */
const CHANGE = "work-view-change";

function subscribe(onChange) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(CHANGE, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(CHANGE, onChange);
  };
}

/** The view in the address (?view=list), so Back from a project comes back to it — the grid otherwise */
const readView = () => (new URLSearchParams(window.location.search).get("view") === "list" ? "list" : "grid");

function showView(view) {
  const url = new URL(window.location.href);
  if (view === "list") url.searchParams.set("view", "list");
  else url.searchParams.delete("view");
  window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event(CHANGE));
  // Each view opens at the top
  window.lenis?.scrollTo(0, { immediate: true, force: true });
}

/**
 * The Work page: every project (src/data/projects.js) as the curved, endless grid (WorkGrid, WebGL)
 * or as the list (WorkList), switched with Grid / List up on the right — both on the site's night
 * haze (bg-night-haze), held still against the screen from md up as the footer's is, so the list
 * runs on into it. The grid is the screen and nothing more — it moves under the hand instead of
 * scrolling, so the footer steps aside (data-one-screen); the list is a page, the footer after it.
 * Without WebGL 2 the list shows.
 */
export default function WorkViews() {
  const view = useSyncExternalStore(subscribe, readView, () => "grid");
  const grid = view === "grid";

  return (
    <section
      aria-labelledby="work-title"
      data-one-screen={grid || undefined}
      className={cn(
        "relative bg-night-haze text-paper md:bg-fixed",
        grid ? "h-svh overflow-hidden" : "pt-page pb-section",
      )}
    >
      {/* On phones the eyebrow and the switch sit over the grid's top row: a shade keeps them readable */}
      {grid && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-page bg-linear-to-b from-night from-70% to-transparent md:hidden"
        />
      )}

      {/* The eyebrow and the switch: level with the header bar from md up, under it on phones */}
      <div className="pointer-events-none absolute inset-x-0 top-header z-10 flex h-header-bar items-center justify-between gap-grid px-gutter md:top-header-gap">
        <Eyebrow as="h1" id="work-title" className="secondary-font" data-reveal="fade">
          Selected work
        </Eyebrow>
        <div
          role="group"
          aria-label="View"
          className="pointer-events-auto flex items-center gap-1 rounded-md border border-white/10 p-1"
          data-reveal="fade"
        >
          {VIEWS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={view === key}
              onClick={() => showView(key)}
              className={cn(
                "rounded-md px-3.5 py-2 text-label transition-colors duration-300",
                view === key ? "bg-brand text-paper" : "text-paper/70 hover:text-paper",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {grid ? <WorkGrid onFail={() => showView("list")} /> : <WorkList />}
    </section>
  );
}
