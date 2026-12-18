import { cn } from "@/utils/cn";

/** Ticks on the ruler beside each step */
const TICKS = 30;

/** Milliseconds between neighbouring ticks as the ruler lights up (or goes out) from one step to the next */
const TICK_STEP = 8;

/**
 * The ruler beside a step of a list read one step at a time (useActiveStep — How a month runs, the
 * same three problems): its ticks, counted down through every step, lit to the end of the open one
 * (`active`) — lighting up top to bottom from the one open before it (`from`), going out bottom to
 * top. `index`: the step it stands beside. `tone`: the ticks' colours, lit and out.
 */
export default function StepRuler({ index, active, from, tone = { on: "bg-ink/60", off: "bg-ink/15" }, className }) {
  const lit = (active + 1) * TICKS;
  const wasLit = (from + 1) * TICKS;
  return (
    <span aria-hidden="true" className={cn("flex w-4 shrink-0 flex-col justify-around", className)}>
      {Array.from({ length: TICKS }, (_, tick) => {
        const at = index * TICKS + tick;
        const on = at < lit;
        const wait = on ? Math.max(0, at - wasLit) : Math.max(0, wasLit - 1 - at);
        return (
          <span
            key={tick}
            style={{ transitionDelay: `${wait * TICK_STEP}ms` }}
            className={cn(
              "h-px origin-left transition-[scale,background-color] duration-300",
              on ? tone.on : cn("scale-x-50", tone.off),
            )}
          />
        );
      })}
    </span>
  );
}
