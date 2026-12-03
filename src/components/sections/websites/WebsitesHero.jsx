import StageHeading from "@/components/ui/StageHeading";

export default function WebsitesHero() {
  return (
    // See-through: the browser and its moving background are the page's stage behind (ParticleStage)
    <section data-shape="center" className="relative min-h-svh">
      {/* Plays first, then leaves the hero to the browser (the line from zerrorstudios.com/expertise/websites) */}
      <StageHeading name="Websites" lines={["Moves like a story.", "Loads like nothing."]} />
    </section>
  );
}
