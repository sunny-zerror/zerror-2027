import { PrivacyPolicy } from "@/components/sections/privacy";
import JsonLd from "@/components/seo/JsonLd";
import { pageSchema } from "@/lib/schema";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata("/privacy");

export default function PrivacyPage() {
  return (
    <>
      <JsonLd data={pageSchema("/privacy")} />
      <PrivacyPolicy />
    </>
  );
}
