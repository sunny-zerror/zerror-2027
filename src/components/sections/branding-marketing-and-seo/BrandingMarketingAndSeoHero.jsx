import ExpertiseHero from "@/components/ui/ExpertiseHero";

/**
 * The megaphone in Home's What we do room, the client logos at its foot (ExpertiseHero): the question
 * clients quietly ask, and our answer (the website copy, 2026-12-18)
 */
export default function BrandingMarketingAndSeoHero() {
  return (
    <ExpertiseHero
      name="Branding, social media, SEO and AI search"
      title={["Ask an AI who's best at what", "you do. Does it say your name?"]}
      intro="Let's make sure it does."
    />
  );
}
