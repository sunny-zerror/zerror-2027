import {
  SoftwareAndToolsClients,
  SoftwareAndToolsHero,
  SoftwareAndToolsHowItIsBuilt,
  SoftwareAndToolsReel,
  SoftwareAndToolsStage,
  SoftwareAndToolsWhyCustom,
  SoftwareAndToolsWork,
} from "@/components/sections/software-and-tools";
import JsonLd from "@/components/seo/JsonLd";
import { pageSchema } from "@/lib/schema";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata("/expertise/software-and-tools");

export default function SoftwareAndToolsPage() {
  return (
    <>
      <JsonLd data={pageSchema("/expertise/software-and-tools")} />
      {/* The gear stays behind all of these: the clients, reel and work slide over it */}
      <SoftwareAndToolsStage>
        <SoftwareAndToolsHero />
        <SoftwareAndToolsClients />
        <SoftwareAndToolsReel />
        <SoftwareAndToolsWork />
        <SoftwareAndToolsWhyCustom />
        <SoftwareAndToolsHowItIsBuilt />
      </SoftwareAndToolsStage>
    </>
  );
}
