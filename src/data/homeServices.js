/**
 * What we do on Home: one particle object per service (shapes in src/lib/webgl/shapes.js), its
 * name, its button's label (the What we do slider: "See how we build …") and the page it opens
 */
export const homeServices = [
  {
    name: "Websites",
    cta: "See how we build websites",
    shape: "browser",
    href: "/expertise/websites",
  },
  {
    name: "eCommerce",
    cta: "See how we build stores",
    shape: "cart",
    href: "/expertise/ecommerce",
  },
  {
    name: "Software and tools",
    cta: "See how we build software",
    shape: "gear",
    href: "/expertise/software-and-tools",
  },
  {
    name: "Branding and SEO",
    cta: "See how we build brands",
    shape: "megaphone",
    href: "/expertise/branding-marketing-and-seo",
  },
];
