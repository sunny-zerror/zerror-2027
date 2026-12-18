import { NotFoundHero } from "@/components/sections/not-found";
import { siteConfig } from "@/config/site";
import { createMetadata } from "@/lib/seo";

// Served with a 404 status, which Next.js already marks noindex (robots: null, so there's one tag);
// no canonical or og:url, as it has no address of its own
export const metadata = {
  ...createMetadata({ title: `Page not found | ${siteConfig.name}`, path: null }),
  robots: null,
};

export default function NotFound() {
  return <NotFoundHero />;
}
