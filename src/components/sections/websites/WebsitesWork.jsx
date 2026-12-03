import WorkSlider from "@/components/ui/WorkSlider";
import { websiteWork } from "@/data/websiteWork";

/** Selected work: the websites we've built (src/data/websiteWork.js) on the 3D slider (WorkSlider) */
export default function WebsitesWork() {
  return <WorkSlider title="Selected work" work={websiteWork} />;
}
