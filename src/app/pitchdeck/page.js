import {
  PitchdeckCapabilities,
  PitchdeckContact,
  PitchdeckCover,
  PitchdeckDeck,
  PitchdeckStudio,
  PitchdeckWork,
} from "@/components/sections/pitchdeck";
import { createPageMetadata } from "@/lib/seo";

// noindex, nofollow and no JSON-LD: the SEO plan keeps the deck out of search (siteRoutes)
export const metadata = createPageMetadata("/pitchdeck");

export default function PitchdeckPage() {
  return (
    <PitchdeckDeck>
      <PitchdeckCover />
      <PitchdeckStudio />
      <PitchdeckCapabilities />
      <PitchdeckWork />
      <PitchdeckContact />
    </PitchdeckDeck>
  );
}
