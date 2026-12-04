import { HomeClients, HomeClosing, HomeHero, HomeWhatWeDo } from "@/components/sections/home";
import JsonLd from "@/components/seo/JsonLd";
import { pageSchema } from "@/lib/schema";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata("/");

export default function HomePage() {
  return (
    <>
      <JsonLd data={pageSchema("/")} />
      <HomeHero />
      <HomeWhatWeDo />
      <HomeClients />
      <HomeClosing />
    </>
  );
}
