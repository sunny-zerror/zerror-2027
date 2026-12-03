import WorkSlider from "@/components/ui/WorkSlider";
import { ecommerceWork } from "@/data/ecommerceWork";

/** Brands running on Zcom: the stores we've built (src/data/ecommerceWork.js) on the 3D slider (WorkSlider) */
export default function EcommerceWork() {
  return <WorkSlider title="Brands running on Zcom" work={ecommerceWork} />;
}
