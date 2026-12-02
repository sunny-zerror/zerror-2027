import SampleDashboard from "./sample-dashboard/SampleDashboard";

/**
 * See one in action: the kind of software we build, as a sample to click around in — Minutes, a
 * meeting notetaker (sample-dashboard/). The heading top left, the hint top right, the window
 * below; on phones a 9:16 phone screen. See-through from md up, like its neighbours: the gear
 * (ParticleStage) glides in small behind the window and goes, leaving the backdrop alone.
 */
export default function SoftwareAndToolsInAction() {
  return (
    <section
      data-shape="behind"
      className="relative flex flex-col gap-grid bg-night/85 py-section text-paper md:min-h-svh md:bg-transparent md:py-header"
    >
      <div className="container flex items-start justify-between gap-grid">
        <h2 className="h4 secondary-font" data-heading-effect>
          See one in <br />
          action
        </h2>
        <p className="text-right text-caption text-mist">
          A sample dashboard. <br />
          Click around.
        </p>
      </div>

      <div className="container flex grow items-center" data-reveal>
        <SampleDashboard />
      </div>
    </section>
  );
}
