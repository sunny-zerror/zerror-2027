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
      {/* The hero's backdrop is fixed behind the whole page: it stays on behind the clients and reel, the work and the testimonials cover it, the footer shows it — and in Other services the gear splits into the cards' shapes */}
      <ParticleStage>
        <SoftwareAndToolsHero />
        <SoftwareAndToolsClients />
        <SoftwareAndToolsReel />
        <SoftwareAndToolsWork />
        <SoftwareAndToolsWhyCustom />
        <SoftwareAndToolsInAction />
        <SoftwareAndToolsTestimonials />
        <SoftwareAndToolsOtherServices />
      </ParticleStage>
    </>
  );
}
