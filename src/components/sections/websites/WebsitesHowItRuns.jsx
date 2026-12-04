import Eyebrow from "@/components/ui/Eyebrow";
import { runDays, runEvents, runPhases } from "@/data/howItRuns";

/**
 * How it usually runs: a week planner — the phases across the top in the brand blue, the days down
 * the side, and in its cell each thing that happens; the rest of the cells dashed and empty. The
 * label top left, the line top right. On phones it scrolls sideways, the days held at the left.
 * See-through on the page's backdrop alone.
 */
export default function WebsitesHowItRuns() {
  const at = (phase, day) => runEvents.find((event) => event.phase === phase && event.day === day);

  return (
    <section data-shape="none" className="relative py-section text-paper">
      <div className="container flex flex-col gap-4 md:flex-row md:items-start md:justify-between md:gap-grid">
        <Eyebrow as="h2" data-reveal="fade">
          How it usually runs
        </Eyebrow>
        <p className="max-w-3xs text-caption text-mist md:text-right">
          Most sites go live in four to six weeks. A guide, not a contract.
        </p>
      </div>

      <div className="container mt-stack no-scrollbar overflow-x-auto md:mt-section">
        <table className="w-full min-w-timeline table-fixed border-separate border-spacing-2">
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
                <th scope="row" className="sticky left-0 h-24 rounded-sm bg-brand text-center text-label">
                  {day}
                </th>
                {runPhases.map((phase, index) => {
                  const event = at(index, day);
                  return event ? (
                    <td
                      key={phase.what}
                      className="h-24 rounded-sm border border-paper/15 bg-paper/5 p-3 align-top text-body"
                    >
                      {event.text}
                    </td>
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
