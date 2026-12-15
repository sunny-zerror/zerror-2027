import { RiArrowLeftLine, RiArrowRightLine } from "@remixicon/react";
import { cn } from "@/utils/cn";
import { dayLabel, monthGrid, monthLabel } from "@/utils/dates";

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** The fewest cells drawn — five weeks — so most months, and the wait before the first, stand the same height */
const CELLS = 35;

const ARROW =
  "center size-8 rounded-sm border border-paper/15 text-paper transition-colors duration-200 hover:border-paper/50 disabled:pointer-events-none disabled:opacity-30";

/**
 * Step one of scheduling a call (ContactCall): a month, weeks from Monday. Days with open times (`days`, by their
 * "YYYY-MM-DD") are bright with a blue dot and can be picked — the picked one a blue disc; the rest
 * are dimmed; today is ringed. The arrows step through the months that can be booked. Before the
 * first month's known (`month` empty), and while one loads, the grid holds its place.
 */
export default function ContactCallCalendar({
  month,
  days = {},
  today,
  picked,
  loading,
  canPrev,
  canNext,
  onPick,
  onShift,
}) {
  const cells = month ? monthGrid(month) : [];
  const blanks = Math.max(0, CELLS - cells.length);

  return (
    <div>
      <div className="flex items-center gap-3">
        <h2 className="h6 mr-auto outline-none" data-step-first tabIndex={-1}>
          Pick a day
        </h2>
        <p className="text-label text-paper/70" aria-live="polite">
          {month && monthLabel(month)}
        </p>
        <div className="flex gap-1.5">
          <button
            type="button"
            aria-label="Previous month"
            disabled={!canPrev}
            onClick={() => onShift(-1)}
            className={ARROW}
          >
            <RiArrowLeftLine aria-hidden="true" className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Next month"
            disabled={!canNext}
            onClick={() => onShift(1)}
            className={ARROW}
          >
            <RiArrowRightLine aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>

      <div
        aria-busy={loading || undefined}
        className={cn(
          "mt-5 grid grid-cols-7 justify-items-center gap-y-1 transition-opacity duration-200",
          loading && "opacity-50",
        )}
      >
        {WEEKDAYS.map((weekday) => (
          <abbr key={weekday} title={weekday} className="pb-2 text-label text-paper/40 no-underline">
            {weekday[0]}
          </abbr>
        ))}

        {cells.map((day, index) => {
          if (!day) return <span key={index} className="size-10" />;
          const open = Boolean(days[day]?.length);
          const isPicked = picked === day;
          return (
            <button
              key={day}
              type="button"
              disabled={!open}
              aria-pressed={open ? isPicked : undefined}
              aria-current={day === today ? "date" : undefined}
              aria-label={`${dayLabel(day)}${open ? "" : ", no open times"}`}
              onClick={() => onPick(day)}
              className={cn(
                "relative center size-10 rounded-full text-caption transition-colors duration-200",
                isPicked ? "bg-brand text-paper" : open ? "text-paper hover:bg-paper/10" : "text-paper/25",
                day === today && !isPicked && "ring-1 ring-paper/25 ring-inset",
              )}
            >
              {Number(day.slice(8))}
              {open && !isPicked && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-brand"
                />
              )}
            </button>
          );
        })}

        {Array.from({ length: blanks }, (_, index) => (
          <span key={`blank-${index}`} className="size-10" />
        ))}
      </div>
    </div>
  );
}
