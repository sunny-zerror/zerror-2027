import { NotFoundHero } from "@/components/sections/not-found";
import { createMetadata } from "@/lib/seo";

export const metadata = createMetadata({ title: "Page not found", noIndex: true });

export default function NotFound() {
  return <NotFoundHero />;
}
