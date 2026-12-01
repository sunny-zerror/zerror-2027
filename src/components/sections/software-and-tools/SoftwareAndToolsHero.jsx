export default function SoftwareAndToolsHero() {
  return (
    // See-through: the gear and its moving background are the page's stage behind (SoftwareAndToolsStage)
    <section data-shape="center" className="relative min-h-svh">
      {/* The page's heading for screen readers and search — on screen, the hero is only the gear */}
      <h1 className="sr-only">Software and tools</h1>

      {/* The blue haze fades out to night at the bottom, so the clients and reel below carry on from it */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-b from-transparent to-night"
      />
    </section>
  );
}
