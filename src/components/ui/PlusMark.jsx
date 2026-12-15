import { cn } from "@/utils/cn";

/** A plus mark, a line `weight` px each way, placed by its caller on a grid's crossing (Clients, the team) */
export default function PlusMark({ className, weight = 1 }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 11 11"
      className={cn("pointer-events-none absolute z-100 size-3 text-paper/50", className)}
    >
      <path
        d="M0 5.5H11M5.5 0V11"
        fill="none"
        stroke="currentColor"
        strokeWidth={weight}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
