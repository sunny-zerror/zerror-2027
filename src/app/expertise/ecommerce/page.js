import {
  EcommerceHero,
  EcommerceMeetZcom,
  EcommerceOnePlace,
  EcommerceOtherServices,
  EcommerceProblems,
  EcommerceReel,
  EcommerceTestimonials,
  EcommerceWhyZcom,
  EcommerceWork,
} from "@/components/sections/ecommerce";
import JsonLd from "@/components/seo/JsonLd";
import ParticleStage from "@/components/ui/ParticleStage";
import { pageSchema } from "@/lib/schema";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata("/expertise/ecommerce");

export default function EcommercePage() {
  return (
    <>
      <JsonLd data={pageSchema("/expertise/ecommerce")} />
      {/* The hero's backdrop — the cart in particles — is fixed behind the whole page: in the hero (A new foundation) it stands in Home's What we do room (the IGLOO clone's floor, forcefield and ring), the client logos at its foot, and leaves with it through the ice cut to the reel; the three problems, Run your whole store, Why brands choose Zcom and Brands running on Zcom show the backdrop alone, Meet Zcom (white) covers it, the testimonials cover it — and in Other services the cart is back, splitting into the cards' shapes */}
      <ParticleStage shape="cart">
        <EcommerceHero />
        <EcommerceReel />
        <EcommerceProblems />
        <EcommerceMeetZcom />
        <EcommerceOnePlace />
        <EcommerceWhyZcom />
        <EcommerceWork />
        <EcommerceTestimonials />
        <EcommerceOtherServices />
      </ParticleStage>
    </>
  );
}
