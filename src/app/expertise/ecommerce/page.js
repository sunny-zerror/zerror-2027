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
      {/* The hero's backdrop — the cart in particles — is fixed behind the whole page: in the hero it stands on Home's What we do stage (stone dais and terraces, strips of light), the client logos at its foot, and zooms out and fades into the night as the hero goes on to the reel; the three problems, Run your whole store, Why brands choose Zcom and Brands running on Zcom show the backdrop alone, Meet Zcom (white) covers it, the testimonials (once there's an approved quote) cover it — and Other services (black) covers it, each card forming its own shape */}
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
