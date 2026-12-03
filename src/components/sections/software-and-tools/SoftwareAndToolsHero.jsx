import StageHeading from "@/components/ui/StageHeading";

export default function SoftwareAndToolsHero() {
  return (
    // See-through: the gear and its moving background are the page's stage behind (ParticleStage)
    <section data-shape="center" className="relative min-h-svh">
      {/* Plays first, then leaves the hero to the gear (the line from zerrorstudios.com/expertise/software-and-tools) */}
      <StageHeading name="Software and tools" lines={["Built around", "how you work."]} />
    </section>
  );
}
