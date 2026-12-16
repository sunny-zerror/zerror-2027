import SampleDashboard from "./sample-dashboard/SampleDashboard";
import ScrambleReveal from "@/components/ui/ScrambleReveal";

/**
 * See one in action: the kind of software we build, as a sample to click around in — Minutes, a
 * meeting notetaker (sample-dashboard/); on phones a 9:16 phone screen. The heading and its line
 * centred in a screen of their own, held there (position: sticky) while the window scrolls up over
 * them — as eCommerce's Run your whole store (the user, 2026-12-16). Plain CSS, no scroll script.
 * See-through from md up, like its neighbours: as it scrolls in, the gear (ParticleStage) slides out
 * past the left edge it sat by, leaving the backdrop alone.
 */
export default function SoftwareAndToolsInAction() {
  return (
    <section data-shape="behind" className="relative bg-night/85 pb-section text-paper md:bg-transparent md:pb-header">
      <div className="sticky top-0 container flex h-svh flex-col items-center justify-center text-center">
        <h2 className="h2 secondary-font">
          <ScrambleReveal lines={["See one in action"]} />
        </h2>
        <p className="mt-4 max-w-xl text-body-lg text-mist">
          A sample dashboard of the kind of software we build — a meeting notetaker. Click around.
        </p>
      </div>

      {/* Over the held words as it scrolls up */}
      <div className="relative z-10 container" data-reveal>
        <SampleDashboard />
      </div>
    </section>
  );
}
