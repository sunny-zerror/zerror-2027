"use client";

import { RiCursorFill, RiFileLine, RiLayoutGridLine, RiMenuLine } from "@remixicon/react";
import { useRef, useState } from "react";
import { runWindows } from "@/data/runWindows";
import { cn } from "@/utils/cn";
import { FigmaLayout, PanelTitle, Toolbar } from "./parts";

const { pages, frames, comments } = runWindows.wireframes;
const { site } = runWindows.directions;

/* A wireframe's pieces: a line of text, a placeholder (crossed), a button, a heading in grey */
const Line = ({ className }) => <span className={cn("block h-1.5 rounded-full bg-ink/15", className)} />;

function Box({ className, label }) {
  return (
    <span className={cn("relative block overflow-hidden rounded-xs border border-ink/15 bg-ink/4", className)}>
      <svg aria-hidden="true" className="absolute inset-0 size-full text-ink/12" preserveAspectRatio="none">
        <line x1="0" y1="0" x2="100%" y2="100%" stroke="currentColor" />
        <line x1="100%" y1="0" x2="0" y2="100%" stroke="currentColor" />
      </svg>
      {label && <span className="absolute inset-x-0 bottom-1.5 text-center text-ui-sm text-ink/45">{label}</span>}
    </span>
  );
}

const Btn = ({ dark, className }) => (
  <span className={cn("block h-6 w-20 rounded-xs", dark ? "bg-ink/70" : "border border-ink/30", className)} />
);

const Title = ({ className, children }) => (
  <span className={cn("block text-ui font-medium text-ink/70", className)}>{children}</span>
);

function Nav({ phone }) {
  return (
    <span className="flex items-center justify-between border-b border-ink/10 px-4 py-3">
      <span className="text-ui font-medium text-ink/70">{site.brand}</span>
      {phone ? (
        <RiMenuLine aria-hidden="true" className="size-4 text-ink/40" />
      ) : (
        <span className="flex gap-3">
          {site.links.map((link) => (
            <Line key={link} className="w-10" />
          ))}
          <Line className="w-8 bg-ink/30" />
        </span>
      )}
    </span>
  );
}

