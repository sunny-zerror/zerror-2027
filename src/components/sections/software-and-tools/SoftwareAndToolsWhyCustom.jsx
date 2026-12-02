import FeatureList from "@/components/ui/FeatureList";
import { howItIsBuilt } from "@/data/howItIsBuilt";
import { whyCustom } from "@/data/whyCustom";

/**
 * Why custom and How it is built, one section in two screen-tall parts: first the list on the left,
 * the gear (ParticleStage) on the right; then the gear glides over to the left and the
 * list sits on the right
 */
export default function SoftwareAndToolsWhyCustom() {
  return (
    <FeatureList
      parts={[
        {
          "data-shape": "right",
          side: "left",
          eyebrow: "Why custom",
          title: (
            <>
              Software that fits your team, <br className="max-md:hidden" />
              not the other way round.
            </>
          ),
          features: whyCustom,
        },
        {
          "data-shape": "left",
          side: "right",
          eyebrow: "How it is built",
          title: (
            <>
              Chosen to last. <br />
              Not to impress.
            </>
          ),
          intro:
            "Your content lives in one place and reaches every screen. Your team logs in to what they need, and it keeps up on your busiest day.",
          features: howItIsBuilt,
        },
      ]}
    />
  );
}
