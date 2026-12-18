import NavLink from "@/components/ui/NavLink";
import { cn } from "@/utils/cn";
import { isExternal, isFile } from "@/utils/url";

/** The arrows and the play mark, drawn on the pixel grid of the designer's component sheet */
const GLYPHS = {
  // → a page on the site, or an action: a shaft and a stepped head, 9 × 7
  next: { viewBox: "0 0 9 7", d: "M4 0h2v1H4zM5 1h2v1H5zM6 2h2v1H6zM0 3h9v1H0zM6 4h2v1H6zM5 5h2v1H5zM4 6h2v1H4z" },
  // ↗ somewhere else, or a new tab: a stepped shaft into a corner, 9 × 8
  away: {
    viewBox: "0 0 9 8",
    d: "M3 0h6v1H3zM6 1h3v1H6zM5 2h2v1H5zM8 2h1v3H8zM4 3h2v1H4zM3 4h2v1H3zM2 5h2v1H2zM1 6h2v1H1zM0 7h2v1H0z",
  },
  // ▶ play, 3 × 5
  play: { viewBox: "0 0 3 5", d: "M0 0h1v5H0zM1 1h1v3H1zM2 2h1v1H2z" },
};

function Glyph({ name, className }) {
  const { viewBox, d } = GLYPHS[name];
  return (
    <svg viewBox={viewBox} fill="currentColor" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <path d={d} />
    </svg>
  );
}

/**
 * The tones, by what the button sits on. `light` (the default) on the dark of most of the site — the
 * night, WebGL, black sections: white with a thin grey edge and an ink label, its corner marks in
 * mist. `dark` on white or light sections: an ink fill, a white label, ink marks. Hovered, the fill
 * shifts as the sheet's second column (and the light one's edge and marks darken / brighten);
 * pressed, a step further, as its third.
 */
const TONES = {
  light: {
    face: "border-button-edge bg-paper text-ink hover:border-button-edge-hover hover:bg-button-paper-hover active:border-button-edge-press active:bg-button-paper-press",
    marks: "text-mist group-hover/button:text-paper",
    ring: "border-paper",
  },
  dark: {
    face: "border-transparent bg-ink text-paper hover:bg-button-ink-hover active:bg-button-ink-press",
    marks: "text-ink",
    ring: "border-ink",
  },
};

/** `md` (the default) is the sheet's button; `sm` a tighter one for narrow places (the header's menu) */
const SIZES = {
  md: { face: "h-button gap-3", text: "pr-4 pl-5", play: "pr-5 pl-4", next: "h-3 w-4", away: "h-3.5 w-4" },
  sm: { face: "h-button-sm gap-2.5", text: "pr-3 pl-3.5", play: "pr-3.5 pl-3", next: "h-2.5 w-3", away: "h-2.75 w-3" },
};

/** Movement only with motion allowed: with reduced motion the colours still change, nothing moves */
const EASE = "duration-250 ease-out-expo motion-reduce:transition-none";

/**
 * The corner marks, just outside the corners: hovered they ease out and their arms grow, pressed they
 * draw in to the corners, as the sheet's columns two and three
 */
const MARK =
  "absolute size-button-mark border-current transition-[translate,width,height,color] motion-safe:group-hover/button:size-button-mark-hover motion-safe:group-active/button:size-button-mark";
