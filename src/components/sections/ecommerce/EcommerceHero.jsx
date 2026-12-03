import StageHeading from "@/components/ui/StageHeading";

export default function EcommerceHero() {
  return (
    // See-through: the cart and its moving background are the page's stage behind (ParticleStage)
    <section data-shape="center" className="relative min-h-svh">
      {/* Plays first, then leaves the hero to the cart (the line from zerrorstudios.com/expertise/ecommerce) */}
      <StageHeading name="eCommerce" lines={["Stores built to sell.", "And to look like you."]} />
    </section>
  );
}
