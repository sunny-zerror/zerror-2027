import { shareCard } from "@/app/og/card";
import { shareCards } from "@/config/site";

/*
 * /og/<name>: each page's interim share card (shareCards in src/config/site.js), drawn once at build
 * time. A page shows its designed card instead once public/og/<name>.jpg is in and its `image` in
 * siteRoutes reads "/og/<name>.jpg" (siteConfig.ogImage for "default").
 */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(shareCards).map((card) => ({ card }));
}

export async function GET(_request, { params }) {
  const { card } = await params;
  return shareCard(shareCards[card]);
}
