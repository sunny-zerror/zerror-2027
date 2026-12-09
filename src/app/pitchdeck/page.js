import {
  PitchdeckCaseStudies,
  PitchdeckClosing,
  PitchdeckDeck,
  PitchdeckOpening,
  PitchdeckStudio,
} from "@/components/sections/pitchdeck";
import JsonLd from "@/components/seo/JsonLd";
import { pageSchema } from "@/lib/schema";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata("/pitchdeck");

export default function PitchdeckPage() {
  return (
    <>
      <JsonLd data={pageSchema("/pitchdeck")} />
      <PitchdeckDeck>
        <PitchdeckOpening />
        <PitchdeckStudio />
        <PitchdeckCaseStudies />
        <PitchdeckClosing />
      </PitchdeckDeck>
    </>
  );
}
