/**
 * What we do on Home: one particle object per service (shapes in src/lib/webgl/shapes.js), its
 * name, two lines on it — the live site's What We Do words, shortened — and the page its button opens
 */
export const homeServices = [
  {
    name: "Websites",
    description:
      "Designed and built as one, by the same team. Every site set up for Google and AI search before go-live.",
    shape: "browser",
    href: "/expertise/websites",
  },
  {
    name: "eCommerce",
    description:
      "Stores that sell like the brand, not like a theme. Custom Shopify builds or Zcom, our own commerce platform.",
    shape: "cart",
    href: "/expertise/ecommerce",
  },
  {
    name: "Software and tools",
    description: "Built around how your team already works. A custom CMS, dashboard or internal tool.",
    shape: "gear",
    href: "/expertise/software-and-tools",
  },
  {
    name: "Branding and SEO",
    description: "Seen, found, remembered. A full identity, then social, campaigns and SEO, run every month.",
    shape: "megaphone",
    href: "/expertise/branding-marketing-and-seo",
  },
];