/** Each page, as boxes and lines — the copy that matters already in */
const PAGES = {
  home: () => (
    <>
      <span className="grid grid-cols-2 gap-4 p-4">
        <span className="flex flex-col gap-2.5">
          <Title className="text-body leading-snug">{site.headline}</Title>
          <Line />
          <Line className="w-3/4" />
          <span className="mt-1 flex gap-2">
            <Btn dark />
            <Btn />
          </span>
        </span>
        <Box className="aspect-4/3" label="Hero bag" />
      </span>
      <span className="block px-4 pb-4">
        <Title>{site.shelf}</Title>
        <span className="mt-2 grid grid-cols-3 gap-3">
          {site.products.map((product) => (
            <span key={product.name} className="flex flex-col gap-1.5">
              <Box className="aspect-square" />
              <Line className="w-3/4" />
              <Line className="w-1/3" />
            </span>
          ))}
        </span>
      </span>
      <span className="mx-4 mb-4 flex items-center justify-between rounded-xs border border-ink/15 p-3">
        <span className="flex flex-1 flex-col gap-1.5">
          <Title>{site.subscribe.title}</Title>
          <Line className="w-1/2" />
        </span>
        <Btn dark />
      </span>
    </>
  ),
  "home-phone": () => (
    <span className="flex flex-col gap-2.5 p-4">
      <Title className="text-body leading-snug">{site.headline}</Title>
      <Line />
      <Line className="w-2/3" />
      <Btn dark className="w-full" />
      <Box className="mt-1 aspect-square" label="Hero bag" />
      <Title className="mt-2">{site.shelf}</Title>
      <span className="grid grid-cols-2 gap-2">
        <Box className="aspect-square" />
        <Box className="aspect-square" />
      </span>
      <span className="mt-1 flex flex-col gap-2 rounded-xs border border-ink/15 p-3">
        <Title>{site.subscribe.title}</Title>
        <Btn dark className="w-full" />
      </span>
    </span>
  ),
  shop: () => (
    <span className="block p-4">
      <Title className="text-body">Shop</Title>
      <span className="mt-3 flex gap-2">
        {["All", "Blends", "Single origin", "Decaf"].map((chip, index) => (
          <span
            key={chip}
            className={cn(
              "rounded-full border px-2.5 py-0.5 text-ui-sm",
              index === 0 ? "border-ink/60 text-ink/70" : "border-ink/20 text-ink/45",
            )}
          >
            {chip}
          </span>
        ))}
      </span>
      <span className="mt-4 grid grid-cols-3 gap-3">
        {Array.from({ length: 6 }, (_, index) => (
          <span key={index} className="flex flex-col gap-1.5">
            <Box className="aspect-square" />
            <Line className="w-3/4" />
            <Line className="w-1/3" />
          </span>
        ))}
      </span>
    </span>
  ),
  product: () => (
    <span className="grid grid-cols-2 gap-4 p-4">
      <Box className="aspect-3/4" label="Bag, three angles" />
      <span className="flex flex-col gap-2.5">
        <Title className="text-body">{site.products[0].name}</Title>
        <Line className="w-2/3" />
        <span className="w-fit rounded-xs bg-ink/8 px-2 py-1 text-ui font-medium text-ink/70">Roasted Tue 14 Oct</span>
        <span className="mt-1 text-ui-sm text-ink/45">Grind</span>
        <span className="flex flex-wrap gap-1.5">
          {["Whole", "Filter", "Espresso"].map((grind) => (
            <span key={grind} className="rounded-full border border-ink/20 px-2 py-0.5 text-ui-sm text-ink/50">
              {grind}
            </span>
          ))}
        </span>
        <Line className="mt-1" />
        <Line className="w-4/5" />
        <Btn dark className="mt-1 w-full" />
      </span>
    </span>
  ),
  subscribe: () => (
    <span className="block p-4">
      <Title className="text-body">Subscribe</Title>
      <Line className="mt-2 w-1/2" />
      <span className="mt-4 grid grid-cols-3 gap-3">
        {["Every week", "Every 2 weeks", "Every month"].map((plan, index) => (
          <span
            key={plan}
            className={cn("flex flex-col gap-2 rounded-xs border p-3", index === 1 ? "border-ink/50" : "border-ink/15")}
          >
            <span className="text-ui-sm text-ink/60">{plan}</span>
            <span className="block h-4 w-12 rounded-xs bg-ink/20" />
            <Line />
            <Line className="w-2/3" />
            <Btn dark={index === 1} className="mt-1 w-full" />
          </span>
        ))}
      </span>
      <span className="mt-3 block text-center text-ui-sm text-ink/45">Skip or pause any time</span>
    </span>
  ),
  cafe: () => (
    <span className="grid grid-cols-2 gap-4 p-4">
      <Box className="aspect-square" label="Map" />
      <span className="flex flex-col gap-2.5">
        <Title className="text-body">Café</Title>
        <span className="text-ui-sm text-ink/55">Indiranagar, Bengaluru</span>
        <span className="mt-1 text-ui-sm text-ink/45">Hours</span>
        <Line className="w-3/4" />
        <Line className="w-2/3" />
        <span className="mt-1 text-ui-sm text-ink/45">On the counter today</span>
        <Line />
        <Line className="w-4/5" />
        <Btn className="mt-1" />
      </span>
    </span>
  ),
};

const initials = (name) =>
  name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("");

/**
 * Mon, weeks 2–3 — every page as a wireframe, side by side on Figma's canvas: scroll across it (or
 * pick a frame in the layers, or the tabs on phones) and the panel says what that page has to do.
 * The team's comments are pinned on the frames — open one — and a teammate's cursor drifts about.
 */
