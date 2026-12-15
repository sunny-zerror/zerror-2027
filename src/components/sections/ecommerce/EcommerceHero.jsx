import ExpertiseHero from "@/components/ui/ExpertiseHero";

/** A new foundation for your store: the cart in Home's What we do room, the client logos at its foot (ExpertiseHero) */
export default function EcommerceHero() {
  return (
    <ExpertiseHero
      name="eCommerce"
      title={["A new foundation", "for your store."]}
      intro="Zcom is our AI commerce platform, built by the team behind 250+ websites."
    />
  );
}
