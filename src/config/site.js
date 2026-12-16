/*
 * site.js — the one file to edit for a new brand.
 *
 * Everything here feeds the whole site: page titles and descriptions, social cards, the
 * JSON-LD structured data Google and AI assistants read about the brand, sitemap.xml,
 * robots.txt, llms.txt, the web manifest, the generated favicon and OG image, the header
 * and footer menus, and every contact detail shown on the pages.
 *
 * Empty values are fine: they're left out of the markup and hidden on the live site
 * (in development they show as a dashed "add this" hint).
 */

// Production URL: NEXT_PUBLIC_SITE_URL, else the Vercel production domain, else local dev
const vercelUrl = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || (vercelUrl ? `https://${vercelUrl}` : "http://localhost:3000");

export const siteConfig = {
  // ---------- Brand ---------------------------------------------------------------
  name: "Zerror Studios",
  /** Registered company name, when it differs from the brand name */
  legalName: "Zerror Studios",
  /** Other names people search for — short forms, old names, "Brand Studio" — so Google ties them to this site */
  alternateNames: ["Zerror", "Zerror Studio"],
  tagline: "Design and tech partner, Mumbai",
  /**
   * ~150 characters: what the brand is, what it offers, where. The default meta description,
   * social card text and schema description.
   */
  description:
    "A design and tech studio in Mumbai since 2022: websites, online stores, custom software and branding, designed, built and launched by one team.",
  /**
   * The answer you want Google's AI Overview (or ChatGPT) to give for "what is <brand>":
   * who, what, for whom, where, since when. Plain facts, 2–4 sentences, no slogans.
   * Shown on the home and about pages and in llms.txt.
   */
  summary:
    "Zerror Studios is a design and technology studio founded in Mumbai in 2022. One team designs, builds, launches and markets websites, online stores (including Zcom, its own commerce platform), custom software and brands, for publishers, film houses, fashion labels and founders. It has worked with more than 100 clients and built over 200 websites and products.",

  url: siteUrl,
  locale: "en_IN", // Open Graph locale
  language: "en-IN", // <html lang> and schema inLanguage

  // ---------- Assets --------------------------------------------------------------
  /** Footer and the logo Google shows in the brand's knowledge panel */
  logo: "/logo.svg",
  /** White version, for dark backgrounds: the header menu */
  logoLight: "/logo.svg",
  /** The pitch deck as a PDF (a file in public/), offered under the overview at the end of /pitchdeck; empty hides the link */
  pitchDeckPdf: "/pdf/zerror-studios-business-deck.pdf",
  /** 1200×630 social card. "/og" is drawn from this file (src/app/og/route.js); a designed one: public/og.jpg → "/og.jpg" */
  ogImage: "/og",
  /** For the generated favicon, apple icon and social card, and the browser bar — match globals.css */
  colors: {
    background: "#ffffff", // --color-paper
    foreground: "#111111", // --color-ink
    brand: "#0011d0", // --color-brand
  },

  // ---------- SEO -----------------------------------------------------------------
  keywords: [
    "Zerror Studios",
    "design studio Mumbai",
    "website design and development",
    "Next.js development",
    "Shopify development",
    "Zcom",
    "custom software",
    "branding agency Mumbai",
  ],
  /** "@handle" for X / Twitter cards */
  twitterHandle: "",

  // ---------- Entity: what search engines and AI assistants learn about the brand ----
  entity: {
    /**
     * schema.org type:
     *   "Organization"        a company or brand
     *   "LocalBusiness"       a place customers visit — or a subtype: "ProfessionalService",
     *                         "Restaurant", "Store", "HealthAndBeautyBusiness", "RealEstateAgent"…
     *   "OnlineStore"         sells online
     *   "Person"              a personal portfolio (name = the person)
     */
    type: "Organization",
    /** Person: their role, e.g. "Product designer" */
    jobTitle: "",
    /** Person: where they work — ties the person to the company in Google's eyes */
    worksFor: { name: "", url: "" },
    /** A photo for the brand — Person: a portrait; LocalBusiness: the storefront. e.g. "/images/about/portrait.jpg" */
    image: "",
    foundingDate: "2022", // "2021" or "2021-04-15"
    /** [{ name: "Jane Doe", jobTitle: "Founder", sameAs: ["https://www.linkedin.com/in/…"] }] */
    founders: [{ name: "Rohit Tiwari", jobTitle: "Founder & CEO" }],
    areaServed: ["Worldwide"], // ["Mumbai", "India"] or ["Worldwide"]
    /** Topics the brand is an authority on: ["Interior design", "Residential architecture"] */
    knowsAbout: [
      "Website design and development",
      "eCommerce",
      "Shopify",
      "Custom software",
      "Headless CMS",
      "Branding",
      "Digital marketing",
      "SEO",
    ],
    // LocalBusiness only
    priceRange: "", // "₹₹"
    openingHours: [], // ["Mo-Fr 10:00-19:00", "Sa 10:00-14:00"]
    geo: { latitude: "", longitude: "" },
    /**
     * Other profiles of the same brand: Google Business Profile, Wikipedia, Wikidata,
     * Crunchbase, Behance… (the social links below are added automatically)
     */
    sameAs: [],
  },

  // ---------- Contact -------------------------------------------------------------
  contact: {
    email: "admin@zerrorstudios.com",
    phone: "", // international format: "+91 98765 43210"
    whatsapp: "", // digits with country code: "919876543210"
    hours: "", // "Mon–Sat, 10:00–19:00 IST"
  },
  /** The studio's own time zone (IANA): the contact page's call times when the visitor's own can't be read */
  timeZone: "Asia/Kolkata",
  address: {
    street: "",
    city: "Mumbai",
    state: "Maharashtra",
    postalCode: "",
    country: "IN", // ISO code
  },
  /** Google Maps link to the address */
  mapUrl: "",

  socials: {
    instagram: "https://www.instagram.com/wearezerrorians/",
    linkedin: "https://in.linkedin.com/company/zerror-studios-mumbai",
    facebook: "",
    x: "",
    youtube: "",
    behance: "",
    dribbble: "",
    pinterest: "",
    github: "",
  },

  // ---------- Header menu ---------------------------------------------------------
  /** The buttons under the menu links; empty hides a button */
  menuActions: {
    /** "Pitch deck": a page, or a file in public/ (opens in a new tab) */
    pitchDeck: "/pitchdeck",
    /** "Start a project": the contact page with its brief picked */
    startProject: "/contact?type=project",
    /** "Schedule a call" (and Other services' "Book a call"): the contact page with its call picked */
    bookCall: "/contact?type=call",
    /**
     * The Cal.com event the contact page's "Schedule a call" books, "username/event-type": the call's length, the open hours
     * and the video link are all set in Cal.com (src/lib/booking.js reads them from there)
     */
    calLink: "zerror-studios-0hosjx/schedule-a-call",
  },
};