export default function WireframesApp() {
  const canvasRef = useRef(null);
  const frameRefs = useRef({});
  const [active, setActive] = useState(frames[0].id);
  // The first comment opens with the window from md up — on a phone it would cover the frame
  const [open, setOpen] = useState(() => (window.matchMedia("(width >= 48rem)").matches ? comments[0].frame : null));
  const frame = frames.find((item) => item.id === active);

  // Centre a frame on the canvas — the canvas alone scrolls, never the page under the window
  const goTo = (id) => {
    const canvas = canvasRef.current;
    const element = frameRefs.current[id];
    canvas.scrollTo({
      left: element.offsetLeft - (canvas.clientWidth - element.offsetWidth) / 2,
      behavior: "smooth",
    });
    setActive(id);
  };

  // The frame nearest the canvas's middle is the one selected
  const onScroll = () => {
    const canvas = canvasRef.current;
    const middle = canvas.scrollLeft + canvas.clientWidth / 2;
    let nearest = frames[0].id;
    let distance = Infinity;
    for (const item of frames) {
      const element = frameRefs.current[item.id];
      const away = Math.abs(element.offsetLeft + element.offsetWidth / 2 - middle);
      if (away < distance) {
        distance = away;
        nearest = item.id;
      }
    }
    setActive(nearest);
  };

  return (
    <FigmaLayout
      left={
        <>
          <PanelTitle>Pages</PanelTitle>
          <ul className="flex flex-col px-2">
            {pages.map((page, index) => (
              <li
                key={page}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-2 py-1.5 text-ui",
                  index === 0 ? "bg-surface font-medium" : "text-ink/60",
                )}
              >
                <RiFileLine aria-hidden="true" className="size-3.5 text-muted" />
                {page}
              </li>
            ))}
          </ul>
          <PanelTitle className="mt-3 border-t border-line">Frames</PanelTitle>
          <ul className="flex flex-col px-2 pb-4">
            {frames.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => goTo(item.id)}
                  aria-current={active === item.id}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-ui transition-colors",
                    active === item.id ? "bg-brand/10 text-brand" : "hover:bg-surface",
                  )}
                >
                  <RiLayoutGridLine aria-hidden="true" className="size-3.5" />
                  {item.name}
                </button>
              </li>
            ))}
          </ul>
        </>
      }
      right={
        <>
          <PanelTitle>Frame</PanelTitle>
          <dl className="flex flex-col gap-2 px-4 text-ui">
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Name</dt>
              <dd>{frame.name}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Width</dt>
              <dd className="font-mono text-ui-sm">{frame.phone ? "390" : "1440"}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Grid</dt>
              <dd>{frame.phone ? "4 columns" : "12 columns"}</dd>
            </div>
          </dl>
          <PanelTitle className="mt-4 border-t border-line">What this page has to do</PanelTitle>
          <p key={frame.id} className="animate-fade px-4 text-ui leading-relaxed">
            {frame.note}
          </p>
          <PanelTitle className="mt-4 border-t border-line">Comments</PanelTitle>
          <ul className="flex flex-col gap-3 px-4 pb-4">
            {comments.map((comment) => (
              <li key={comment.frame} className="text-ui">
                <p className="font-medium">{comment.who}</p>
                <p className="text-ink/70">{comment.text}</p>
              </li>
            ))}
          </ul>
        </>
      }
    >
      <div className="no-scrollbar flex shrink-0 gap-1 overflow-x-auto border-b border-line bg-paper p-2 md:hidden">
        {frames.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => goTo(item.id)}
            className={cn(
              "h-8 shrink-0 rounded-lg px-3 text-ui transition-colors",
              active === item.id ? "bg-ink text-paper" : "text-ink/70",
            )}
          >
            {item.name}
          </button>
        ))}
      </div>

      <div className="relative min-h-0 flex-1">
        <div
          ref={canvasRef}
          onScroll={onScroll}
          className="flex h-full items-start gap-12 overflow-auto overscroll-contain px-6 pt-10 pb-40 md:gap-20 md:px-16 md:pt-14"
        >
          {frames.map((item) => {
            const Page = PAGES[item.id];
            const comment = comments.find((entry) => entry.frame === item.id);
            return (
              <div
                key={item.id}
                ref={(element) => {
                  frameRefs.current[item.id] = element;
                }}
                className={cn("relative shrink-0", item.phone ? "w-wire-phone" : "w-wire-frame")}
              >
                <button
                  type="button"
                  onClick={() => goTo(item.id)}
                  className={cn("mb-2 text-ui-sm", active === item.id ? "text-brand" : "text-muted")}
                >
                  {item.name}
                </button>
                <div
                  className={cn(
                    "overflow-hidden rounded-xs bg-paper shadow-md outline-2 transition-[outline-color] duration-300",
                    active === item.id ? "outline-brand" : "outline-transparent",
                  )}
                >
                  <Nav phone={item.phone} />
                  <Page />
                </div>

                {comment && (
                  <div className="absolute top-12 -right-3 z-10">
                    <button
                      type="button"
                      onClick={() => setOpen(open === item.id ? null : item.id)}
                      aria-expanded={open === item.id}
                      aria-label={`Comment from ${comment.who}`}
                      className="center size-8 rounded-full rounded-bl-none bg-brand text-ui-sm font-medium text-paper shadow-md transition-transform hover:scale-110"
                    >
                      {initials(comment.who)}
                    </button>
                    {open === item.id && (
                      <div className="absolute top-0 right-10 w-56 animate-pop rounded-lg bg-paper p-3 shadow-xl">
                        <p className="text-ui-sm font-medium">{comment.who}</p>
                        <p className="mt-1 text-ui text-ink/75">{comment.text}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/4 left-1/4 animate-wander motion-reduce:hidden"
        >
          <RiCursorFill className="size-5 text-signal" />
          <span className="ml-4 rounded-md bg-signal px-2 py-0.5 text-ui-sm text-paper">Lingkan</span>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 p-3 md:p-5">
          <p
            key={frame.id}
            className="pointer-events-auto w-full max-w-md animate-fade rounded-xl bg-paper p-4 text-ui shadow-lg lg:hidden"
          >
            <span className="block text-ui-sm text-muted">{frame.name}</span>
            {frame.note}
          </p>
          <Toolbar className="pointer-events-auto max-md:hidden" />
        </div>
      </div>
    </FigmaLayout>
  );
}
