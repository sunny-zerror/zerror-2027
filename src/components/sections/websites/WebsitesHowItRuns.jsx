import Eyebrow from "@/components/ui/Eyebrow";
import { runDays, runEvents, runPhases } from "@/data/howItRuns";
import RunEvent from "./RunEvent";

/**
 * How it usually runs: a week planner — the phases across the top in the brand blue, the days down
 * the side, and in its cell each thing that happens (RunEvent: its words decode in again on hover);
 * the rest of the cells dashed and empty. The label top left, the line top right. Below lg it turns
 * into an agenda instead (no sideways scroll): each phase a blue bar with its steps beneath as rows —
 * the day in a small tab, the step beside it — and the empty days left out. A step with a plus opens,
 * clicked anywhere, in the app it happens in, as a window over the page (run-windows/) — a made-up
 * shop's project, so the plan carries a small "Example project" label. See-through on the page's
 * backdrop alone.
 */
export default function WebsitesHowItRuns() {
  const at = (phase, day) => runEvents.find((event) => event.phase === phase && event.day === day);

  return (
    <section data-shape="none" className="relative py-section text-paper">
      <div className="container flex flex-col gap-4 md:flex-row md:items-start md:justify-between md:gap-grid">
        <Eyebrow as="h2" data-reveal="fade">
          How it usually runs
        </Eyebrow>
        <p className="text-body text-mist md:max-w-xs md:text-right">
          Most sites go live in four to six weeks. A guide, not a contract.
        </p>
      </div>

      {/* The windows show a made-up shop: the plan is labelled as an example, just above it */}
      <div className="container mt-stack lg:mt-section">
        <p className="w-fit rounded-full bg-paper/10 px-2.5 py-1 text-label text-paper/85 ring-1 ring-paper/15">
          Example project
        </p>
      </div>

      <ol className="container mt-4 flex flex-col gap-6 lg:hidden" data-reveal="stagger">
        {runPhases.map((phase, index) => (
          <li key={phase.what} className="flex flex-col gap-2">
            <h3 className="rounded-sm bg-brand px-3 py-2.5 text-label leading-snug">
              {phase.when} · {phase.what}
            </h3>
            <ul className="flex flex-col gap-2">
              {runDays
                .map((day) => at(index, day))
                .filter(Boolean)
                .map((event) => (
                  <li key={event.day} className="flex gap-2">
                    <span className="center w-14 shrink-0 rounded-sm border border-brand text-label">{event.day}</span>
                    <RunEvent as="div" event={event} className="flex-1" />
                  </li>
                ))}
            </ul>
          </li>
        ))}
      </ol>

      <div className="container mt-4 hidden lg:block">
        <table className="w-full table-fixed border-separate border-spacing-2">
          <caption className="sr-only">From the first call to go-live and after, week by week</caption>
          <colgroup>
            <col className="w-24" />
          </colgroup>
          <thead>
            <tr>
              <td />
              {runPhases.map((phase) => (
                <th
                  key={phase.what}
                  scope="col"
                  className="rounded-sm bg-brand px-2 py-3 text-center text-label leading-snug"
                >
                  {phase.when}
                  <br />
                  {phase.what}
                </th>
              ))}
            </tr>
          </thead>
          <tbody data-reveal="stagger">
            {runDays.map((day) => (
              <tr key={day}>
                <th scope="row" className="h-24 rounded-sm bg-brand text-center text-label">
                  {day}
                </th>
                {runPhases.map((phase, index) => {
                  const event = at(index, day);
                  return event ? (
                    <RunEvent key={phase.what} event={event} />
                  ) : (
                    <td key={phase.what} className="h-24 rounded-sm border border-dashed border-paper/10" />
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