/**
 * Every page of the site. Drives each page's <title> and meta description (createPageMetadata),
 * sitemap.xml, llms.txt, breadcrumbs and — through `nav` / `legal` — the menus.
 *
 * Add a page: add it here, then create src/app/<path>/page.js and src/components/sections/<page>/.
 *   schemaType  WebPage type for structured data: "AboutPage", "ContactPage", "CollectionPage"…
 *   nav         true: listed in the header menu and the footer, in this order
 *               "Group": listed under that group instead, which opens in the header menu
 *   legal       listed in the footer's bottom bar (privacy, terms)
 *   noIndex     kept out of search results and the sitemap
 */
export const siteRoutes = [
  {
    path: "/",
    label: "Home",
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
    priority: 1,
    changeFrequency: "weekly",
    nav: true,
  },
  {
    path: "/work",
    label: "Work",
    title: "Work",
    description: "Brands we've built, from RPSG Lifestyle Media and Salman Khan Films to founders on day one.",
    priority: 0.8,
    changeFrequency: "monthly",
    schemaType: "CollectionPage",
    nav: true,
  },
  {
    path: "/about",
    label: "About",
    title: "About",
    description: `About ${siteConfig.name}: a studio for brands that refuse to look average, what we stand for and the people behind it.`,
    priority: 0.8,
    changeFrequency: "monthly",
    schemaType: "AboutPage",
    nav: true,
  },
  {
    path: "/expertise/websites",
    label: "Websites",
    title: "Websites",
    description:
      "Custom websites designed and built by one team. GSAP and scroll-led motion, Next.js, and SEO and AI search built in.",
    priority: 0.7,
    changeFrequency: "monthly",
    nav: "What we do",
  },
  {
    path: "/expertise/ecommerce",
    label: "eCommerce",
    title: "eCommerce",
    description:
      "Stores built to sell, and to look like you, on Zcom: our AI commerce platform, built by the team behind 250+ websites.",
    priority: 0.7,
    changeFrequency: "monthly",
    nav: "What we do",
  },
  {
    path: "/expertise/software-and-tools",
    label: "Software and tools",
    title: "Software and Tools",
    description: `The software and tools ${siteConfig.name} builds — shaped around how you work.`,
    priority: 0.7,
    changeFrequency: "monthly",
    nav: "What we do",
  },

  {
    path: "/expertise/branding-marketing-and-seo",
    label: "Branding, marketing and SEO",
    title: "Branding, Marketing and SEO",
    description:
      "Brand identity, social media, campaigns, and SEO and AI search, run month to month by the studio that builds your website.",
    priority: 0.7,
    changeFrequency: "monthly",
    nav: "What we do",
  },
  {
    path: "/pitchdeck",
    label: "Pitch deck",
    title: "Pitch deck",
    description: `The ${siteConfig.name} pitch deck: who the studio is, what it does and the work it has shipped, slide by slide.`,
    priority: 0.6,
    changeFrequency: "monthly",
    // Its copy is dummy text for now (src/data/pitchDeck.js): out of search results until the real words are in
    noIndex: true,
  },
  {
    path: "/contact",
    label: "Contact",
    title: "Contact",
    description: `Start a project with ${siteConfig.name}, what you need and a rough budget, or book a video call with the team at a day and a time that suit you.`,
    priority: 0.7,
    changeFrequency: "yearly",
    schemaType: "ContactPage",
    nav: true,
  },
  {
    path: "/privacy",
    label: "Privacy policy",
    title: "Privacy policy",
    description: `How ${siteConfig.name} collects, uses and protects personal information on zerrorstudios.com.`,
    priority: 0.2,
    changeFrequency: "yearly",
    legal: true,
  },
];

/** Never crawled (robots.txt) */
export const privatePaths = ["/api/"];

const toLink = ({ label, path }) => ({ label, href: path });

/** Routes with `nav: true` as links; those with `nav: "Group"` gathered under that group, where it first appears */
function menu(routes) {
  const items = [];
  for (const route of routes) {
    if (route.nav === true) items.push(toLink(route));
    if (typeof route.nav !== "string") continue;

    const group = items.find((item) => item.children && item.label === route.nav);
    if (group) group.children.push(toLink(route));
    else items.push({ label: route.nav, children: [toLink(route)] });
  }
  return items;
}

export const navigation = {
  /**
   * Header menu and footer: links ({ label, href }) and groups ({ label, children }). For a
   * one-page site, list section anchors instead:
   * [{ label: "Work", href: "/#work" }, { label: "Contact", href: "/#contact" }]
   */
  main: menu(siteRoutes),
  /** Footer bottom bar */
  legal: siteRoutes.filter((route) => route.legal).map(toLink),
};
