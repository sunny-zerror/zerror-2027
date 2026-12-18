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
      {/* The hero's backdrop — the gear in particles — is fixed behind the whole page: in the hero it stands on Home's What we do stage (stone dais and terraces, strips of light), the client logos at its foot, and zooms out and fades into the night as the hero goes on to the reel; the reel shows the backdrop alone, the work and the testimonials (once there's an approved quote) cover it, the footer shows it — and Other services (black) covers it, each card forming its own shape */}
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
