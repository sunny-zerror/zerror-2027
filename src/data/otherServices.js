/**
 * Other services on the expertise pages: the studio's work, each card drawing its particle shape
 * (src/lib/webgl/shapes.js) over the question its page opens with (shortened for Branding's card).
 * Each page shows the rest, its own left out. `path` is the service's page — the card links there
 * once that page is in siteRoutes (src/config/site.js); until then it isn't a link.
 */
export const otherServices = [
  {
    title: "Websites",
    text: "Would anyone scroll your website just for fun?",
    shape: "browser",
    path: "/expertise/websites",
  },
  {
    title: "eCommerce",
    text: "Does your store actually help you sell?",
    shape: "cart",
    path: "/expertise/ecommerce",
  },
  {
    title: "Software and tools",
    text: "Does your software fit the way you work?",
    shape: "gear",
    path: "/expertise/software-and-tools",
  },
  {
    title: "Branding, marketing and SEO",
    text: "Does AI say your name?",
    shape: "megaphone",
    path: "/expertise/branding-marketing-and-seo",
  },
];
