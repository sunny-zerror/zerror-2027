import { RiCheckLine } from "@remixicon/react";
import { cn } from "@/utils/cn";

/** Gap between the pieces of a screen as they rise in, one after another (animate-rise) */
const RISE_STEP = 60;

/** Style that queues a piece of a screen `step` places into its rise: <li className="animate-rise" style={rise(2)}> */
export const rise = (step) => ({ animationDelay: `${step * RISE_STEP}ms` });

/** Seconds as a stopwatch: 8 → "00:08" */
export const clock = (seconds) =>
  [Math.floor(seconds / 60), seconds % 60].map((part) => String(part).padStart(2, "0")).join(":");

/** Where a record stands: sent to the room, waiting on its flagged points, or ready for a read-through */
export function recordStatus(meeting, pending) {
  if (meeting.sent) return { label: "Sent", tone: "neutral" };
  if (pending > 0) return { label: "To verify", tone: "caution" };
  return { label: "To review", tone: "accent" };
}

/** Minutes' mark: a soft four-leaf cross */
export function Mark({ className }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={className}>
      <path
        fill="currentColor"
        d="M10 1.5a3.5 3.5 0 0 1 3.5 3.5v1.5H15a3.5 3.5 0 1 1 0 7h-1.5V15a3.5 3.5 0 1 1-7 0v-1.5H5a3.5 3.5 0 1 1 0-7h1.5V5A3.5 3.5 0 0 1 10 1.5Z"
      />
    </svg>
  );
}

const initials = (name) =>
  name
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

const AVATAR_SIZES = { sm: "size-5", md: "size-6", lg: "size-8" };

/** A person's initials in a circle — decorative: say the name in text nearby */
export function Avatar({ name, size = "md", className }) {
  return (
    <span
      aria-hidden="true"
      title={name}
      className={cn(
        "center shrink-0 rounded-full bg-brand/10 font-mono text-ui-sm text-brand",
        AVATAR_SIZES[size],
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

/** Overlapping avatars, the rest as "+2"; screen readers hear the names */
export function Avatars({ names, max = 3, className }) {
  const rest = names.length - max;
  return (
    <span role="img" aria-label={names.join(", ")} className={cn("flex -space-x-1", className)}>
      {names.slice(0, max).map((name) => (
        <Avatar key={name} name={name} className="ring-2 ring-paper" />
      ))}
      {rest > 0 && (
        <span className="center size-6 shrink-0 rounded-full bg-surface font-mono text-ui-sm text-muted ring-2 ring-paper">
          +{rest}
        </span>
      )}
    </span>
  );
}

const TONES = {
  neutral: "bg-ink/5 text-muted",
  caution: "bg-caution/10 text-caution",
  accent: "bg-brand/10 text-brand",
  paper: "bg-paper text-ink",
};

/** A small rounded tag's classes — for a <button> that looks like one */
export const pillClass = (tone = "neutral", className) =>
  cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-ui-sm whitespace-nowrap", TONES[tone], className);

/** A small rounded tag: a status, a count, a flag */
export function Pill({ tone, className, children }) {
  return <span className={pillClass(tone, className)}>{children}</span>;
}

/** Options side by side, the chosen one on a highlight that slides between them */
export function Segmented({ label, options, value, onChange, className }) {
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );

  return (
    <div
      role="group"
      aria-label={label}
      className={cn("relative grid w-fit auto-cols-fr grid-flow-col rounded-full bg-ink/5 p-0.5", className)}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0.5 left-0.5 rounded-full bg-paper shadow-sm transition-transform duration-500 ease-out-expo"
        style={{ width: `calc((100% - 0.25rem) / ${options.length})`, transform: `translateX(${index * 100}%)` }}
      />
      {options.map((option) => {
        const chosen = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={chosen}
            onClick={() => onChange(option.value)}
            className={cn(
              "relative flex items-center justify-center gap-1.5 rounded-full px-3 py-1 text-ui-sm whitespace-nowrap transition-colors",
              chosen ? "text-ink" : "text-muted hover:text-ink",
            )}
          >
            {option.label}
            {option.count != null && <span className="font-mono text-muted">{option.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** A round checkbox whose tick pops in */
export function Check({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={cn(
        "center size-4.5 shrink-0 rounded-full border transition-colors duration-300",
        checked ? "border-brand bg-brand text-paper" : "border-ink/25 hover:border-brand",
      )}
    >
      <RiCheckLine
        aria-hidden="true"
        className={cn("size-3 transition-transform duration-300 ease-out-expo", checked ? "scale-100" : "scale-0")}
      />
    </button>
  );
}

/** An on/off switch with its label */
export function Switch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex items-center gap-2 text-ui whitespace-nowrap"
    >
      <span
        className={cn(
          "flex h-4.5 w-8 shrink-0 items-center rounded-full p-0.5 transition-colors duration-300",
          checked ? "bg-brand" : "bg-ink/15",
        )}
      >
        <span
          className={cn(
            "size-3.5 rounded-full bg-paper shadow-sm transition-transform duration-300 ease-out-expo",
            checked && "translate-x-3.5",
          )}
        />
      </span>
      {label}
    </button>
  );
}

/** Bar heights for the listening meter */
const BARS = ["h-2", "h-5", "h-8", "h-4", "h-7", "h-3", "h-6", "h-2.5", "h-4"];

/** Bars that rise and fall while a session listens, and rest when it pauses */
export function Listening({ active, className }) {
  return (
    <span aria-hidden="true" className={cn("flex h-8 items-center gap-1", className)}>
      {BARS.map((height, index) => (
        <span
          key={index}
          className={cn("w-1 rounded-full bg-brand", height, active ? "animate-listen" : "opacity-30")}
          style={{ animationDelay: `${index * -130}ms` }}
        />
      ))}
    </span>
  );
}

/** The words a task came from, with who said them and when */
export function Quote({ quote, className }) {
  return (
    <figure className={cn("rounded-md bg-surface p-3", className)}>
      <figcaption className="font-mono text-ui-sm tracking-wider text-muted uppercase">Said in the meeting</figcaption>
      <blockquote className="mt-1.5 text-ui">“{quote.text}”</blockquote>
      <p className="mt-1.5 font-mono text-ui-sm text-muted">
        {quote.name} · {quote.at}
      </p>
    </figure>
  );
}
