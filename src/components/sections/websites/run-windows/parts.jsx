"use client";

import {
  RiArrowLeftLine,
  RiArrowRightLine,
  RiChat3Line,
  RiCheckLine,
  RiCursorFill,
  RiFigmaFill,
  RiHand,
  RiLockLine,
  RiPenNibLine,
  RiRefreshLine,
  RiSquareLine,
  RiText,
} from "@remixicon/react";
import { useId, useState } from "react";
import { runWindows } from "@/data/runWindows";
import { cn } from "@/utils/cn";

const { site, options, chosen } = runWindows.directions;

/** The direction the later windows are drawn in */
export const CHOSEN = options.find((option) => option.id === chosen);

/** A direction's heading face */
const FACES = { accent: "accent-font italic", primary: "primary-font", mono: "font-mono" };

/** A coffee bag, drawn: the folded top, its tie, and a round label with the roast's name */
export function Bag({ color, label, className }) {
  return (
    <svg viewBox="0 0 80 110" aria-hidden="true" className={className}>
      <path d="M10 22h60l4 82a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4z" fill={color} />
      <path d="M12 6h56l2 16H10z" fill={color} />
      <path d="M12 6h56l2 16H10z" fill="black" opacity="0.18" />
      <rect x="30" y="18" width="20" height="5" rx="1" fill="var(--site-page)" opacity="0.85" />
      <circle cx="40" cy="62" r="19" fill="var(--site-page)" />
      <text x="40" y="61" textAnchor="middle" fontSize="8" letterSpacing="1.5" fill={color} fontFamily="inherit">
        {site.brand.toUpperCase()}
      </text>
      <text x="40" y="70" textAnchor="middle" fontSize="4.6" fill={color} fontFamily="inherit">
        {label}
      </text>
    </svg>
  );
}

/** The round stamp on the hero: its line round the rim, a K in the middle */
function Stamp({ className, style }) {
  const id = useId();
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className} style={style}>
      <defs>
        <path id={id} d="M50 50m-37 0a37 37 0 1 1 74 0a37 37 0 1 1-74 0" />
      </defs>
      <circle cx="50" cy="50" r="49" fill="var(--site-accent)" />
      <text fontSize="8.6" letterSpacing="1.4" fill="var(--site-on-accent)" fontFamily="inherit">
        <textPath href={`#${id}`}>{site.stamp.toUpperCase()}</textPath>
      </text>
      <text x="50" y="60" textAnchor="middle" fontSize="28" fill="var(--site-on-accent)" fontFamily="inherit">
        K
      </text>
    </svg>
  );
}

/**
 * Kiln Coffee's homepage, as the windows show it: in a direction's colours, face and corners (the
 * one picked, unless told otherwise). Sized by its own frame (it is the container: text-sample-*,
 * p-sample-pad), so it reads the same in any pane. With `motion` (the Motion window's layers, by
 * id) it plays its opening as that window sets it out — remount it to play again.
 */
