import FeatureList from "@/components/ui/FeatureList";
import { howItIsBuilt } from "@/data/howItIsBuilt";

/** How it is built: the gear (SoftwareAndToolsStage) on the left, the list on the right */
export default function SoftwareAndToolsHowItIsBuilt() {
  return (
    <FeatureList
      data-shape="left"
      side="right"
      eyebrow="How it is built"
      title={
        <>
          Chosen to last. <br />
          Not to impress.
        </>
      }
      intro="Your content lives in one place and reaches every screen. Your team logs in to what they need, and it keeps up on your busiest day."
      features={howItIsBuilt}
    />
  );
}
