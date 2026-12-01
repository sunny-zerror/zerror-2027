import FeatureList from "@/components/ui/FeatureList";
import { whyCustom } from "@/data/whyCustom";

/** Why custom: the list on the left, the gear (SoftwareAndToolsStage) on the right */
export default function SoftwareAndToolsWhyCustom() {
  return (
    <FeatureList
      data-shape="right"
      side="left"
      eyebrow="Why custom"
      title={
        <>
          Software that fits your team, <br className="max-md:hidden" />
          not the other way round.
        </>
      }
      features={whyCustom}
    />
  );
}
