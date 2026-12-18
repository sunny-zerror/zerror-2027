/** The line under the name of the RPSG Lifestyle Media titles and Manifest (the website copy, 2026-12-18) */
const CREDIT = "Design led by Rohit Tiwari. Built by the team behind Zerror.";

/**
 * Selected work on /expertise/websites: the 3D slider, front card first. Covers from
 * zerrorstudios.com, in public/images/websites/work/. `facts` are the two figures under the slider:
 * the ones already shown for these clients on software-and-tools (caseStudies.js); for the rest —
 * no figures until a client signs them off — the year it launched and the industry. `credit`, where
 * there is one, is a small line under the name.
 */
export const websiteWork = [
  {
    title: "Salman Khan Films",
    image: "/images/websites/work/salman-khan-films.jpg",
    alt: "The Salman Khan Films wordmark",
    facts: [
      { value: "2026", label: "Launched" },
      { value: "Film production", label: "Industry" },
    ],
  },
  {
    title: "Disrptve",
    image: "/images/websites/work/disrptve.png",
    alt: "The Disrptve wordmark",
    facts: [
      { value: "2025", label: "Launched" },
      { value: "Marketing agency", label: "Industry" },
    ],
  },
  {
    title: "Studio Akto",
    image: "/images/websites/work/studio-akto.png",
    alt: "A living room designed by Studio Akto",
    facts: [
      { value: "2025", label: "Launched" },
      { value: "Interior design", label: "Industry" },
    ],
  },
  {
    title: "Shivdutt Das Art Foundation",
    image: "/images/websites/work/sdaf.png",
    alt: "The Shivdutt Das Art Foundation logo",
    facts: [
      { value: "2025", label: "Launched" },
      { value: "Art foundation", label: "Industry" },
    ],
  },
  {
    title: "Soulcore",
    image: "/images/websites/work/soulcore.webp",
    alt: "The Soulcore logo: nutrition that heals",
    facts: [
      { value: "2026", label: "Launched" },
      { value: "Health and wellness", label: "Industry" },
    ],
  },
  {
    title: "Hefty Art",
    image: "/images/websites/work/hefty-art.webp",
    alt: "A Hefty Art piece in a carved frame",
    facts: [
      { value: "2022", label: "Launched" },
      { value: "Art studio", label: "Industry" },
    ],
  },
  {
    title: "The Hollywood Reporter India",
    image: "/images/websites/work/thr.webp",
    alt: "The Hollywood Reporter India's site on a tablet",
    credit: CREDIT,
    facts: [
      { value: "3M+", label: "Readers a month" },
      { value: "500+", label: "Editors on the platform" },
    ],
  },
  {
    title: "Esquire India",
    image: "/images/websites/work/esquire.jpg",
    alt: "An Esquire India cover shoot",
    credit: CREDIT,
    facts: [
      { value: "150%", label: "More organic traffic" },
      { value: "+52%", label: "Subscriber growth" },
    ],
  },
  {
    title: "Robb Report India",
    image: "/images/websites/work/robb-report.jpg",
    alt: "A Robb Report India cover",
    credit: CREDIT,
    facts: [
      { value: "1M+", label: "Readers a month" },
      { value: "2x", label: "Faster pages" },
    ],
  },
  {
    title: "Manifest",
    image: "/images/websites/work/manifest.webp",
    alt: "Manifest's site on a tablet",
    credit: CREDIT,
    facts: [
      { value: "200%", label: "More traffic after launch" },
      { value: "0", label: "Minutes of downtime" },
    ],
  },
];
