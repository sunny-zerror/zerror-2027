import {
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
      {/* The hero's backdrop — the gear in particles — is fixed behind the whole page: in the hero it stands in Home's What we do room (the IGLOO clone's floor, forcefield and ring), the client logos at its foot, and leaves with it through the ice cut to the reel; the reel shows the backdrop alone, the work and the testimonials cover it, the footer shows it — and in Other services the gear splits into the cards' shapes */}
      <ParticleStage>
        <SoftwareAndToolsHero />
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
