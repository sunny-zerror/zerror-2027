import { RiArrowRightLine } from "@remixicon/react";
import NavLink from "@/components/ui/NavLink";
import { cn } from "@/utils/cn";
import { isExternal, isFile } from "@/utils/url";

/**
 * The site's one button: a white frame, the label in the brand blue and a blue square with an
 * icon (`icon`, an arrow unless given). Hovered or focused, the square sweeps across to fill the
 * whole button, the label turns white, and the icon slides out to the right as its twin slides in
 * from the left; pressed, it gives a little.
 *
 *   <Button href="/contact">Get in touch</Button>        a page (NavLink: page transition; `delay` to wait)
 *   <Button href="https://cal.com/…">Book a call</Button> external, or a file in public/ → new tab
 *   <Button href="mailto:hi@brand.com">Email us</Button>  mailto / tel → <a>, same tab
 *   <Button type="submit">Send</Button>                  no href → <button>
 *
 * `tone="dark"` on a white section: an ink frame and a white label, the same blue square.
 */
const TONES = {
  light: "bg-paper text-brand ring-ink/10",
  dark: "bg-ink text-paper ring-paper/10",
};

export default function Button({
  href,
  icon: Icon = RiArrowRightLine,
  tone = "light",
  delay,
  className,
  children,
  ...props
}) {
  const classes = cn(
    "group relative isolate inline-flex items-center justify-between gap-2 rounded-md p-1.5 text-left text-caption font-medium whitespace-nowrap ring-1 transition-transform duration-200 active:scale-97 disabled:pointer-events-none disabled:opacity-50 md:p-2",
    TONES[tone],
    className,
  );

  const content = (
    <>
      {/* The blue: the square at rest, the whole button (inside its frame) on hover */}
      <span
        aria-hidden="true"
        className="absolute inset-y-1.5 right-1.5 -z-10 w-9 rounded-sm bg-brand transition-[width] duration-500 ease-out-expo group-hover:w-[calc(100%-0.75rem)] group-focus-visible:w-[calc(100%-0.75rem)] md:inset-y-2 md:right-2 md:w-10 md:group-hover:w-[calc(100%-1rem)] md:group-focus-visible:w-[calc(100%-1rem)]"
      />
      <span className="px-2.5 transition-colors duration-500 group-hover:text-paper group-focus-visible:text-paper md:px-3">
        {children}
      </span>
      <span aria-hidden="true" className="relative center size-9 shrink-0 overflow-hidden text-paper md:size-10">
        <Icon className="size-4 transition-transform duration-500 ease-out-expo group-hover:translate-x-7 group-focus-visible:translate-x-7" />
        <Icon className="absolute size-4 -translate-x-7 transition-transform duration-500 ease-out-expo group-hover:translate-x-0 group-focus-visible:translate-x-0" />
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
