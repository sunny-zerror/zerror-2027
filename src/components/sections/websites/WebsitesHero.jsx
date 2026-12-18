import ExpertiseHero from "@/components/ui/ExpertiseHero";

/**
 * The browser in Home's What we do room, the client logos at its foot (ExpertiseHero): the question
 * clients quietly ask, and our answer (the website copy, 2026-12-18)
 */
export default function WebsitesHero() {
  return (
    <ExpertiseHero
      name="Custom websites with GSAP and Three.js"
      title={["Would anyone scroll your", "website just for fun?"]}
      intro="We build the kind people do."
    />
  );
}
