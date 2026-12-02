import FeatureList from "@/components/ui/FeatureList";
import { oneTeam, searchReady } from "@/data/howWeBuild";

/**
 * How we build, one section in two screen-tall parts: first the browser (ParticleStage) on the
 * left and the list on the right; then the browser glides over to the right and the list sits on
 * the left. The second part carries on under the first one's eyebrow.
 */
export default function WebsitesHowWeBuild() {
  return (
    <FeatureList
      parts={[
        {
          "data-shape": "left",
          side: "right",
          eyebrow: "How we build",
          title: (
            <>
              No handover. <br />
              No lost detail.
            </>
          ),
          features: oneTeam,
        },
        {
          "data-shape": "right",
          side: "left",
          title: (
            <>
              Found on Google. <br />
              Quoted by AI.
            </>
          ),
          features: searchReady,
        },
      ]}
    />
  );
}
