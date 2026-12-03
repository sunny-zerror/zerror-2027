import {
  BrandingMarketingAndSeoClients,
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
      {/* The hero's backdrop — the megaphone in particles — is fixed behind the whole page: it stays on behind the clients and reel, Five disciplines and the footer show it alone, How a month runs and the testimonials cover it — and in Other services the megaphone splits into the cards' shapes */}
      <ParticleStage shape="megaphone">
        <BrandingMarketingAndSeoHero />
        <BrandingMarketingAndSeoClients />
        <BrandingMarketingAndSeoReel />
        <BrandingMarketingAndSeoDisciplines />
        <BrandingMarketingAndSeoHowAMonthRuns />
        <BrandingMarketingAndSeoTestimonials />
        <BrandingMarketingAndSeoOtherServices />
      </ParticleStage>
    </>
  );
}
