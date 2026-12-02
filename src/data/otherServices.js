/**
 * Other services on the expertise pages: the studio's work, each card drawing its particle shape
 * (src/lib/webgl/shapes.js). Each page shows the rest, its own left out. `path` is the service's
 * page — the card links there once that page is in siteRoutes (src/config/site.js); until then it
 * isn't a link.
 */
export const otherServices = [
  {
    title: "Websites",
    text: "Moves like a story. Loads like nothing.",
    shape: "browser",
    path: "/expertise/websites",
  },
  {
    title: "eCommerce",
    text: "A store that looks like no one else's.",
    shape: "cart",
    path: "/expertise/ecommerce",
  },
  {
    title: "Software and tools",
    text: "Built around how you work.",
    shape: "gear",
    path: "/expertise/software-and-tools",
  },
  {
    title: "Branding, marketing and SEO",
    text: "Be found. Be remembered.",
    shape: "megaphone",
    path: "/expertise/branding-marketing-and-seo",
  },
];