const CORNERS = [
  "-top-button-mark-gap -left-button-mark-gap border-t-(length:--spacing-button-mark-line) border-l-(length:--spacing-button-mark-line) motion-safe:group-hover/button:-translate-x-button-mark-out motion-safe:group-hover/button:-translate-y-button-mark-out motion-safe:group-active/button:translate-x-button-mark-in motion-safe:group-active/button:translate-y-button-mark-in",
  "-top-button-mark-gap -right-button-mark-gap border-t-(length:--spacing-button-mark-line) border-r-(length:--spacing-button-mark-line) motion-safe:group-hover/button:translate-x-button-mark-out motion-safe:group-hover/button:-translate-y-button-mark-out motion-safe:group-active/button:-translate-x-button-mark-in motion-safe:group-active/button:translate-y-button-mark-in",
  "-bottom-button-mark-gap -left-button-mark-gap border-b-(length:--spacing-button-mark-line) border-l-(length:--spacing-button-mark-line) motion-safe:group-hover/button:-translate-x-button-mark-out motion-safe:group-hover/button:translate-y-button-mark-out motion-safe:group-active/button:translate-x-button-mark-in motion-safe:group-active/button:-translate-y-button-mark-in",
  "-right-button-mark-gap -bottom-button-mark-gap border-r-(length:--spacing-button-mark-line) border-b-(length:--spacing-button-mark-line) motion-safe:group-hover/button:translate-x-button-mark-out motion-safe:group-hover/button:translate-y-button-mark-out motion-safe:group-active/button:-translate-x-button-mark-in motion-safe:group-active/button:-translate-y-button-mark-in",
];

/** The arrow nudges along its direction when hovered */
const NUDGE = {
  next: "motion-safe:group-hover/button:translate-x-1",
  away: "motion-safe:group-hover/button:translate-x-0.5 motion-safe:group-hover/button:-translate-y-0.5",
};

/**
 * The site's one button, everywhere, as the designer's component sheet draws it: an uppercase,
 * tracked label and a pixel arrow in a filled box, small corner marks just outside its corners.
 * The arrow picks itself from `href`: → for a page on the site or an action, ↗ for a link that
 * leaves the site or opens a new tab. Focused from the keyboard, a ring stands off it (column
 * four); disabled, it fades (column five).
 *
 *   <Button href="/contact">Get in touch</Button>        a page (NavLink: page transition; `delay` to wait)
 *   <Button href="https://cal.com/…">Book a call</Button> external, or a file in public/ → new tab, ↗
 *   <Button href="mailto:hi@brand.com">Email us</Button>  mailto / tel → <a>, same tab, ↗
 *   <Button type="submit">Send</Button>                  no href → <button>, →
 *   <Button icon="play" onClick={…}>Play video</Button>  ▶ before the label, no arrow
 *
 * `tone`: "light" (the default) on dark backgrounds, "dark" on white or light ones. `size`: "md"
 * (the default, the sheet's) or "sm".
 */
export default function Button({ href, tone = "light", size = "md", icon, delay, className, children, ...props }) {
  const sized = SIZES[size];
  const toned = TONES[tone];
  const leaves = Boolean(href) && (isExternal(href) || isFile(href));
  const arrow = leaves ? "away" : "next";
  const play = icon === "play";

  const classes = cn(
    "group/button relative inline-flex items-center justify-between rounded-xs border text-left text-button whitespace-nowrap transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40",
    EASE,
    sized.face,
    play ? sized.play : sized.text,
    toned.face,
    className,
  );

  const content = (
    <>
      <span aria-hidden="true" className={cn("pointer-events-none absolute inset-0", toned.marks)}>
        {CORNERS.map((corner) => (
          <span key={corner} className={cn(MARK, EASE, corner)} />
        ))}
      </span>
      {/* Focused from the keyboard: the ring a little way out */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -inset-button-ring-gap rounded-sm border-2 opacity-0 group-focus-visible/button:opacity-100",
          toned.ring,
        )}
      />
      {play && <Glyph name="play" className="h-2.5 w-1.5 shrink-0" />}
      <span>{children}</span>
      {!play && (
        <Glyph name={arrow} className={cn("shrink-0 transition-[translate]", EASE, sized[arrow], NUDGE[arrow])} />
      )}
    </>
  );

  if (!href) {
    return (
      <button type="button" className={classes} {...props}>
        {content}
      </button>
    );
  }

  if (leaves) {
    const newTab = href.startsWith("http") || isFile(href);
    return (
      <a href={href} {...(newTab && { target: "_blank", rel: "noopener noreferrer" })} className={classes} {...props}>
        {content}
      </a>
    );
  }

  return (
    <NavLink href={href} delay={delay} className={classes} {...props}>
      {content}
    </NavLink>
  );
}
