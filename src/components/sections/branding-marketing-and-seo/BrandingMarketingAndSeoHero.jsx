import StageHeading from "@/components/ui/StageHeading";

export default function BrandingMarketingAndSeoHero() {
  return (
    // See-through: the megaphone and its moving background are the page's stage behind (ParticleStage)
    <section data-shape="center" className="relative min-h-svh">
      {/* Plays first, then leaves the hero to the megaphone (the line from zerrorstudios.com/expertise/branding-marketing-and-seo) */}
      <StageHeading name="Branding, marketing and SEO" lines={["Be found.", "Be remembered."]} />
    </section>
  );
}
