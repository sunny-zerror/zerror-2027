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
      {/* The hero's backdrop — the browser in particles — is fixed behind the whole page: in the hero it stands on Home's What we do stage (stone dais and terraces, strips of light), the client logos at its foot, and zooms out and fades into the night as the hero goes on to the reel; Six things and the testimonials (once there's an approved quote) cover it, Selected work and the footer show it alone, How we build with the browser beside its lists, How it usually runs over the backdrop alone — and Other services (black) covers it, each card forming its own shape */}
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
