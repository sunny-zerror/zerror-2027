import ExpertiseHero from "@/components/ui/ExpertiseHero";

/**
 * The cart in Home's What we do room, the client logos at its foot (ExpertiseHero): the question
 * clients quietly ask, and Zcom's answer (the website copy, 2026-12-18)
 */
export default function EcommerceHero() {
  return (
    <ExpertiseHero
      name="Custom ecommerce websites on Zcom"
      title={["Does your store actually help", "you sell?"]}
      intro="Zcom does. A store made only for you, a team that runs it, and AI that tells you what to fix next."
    />
  );
}
