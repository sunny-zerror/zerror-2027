import NavLink from "@/components/ui/NavLink";
import { cn } from "@/utils/cn";
import { isExternal, isFile } from "@/utils/url";

/**
 * The fill: square pixels, three to the brick's height (--spacing-button-pixel), `columns` of them
 * laid from the brick leftwards — more than the longest button needs. Hovered, the blue breaks out
 * of the brick: each pixel comes on `step` ms a column further out, give or take up to `jitter` ms
 * of its own; on leave each goes within `scatter` ms. The label's letters turn white as the blue
 * reaches them: it gets to the label's end `reach` columns from the button's right edge, and a
 * letter is `letter` of a column (text-caption beside a pixel). Integers only, so the server and
 * the browser lay the same pixels.
 */
const PIXELS = { columns: 40, rows: 3, step: 14, jitter: 70, scatter: 90, reach: 4.5, letter: 0.6 };

/** A pixel's own 0–1, the same everywhere: an integer hash of where it is */
const noise = (a, b) => (Math.imul(a * 73 + b * 151 + 17, 2654435761) >>> 0) / 4294967296;

/** Each pixel's moments: on (`--in`, after the hover) and off (`--out`, after it ends) — laid column by column from the right */
const CELLS = Array.from({ length: PIXELS.columns * PIXELS.rows }, (_, index) => {
  const column = Math.floor(index / PIXELS.rows);
  const row = index % PIXELS.rows;
  return {
    "--in": `${Math.round(column * PIXELS.step + noise(column, row) * PIXELS.jitter)}ms`,
    "--out": `${Math.round(noise(row + 7, column) * PIXELS.scatter)}ms`,
  };
});

/** When a letter turns white: as the blue reaches it, `after` letters from the label's end */
const flipAt = (after) => Math.round((PIXELS.reach + PIXELS.letter * (after + 0.5)) * PIXELS.step + PIXELS.jitter / 2);

const FLIP =
  "transition-colors duration-100 group-hover:text-paper group-focus-visible:text-paper motion-reduce:transition-none";

/** The brick's arrow: a shaft and a stepped head, on a 9 × 7 pixel grid */
function PixelArrow({ className }) {
  return (
    <svg viewBox="0 0 9 7" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M4 0h2v1H4zM5 1h2v1H5zM6 2h2v1H6zM0 3h9v1H0zM6 4h2v1H6zM5 5h2v1H5zM4 6h2v1H4z" />
    </svg>
  );
}

/**
 * The label: text a letter at a time, each turning white as the blue reaches it (read whole by
 * screen readers); anything else turns at once, as the blue gets halfway
 */
function Label({ pad, children }) {
  if (typeof children !== "string") {
    return <span className={cn(pad, FLIP, "group-hover:delay-200 group-focus-visible:delay-200")}>{children}</span>;
  }
  const letters = [...children];
  return (
    <span className={pad}>
      <span className="sr-only">{children}</span>
      <span aria-hidden="true">
        {letters.map((letter, index) => (
          <span
            key={index}
            style={{ "--flip": `${flipAt(letters.length - 1 - index)}ms` }}
            className={cn(FLIP, "group-hover:delay-(--flip) group-focus-visible:delay-(--flip)")}
          >
            {letter}
          </span>
        ))}
      </span>
    </span>
  );
}

/**
 * The site's one button, everywhere: a white frame, the label in the brand blue and a blue brick
 * holding a pixel arrow. Hovered or focused, the brick breaks into pixels that wipe the whole button
 * blue, right to left (PIXELS), the label's letters turning white as they're reached, while the
 * arrow glides out to the right and its twin glides in from the left; on leave the pixels scatter.
 * Pressed, it gives a little. With reduced motion it simply turns blue.
 *
 *   <Button href="/contact">Get in touch</Button>        a page (NavLink: page transition; `delay` to wait)
 *   <Button href="https://cal.com/…">Book a call</Button> external, or a file in public/ → new tab
 *   <Button href="mailto:hi@brand.com">Email us</Button>  mailto / tel → <a>, same tab
 *   <Button type="submit">Send</Button>                  no href → <button>
 *
 * `tone="dark"` on a white section: an ink frame and a white label, the same blue brick and pixels.
 * `size="sm"` (the default, everywhere): a text-sm label and a small brick. `size="md"` is the
 * bigger brick, kept for a button that needs to stand out.
 */
const TONES = {
  light: "bg-paper text-brand ring-ink/10",
  dark: "bg-ink text-paper ring-paper/10",
};

/** The frame, the pixels' room inside it, the brick, its arrow and the label's room, at each size */
const SIZES = {
  md: {
    frame: "p-1.5 text-caption md:p-2",
    fill: "inset-1.5 auto-cols-(--spacing-button-pixel) md:inset-2",
    brick: "size-9 md:size-10",
    arrow: "h-3.5 w-4.5",
    label: "px-2.5 md:px-3",
  },
  sm: {
    frame: "p-1 text-sm md:p-1.5",
    fill: "inset-1 auto-cols-(--spacing-button-pixel-sm) md:inset-1.5",
    brick: "size-7 md:size-8",
    arrow: "h-2.75 w-3.5",
    label: "px-2 md:px-2.5",
  },
};

export default function Button({ href, tone = "light", size = "sm", delay, className, children, ...props }) {
  const sized = SIZES[size];
  const classes = cn(
    "group relative isolate inline-flex items-center justify-between gap-2 rounded-md text-left font-medium whitespace-nowrap ring-1 transition-transform duration-200 active:scale-97 disabled:pointer-events-none disabled:opacity-50",
    sized.frame,
    TONES[tone],
    className,
  );

  const content = (
    <>
      {/* The blue, pixel by pixel: none at rest, the whole button (inside its frame) on hover */}
      <span
        aria-hidden="true"
        dir="rtl"
        className={cn(
          "absolute -z-10 grid grid-flow-col grid-rows-3 overflow-hidden rounded-sm *:bg-brand *:opacity-0 *:transition-opacity *:delay-(--out) *:duration-75 group-hover:*:opacity-100 group-hover:*:delay-(--in) group-focus-visible:*:opacity-100 group-focus-visible:*:delay-(--in) motion-reduce:*:transition-none",
          sized.fill,
        )}
      >
        {CELLS.map((style, index) => (
          <span key={index} style={style} />
        ))}
      </span>
      <Label pad={sized.label}>{children}</Label>
      <span
        aria-hidden="true"
        className={cn("relative center shrink-0 overflow-hidden rounded-sm bg-brand text-paper", sized.brick)}
      >
        <PixelArrow
          className={cn(
            sized.arrow,
            "transition-transform duration-500 ease-out-expo group-hover:translate-x-10 group-focus-visible:translate-x-10 motion-reduce:transition-none",
          )}
        />
        <PixelArrow
          className={cn(
            sized.arrow,
            "absolute -translate-x-10 transition-transform duration-500 ease-out-expo group-hover:translate-x-0 group-focus-visible:translate-x-0 motion-reduce:transition-none",
          )}
        />
      </span>
    </>
  );

  if (!href) {
    return (
      <button type="button" className={classes} {...props}>
        {content}
      </button>
    );
  }

  if (isExternal(href) || isFile(href)) {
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