export function KilnSite({ look = CHOSEN, motion, className }) {
  const { colors, font, radius } = look;
  const face = FACES[font];

  // A layer's animation, timed as the Motion window has it
  const move = (id, animation, extra = 0) => {
    const layer = motion?.[id];
    if (!layer) return {};
    return {
      className: animation,
      style: { animationDelay: `${layer.delay + extra}ms`, animationDuration: `${layer.duration}ms` },
    };
  };

  const button = "inline-flex h-10 items-center rounded-(--site-radius) px-5 text-sample-small font-medium";
  const headline = move("headline", "animate-site-rise");
  const intro = move("text", "animate-site-rise");
  const actions = move("actions", "animate-site-rise");
  const art = move("art", "animate-site-settle");
  const stamp = move("stamp", "animate-site-roll");

  return (
    <div
      style={{
        "--site-page": colors.page,
        "--site-text": colors.text,
        "--site-accent": colors.accent,
        "--site-soft": colors.soft,
        "--site-on-accent": colors.onAccent,
        "--site-radius": `${radius}px`,
      }}
      className={cn(
        "@container bg-(--site-page) secondary-font text-(--site-text) transition-colors duration-500",
        className,
      )}
    >
      <p className="bg-(--site-text) px-4 py-2 text-center text-sample-small text-(--site-page) transition-colors duration-500">
        {site.bar}
      </p>

      <div className="flex items-center justify-between gap-4 px-sample-pad py-4">
        <p className={cn("text-sample-title", face)}>{site.brand}</p>
        <ul className="flex gap-6 text-sample-small @max-lg:hidden">
          {site.links.map((link) => (
            <li key={link}>{link}</li>
          ))}
        </ul>
        <p className="text-sample-small">{site.cart}</p>
      </div>

      <div className="grid gap-sample-gap px-sample-pad pt-2 pb-sample-pad @2xl:grid-cols-2 @2xl:items-center">
        <div>
          <p style={headline.style} className={cn("text-sample-display", face, headline.className)}>
            {site.headline}
          </p>
          <p style={intro.style} className={cn("mt-sample-gap max-w-md text-sample-body opacity-75", intro.className)}>
            {site.text}
          </p>
          <div style={actions.style} className={cn("mt-sample-gap flex flex-wrap gap-3", actions.className)}>
            <span className={cn(button, "bg-(--site-accent) text-(--site-on-accent)")}>{site.actions[0]}</span>
            <span className={cn(button, "border border-(--site-text)/30")}>{site.actions[1]}</span>
          </div>
        </div>

        <div className="relative aspect-4/3 overflow-hidden rounded-(--site-radius) bg-(--site-soft) transition-colors duration-500">
          <div style={art.style} className={cn("absolute inset-0 center", art.className)}>
            <Bag color="var(--site-accent)" label={site.products[0].name} className="h-3/4" />
          </div>
          <Stamp style={stamp.style} className={cn("absolute top-1/12 right-1/12 w-1/4", stamp.className)} />
        </div>
      </div>

      <div className="px-sample-pad pb-sample-pad">
        <div className="flex items-baseline justify-between gap-4 border-t border-(--site-text)/15 pt-sample-gap">
          <p className={cn("text-sample-title", face)}>{site.shelf}</p>
          <p className="text-sample-small opacity-70">See all</p>
        </div>
        <ul className="mt-sample-gap grid gap-sample-gap @md:grid-cols-3">
          {site.products.map((product, index) => {
            const { className, style } = move("products", "animate-site-rise", index * 120);
            return (
              <li key={product.name} className={className} style={style}>
                <div className="center aspect-square rounded-(--site-radius) bg-(--site-soft) transition-colors duration-500">
                  <Bag
                    color={index === 1 ? "var(--site-text)" : "var(--site-accent)"}
                    label={product.name}
                    className="h-2/3"
                  />
                </div>
                <div className="mt-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sample-body font-medium">{product.name}</p>
                    <p className="text-sample-small opacity-65">{product.note}</p>
                  </div>
                  <p className="text-sample-body">{product.price}</p>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="mt-sample-pad flex flex-col gap-4 rounded-(--site-radius) bg-(--site-accent) p-sample-pad text-(--site-on-accent) transition-colors duration-500 @xl:flex-row @xl:items-center @xl:justify-between">
          <div>
            <p className={cn("text-sample-title", face)}>{site.subscribe.title}</p>
            <p className="mt-1 text-sample-body opacity-85">{site.subscribe.text}</p>
          </div>
          <span className={cn(button, "self-start bg-(--site-page) text-(--site-text) @xl:self-auto")}>
            {site.subscribe.action}
          </span>
        </div>
      </div>
    </div>
  );
}

/** A browser's address row: back, forward, reload and the address, locked */
export function AddressBar({ url, className, children }) {
  return (
    <div className={cn("flex h-11 shrink-0 items-center gap-3 border-b border-line bg-surface px-3", className)}>
      <span aria-hidden="true" className="flex gap-2 text-muted max-md:hidden">
        <RiArrowLeftLine className="size-4" />
        <RiArrowRightLine className="size-4" />
        <RiRefreshLine className="size-4" />
      </span>
      <p className="flex h-7 min-w-0 flex-1 items-center gap-2 rounded-full bg-paper px-3 text-ui text-ink/80">
        <RiLockLine aria-hidden="true" className="size-3.5 shrink-0 text-muted" />
        <span className="truncate">{url}</span>
      </p>
      {children}
    </div>
  );
}

/**
 * A line of a terminal or a build log: one that starts with ✓ gets a drawn tick (the mono face has
 * no ✓) and the `done` colour in place of its own
 */
export function LogLine({ line, done, className }) {
  if (!line.startsWith("✓")) return <span className={className}>{line}</span>;
  return (
    <span className={cn("inline-flex items-center gap-1.5", done)}>
      <RiCheckLine aria-label="Done:" className="size-3.5 shrink-0" />
      {line.slice(1).trim()}
    </span>
  );
}

/** A small heading in a Figma panel */
export function PanelTitle({ className, children }) {
  return <p className={cn("px-4 pt-4 pb-2 text-ui-sm font-medium text-muted", className)}>{children}</p>;
}

const TOOLS = [
  { id: "move", label: "Move", icon: RiCursorFill },
  { id: "frame", label: "Frame", icon: RiSquareLine },
  { id: "pen", label: "Pen", icon: RiPenNibLine },
  { id: "text", label: "Text", icon: RiText },
  { id: "hand", label: "Hand", icon: RiHand },
  { id: "comment", label: "Comment", icon: RiChat3Line },
];

/** Figma's tools, floating at the foot of the canvas — pick one, it lights */
export function Toolbar({ className }) {
  const [tool, setTool] = useState("move");
  return (
    <div
      role="toolbar"
      aria-label="Tools"
      className={cn("flex gap-1 rounded-xl border border-line bg-paper p-1.5 shadow-lg", className)}
    >
      {TOOLS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-label={label}
          aria-pressed={tool === id}
          title={label}
          onClick={() => setTool(id)}
          className={cn(
            "center size-8 rounded-lg transition-colors",
            tool === id ? "bg-brand text-paper" : "text-ink/75 hover:bg-surface",
          )}
        >
          <Icon className="size-4" />
        </button>
      ))}
    </div>
  );
}

/**
 * Figma's editor: the file and its pages in the left panel (from md up), the canvas, and a
 * properties panel on the right (from lg up)
 */
export function FigmaLayout({ file = runWindows.wireframes.file, left, right, children }) {
  return (
    <div className="flex h-full bg-surface text-ink">
      <aside className="no-scrollbar hidden w-60 shrink-0 flex-col overflow-y-auto border-r border-line bg-paper md:flex">
        <div className="flex items-center gap-2.5 border-b border-line px-4 py-3">
          <span className="center size-7 rounded-md bg-ink text-paper">
            <RiFigmaFill className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-ui font-medium">{file}</p>
            <p className="text-ui-sm text-muted">Zerror Studios</p>
          </div>
        </div>
        {left}
      </aside>
      <div className="relative flex min-w-0 flex-1 flex-col">{children}</div>
      {right && (
        <aside className="no-scrollbar hidden w-64 shrink-0 flex-col overflow-y-auto border-l border-line bg-paper lg:flex">
          {right}
        </aside>
      )}
    </div>
  );
}
