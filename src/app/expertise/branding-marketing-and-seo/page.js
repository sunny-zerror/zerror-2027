import {
  BrandingMarketingAndSeoDisciplines,
  BrandingMarketingAndSeoHero,
  BrandingMarketingAndSeoHowAMonthRuns,
  BrandingMarketingAndSeoOtherServices,
  BrandingMarketingAndSeoReel,
  BrandingMarketingAndSeoTestimonials,
} from "@/components/sections/branding-marketing-and-seo";
import JsonLd from "@/components/seo/JsonLd";
import ParticleStage from "@/components/ui/ParticleStage";
import { pageSchema } from "@/lib/schema";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata("/expertise/branding-marketing-and-seo");

export default function BrandingMarketingAndSeoPage() {
  return (
    <>
      <JsonLd data={pageSchema("/expertise/branding-marketing-and-seo")} />
      {/* The hero's backdrop — the megaphone in particles — is fixed behind the whole page: in the hero it stands on Home's What we do stage (stone dais and terraces, strips of light), the client logos at its foot, and zooms out and fades into the night as the hero goes on to the reel; the reel shows the backdrop alone, Five disciplines and the footer show it alone, How a month runs and the testimonials (once there's an approved quote) cover it — and Other services (black) covers it, each card forming its own shape */}
      <ParticleStage shape="megaphone">
        <BrandingMarketingAndSeoHero />
        <BrandingMarketingAndSeoReel />
        <BrandingMarketingAndSeoDisciplines />
        <BrandingMarketingAndSeoHowAMonthRuns />
        <BrandingMarketingAndSeoTestimonials />
        <BrandingMarketingAndSeoOtherServices />
      </ParticleStage>
    </>
  );
}
