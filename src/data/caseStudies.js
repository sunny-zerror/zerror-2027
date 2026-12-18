/** The line under the name of these four titles, designed under Rohit's lead (the website copy, 2026-12-18) */
const CREDIT = "Design led by Rohit Tiwari. Built by the team behind Zerror.";

/**
 * Selected work on the software-and-tools page: our own platform first (Zcom — no stats; the website
 * copy, 2026-12-18), then the publishing platforms built for RPSG Lifestyle Media and Manifest.
 * Covers in public/images/software-and-tools/case-studies/. `credit` is a small line under the name;
 * the stats stay as they are.
 */
export const caseStudies = [
  {
    title: "Zcom",
    summary:
      "Our own commerce platform: storefronts, a merchant dashboard and AI that answers questions about sales. Live with real brands today.",
    image: "/images/software-and-tools/case-studies/zcom.jpg",
    alt: "Zcom's merchant dashboard: a store's sales over the last 30 days, its top products and the Ask Zcom AI bar",
  },
  {
    title: "The Hollywood Reporter India",
    summary:
      "The flagship title on one custom platform we built for RPSG Lifestyle Media, shared with Esquire India and Robb Report India.",
    stats: [
      { value: "3M+", label: "Readers a month" },
      { value: "500+", label: "Editors on the platform" },
      { value: "+45%", label: "Reader retention" },
    ],
    image: "/images/software-and-tools/case-studies/thr.jpg",
    alt: "The Hollywood Reporter India magazine cover",
    credit: CREDIT,
  },
  {
    title: "Manifest Life",
    summary: "Five years of content moved off WordPress onto a custom CMS, with zero downtime.",
    stats: [
      { value: "200%", label: "More traffic after launch" },
      { value: "0", label: "Minutes of downtime" },
      { value: "+38%", label: "Returning readers" },
    ],
    image: "/images/software-and-tools/case-studies/manifest.jpg",
    alt: "Manifest Life magazine cover",
    credit: CREDIT,
  },
  {
    title: "Robb Report India",
    summary:
      "Luxury, travel and watches, published on the RPSG Lifestyle Media platform with a frontend made to feel premium.",
    stats: [
      { value: "1M+", label: "Readers a month" },
      { value: "2x", label: "Faster pages" },
      { value: "+40%", label: "Time on page" },
    ],
    image: "/images/software-and-tools/case-studies/robbreport.jpg",
    alt: "Robb Report India digital cover",
    credit: CREDIT,
  },
  {
    title: "Esquire India",
    summary: "Style, culture and long reads, published on the same platform and set up for search from day one.",
    stats: [
      { value: "150%", label: "More organic traffic" },
      { value: "+52%", label: "Subscriber growth" },
      { value: "+35%", label: "Reader retention" },
    ],
    image: "/images/software-and-tools/case-studies/esquire.jpg",
    alt: "Esquire India magazine cover",
    credit: CREDIT,
  },
];
