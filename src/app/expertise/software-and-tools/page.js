import {
  SoftwareAndToolsClients,
  SoftwareAndToolsHero,
  SoftwareAndToolsInAction,
  SoftwareAndToolsOtherServices,
  SoftwareAndToolsReel,
  SoftwareAndToolsTestimonials,
  SoftwareAndToolsWhyCustom,
  SoftwareAndToolsWork,
} from "@/components/sections/software-and-tools";
import JsonLd from "@/components/seo/JsonLd";
import ParticleStage from "@/components/ui/ParticleStage";
import { pageSchema } from "@/lib/schema";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata("/expertise/software-and-tools");

export default function SoftwareAndToolsPage() {
  return (
    <>
      <JsonLd data={pageSchema("/expertise/software-and-tools")} />
      {/* The hero's backdrop is fixed behind the whole page: the clients, reel and work slide over it, the footer shows it */}
      <ParticleStage>
        <SoftwareAndToolsHero />
        <SoftwareAndToolsClients />
        <SoftwareAndToolsReel />
        <SoftwareAndToolsWork />
        <SoftwareAndToolsWhyCustom />
        <SoftwareAndToolsInAction />
      </ParticleStage>
      {/* These cover the backdrop (it pauses while they fill the screen), until the footer shows it again */}
      <SoftwareAndToolsTestimonials />
      <SoftwareAndToolsOtherServices />
    </>
  );
}
