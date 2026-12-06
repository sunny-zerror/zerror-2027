import { WorkViews } from "@/components/sections/work";
import JsonLd from "@/components/seo/JsonLd";
import { pageSchema } from "@/lib/schema";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata("/work");

export default function WorkPage() {
  return (
    <>
      <JsonLd data={pageSchema("/work")} />
      <WorkViews />
    </>
  );
}
