import {
  WebsitesClients,
  WebsitesHero,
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
      {/* The hero's backdrop — the browser in particles — is fixed behind the whole page: the clients, reel and six things slide over it; Selected work and the footer show it alone, How we build with the browser beside its lists */}
      <ParticleStage shape="browser">
        <WebsitesHero />
        <WebsitesClients />
        <WebsitesReel />
        <WebsitesSixThings />
        <WebsitesWork />
        <WebsitesHowWeBuild />
      </ParticleStage>
      {/* These cover the backdrop (it pauses while they fill the screen), until the footer shows it again */}
      <WebsitesTestimonials />
      <WebsitesOtherServices />
    </>
  );
}
