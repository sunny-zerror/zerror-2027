import {
  WebsitesHero,
  WebsitesHowItRuns,
  WebsitesHowWeBuild,
  WebsitesOtherServices,
  WebsitesReel,
  WebsitesSixThings,
  WebsitesTestimonials,
  WebsitesWork,
} from "@/components/sections/websites";
import JsonLd from "@/components/seo/JsonLd";
import ParticleStage from "@/components/ui/ParticleStage";
import { pageSchema } from "@/lib/schema";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata("/expertise/websites");

export default function WebsitesPage() {
  return (
    <>
      <JsonLd data={pageSchema("/expertise/websites")} />
      {/* The hero's backdrop — the browser in particles — is fixed behind the whole page: in the hero it stands in Home's What we do room (the IGLOO clone's floor, forcefield and ring), the client logos at its foot, and leaves with it through the ice cut to the reel; Six things and the testimonials cover it, Selected work and the footer show it alone, How we build with the browser beside its lists, How it usually runs over the backdrop alone — and in Other services the browser splits into the cards' shapes */}
      <ParticleStage shape="browser">
        <WebsitesHero />
        <WebsitesReel />
        <WebsitesSixThings />
        <WebsitesWork />
        <WebsitesHowWeBuild />
        <WebsitesHowItRuns />
        <WebsitesTestimonials />
        <WebsitesOtherServices />
      </ParticleStage>
    </>
  );
}
