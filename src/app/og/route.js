import { shareCard } from "@/app/og/card";
import { shareCards } from "@/config/site";

/*
 * /og: the default share card, as /og/default — kept at the address the site's pages used before
 * the per-page cards (src/app/og/[card]), for links that still point here.
 */
export const dynamic = "force-static";

export function GET() {
  return shareCard(shareCards.default);
}
