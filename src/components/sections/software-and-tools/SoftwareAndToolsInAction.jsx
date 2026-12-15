import SampleDashboard from "./sample-dashboard/SampleDashboard";
import ScrambleReveal from "@/components/ui/ScrambleReveal";

/**
 * See one in action: the kind of software we build, as a sample to click around in — Minutes, a
 * meeting notetaker (sample-dashboard/). The heading and its line centred in half a screen, the
 * window below; on phones a 9:16 phone screen. See-through from md up, like its neighbours: as it
 * scrolls in, the gear (ParticleStage) slides out past the left edge it sat by, leaving the backdrop
 * alone.
 */
export default function SoftwareAndToolsInAction() {
  return (
    <section
      data-shape="behind"
      className="relative flex flex-col gap-grid bg-night/85 pb-section text-paper md:min-h-svh md:bg-transparent md:pb-header"
    >
      <div className="container flex flex-col items-center justify-center py-section text-center">
        <h2 className="h2 secondary-font">
          <ScrambleReveal lines={["See one in action"]} />
        </h2>
        <p className="mt-4 max-w-xl text-body-lg text-mist">
          A sample dashboard of the kind of software we build — a meeting notetaker. Click around.
        </p>
      </div>

      <div className="container flex grow items-center" data-reveal>
        <SampleDashboard />
      </div>
    </section>
  );
}
