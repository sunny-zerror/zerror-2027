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
 *
 * The SEO words (titles, descriptions, schema, sitemap, robots, llms.txt) are the SEO plan's:
 * feedback/Zerror-website-handover/03-SEO-files (18 December 2026).
 */

// The live address. Every canonical link, og:url, sitemap, robots and llms.txt URL and JSON-LD @id
// is built from it — never from a Vercel address. NEXT_PUBLIC_SITE_URL overrides it (.env.local
// sets http://localhost:3000 for development; leave it unset on Vercel).
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.zerrorstudios.com";

/** The studio's numbers, said the same way wherever they appear */
const TRACK_RECORD = "100+ brands and 200+ websites";

export const siteConfig = {
  // ---------- Brand ---------------------------------------------------------------
  name: "Zerror Studios",
  /** Registered company name, when it differs from the brand name */
  legalName: "Zerror Studios",
  /** Other names people search for — short forms, old names, "Brand Studio" — so Google ties them to this site */
  alternateNames: ["Zerror", "Zerror Studio"],
  tagline: "Design and technology studio, Mumbai",
  /** The brand's sign-off line: the Organization's slogan in the JSON-LD */
  slogan: "The only error you'll find is in our name.",
  /** The default meta description (the home page's), the manifest's, and any page's without its own */
  description:
    "A design and technology studio in Mumbai. Custom websites, custom ecommerce on Zcom and custom software, designed and built from zero by one team.",
  /**
   * The answer you want Google's AI Overview (or ChatGPT) to give for "what is <brand>":
   * who, what, for whom, where, since when. Plain facts, 2–4 sentences, no slogans.
   * The Organization's description in the JSON-LD and llms.txt's opening line.
   */
  summary:
    "Zerror Studios is a design and technology studio in Mumbai, India. Since 2022 it has designed and built one-of-a-kind websites, online stores on Shopify and on Zcom (its own AI commerce platform), and custom software, with GSAP motion, Three.js moments and Next.js, set up for Google and AI search.",
  /** llms.txt's first paragraph: the summary at more length (the contact email is added after it) */
  overview:
    "Zerror Studios is a design and technology studio in Mumbai, India, founded in February 2022 by Rohit Tiwari. One team designs and builds one-of-a-kind websites (GSAP scroll and motion, Three.js and WebGL moments, Next.js), online stores on Shopify and on Zcom, its own AI commerce platform, and custom software such as CMS and publishing platforms, dashboards and internal tools. It uses AI across research, prototyping, testing and code; design decisions and sign-off stay with the team. Every project starts from a blank page.",
  /** How many brands and websites, in these words everywhere (llms.txt; any copy that quotes the numbers) */
  trackRecord: TRACK_RECORD,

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
  /**
   * The share card of a page without its own (privacy, the pitch deck): shareCards.default, drawn at
   * /og/default until the designed public/og/default.jpg arrives — then "/og/default.jpg".
   */
  ogImage: "/og/default",
  /** For the generated favicon, apple icon and social cards, and the browser bar — match globals.css */
  colors: {
    background: "#ffffff", // --color-paper
    foreground: "#111111", // --color-ink
    brand: "#0011d0", // --color-brand
    void: "#000000", // --color-void: the intro screen, the browser bar, the icons and share cards
  },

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
    /** A photo for the brand — Person: a portrait; LocalBusiness: the storefront. Empty: the home page's share card */
    image: "",
    foundingDate: "2022-02", // "2021", "2021-04" or "2021-04-15"
    /** [{ name: "Jane Doe", jobTitle: "Founder", sameAs: ["https://www.linkedin.com/in/…"] }] */
    founders: [{ name: "Rohit Tiwari", jobTitle: "Founder & CEO" }],
    areaServed: ["Worldwide"], // ["Mumbai", "India"] or ["Worldwide"]
    /** Topics the brand is an authority on: ["Interior design", "Residential architecture"] */
    knowsAbout: [
      "Custom website design and development",
      "GSAP animation",
      "Three.js and WebGL",
      "Next.js",
      "Custom ecommerce websites",
      "AI commerce platforms",
      "Shopify development",
      "Custom software development",
      "Headless CMS",
      "Technology consulting",
      "SEO and AI search optimisation",
      "Branding",
    ],
    /** What the brand is known for, a sentence each: llms.txt's "What <brand> is known for" */
    knownFor: [
      "One-of-a-kind custom websites: designed in Figma, built in Next.js by the same team, with GSAP scroll and motion and Three.js / WebGL moments.",
      "Custom ecommerce websites on Zcom, Zerror's own AI commerce platform: a store designed only for one brand, a design and tech team that runs it, Ask Zcom (AI that answers questions about sales), and an MCP connector that lets Claude run the store by chat. One monthly plan, no build fee.",
      "Custom Shopify stores.",
      "Custom software: CMS and publishing platforms, dashboards, internal tools and AI features, plus technology consulting.",
      "SEO and AI search optimisation, branding and social media, run monthly.",
    ],
    /** Plain facts AI assistants can quote, a line each: llms.txt's Facts (the contact email follows them) */
    facts: [
      "Name: Zerror Studios (also Zerror). The name means the studio starts every project at zero: no themes, no kits.",
      "Founded: February 2022, by Rohit Tiwari. Based in Mumbai (Bombay), India. Works with brands in India and abroad.",
      "Clients include Salman Khan Films, RPSG Lifestyle Media, Disrptve, Studio Akto, Nahara and DeVeShe Dreams.",
      `${TRACK_RECORD} since 2022.`,
    ],
    /** The brand's own software, each a SoftwareApplication in the JSON-LD of the page (`page`) that shows it */
    products: [
      {
        name: "Zcom",
        page: "/expertise/ecommerce",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        description:
          "Zcom is Zerror Studios' AI commerce platform: a store designed only for one brand, a design and tech team that runs it, and AI that answers questions about sales and runs the store by chat, in one monthly plan.",
      },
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
 * The share cards (1200×630), by the names of the designer's files (public/og/<name>.jpg): each
 * page's headline. Until a file arrives, /og/<name> draws its card (src/app/og: black, the logo
 * small top left, the headline large inside the middle 630×630). When it arrives, switch that
 * page's `image` below — or siteConfig.ogImage for "default" — from "/og/<name>" to "/og/<name>.jpg".
 */
export const shareCards = {
  default: "zerror (n.) · zero + error.",
  home: "Design and technology studio.",
  websites: "Would anyone scroll your website just for fun?",
  ecommerce: "Does your store actually help you sell?",
  software: "Does your software fit the way you work?",
  branding: "Does AI say your name?",
  work: "Selected work",
  about: "Designers who think in code. Developers who care how it looks.",
  contact: "How can we help?",
};

/** sitemap.xml's <lastmod> for every page: the day the SEO plan's pages went in — move it when they change */
export const contentUpdated = "2026-12-18";

/**
 * Every page of the site. Drives each page's <title> and meta description (createPageMetadata),
 * its share card, JSON-LD, sitemap.xml, llms.txt, breadcrumbs and — through `nav` / `legal` — the menus.
 *
 * Add a page: add it here, then create src/app/<path>/page.js and src/components/sections/<page>/.
 *   title        the whole <title>, brand included (no template is added)
 *   image        its share card: "/og/<name>" (drawn) or "/og/<name>.jpg" (designed); none: siteConfig.ogImage
 *   llms         its line in llms.txt
 *   schemaType   WebPage type for structured data: "AboutPage", "ContactPage", "CollectionPage"…
 *   serviceType  a service page: what the service is, for its Service in the JSON-LD (and the Organization's offer catalog)
 *   nav          true: listed in the header menu and the footer, in this order
 *                "Group": listed under that group instead, which opens in the header menu
 *   legal        listed in the footer's bottom bar (privacy, terms)
 *   noIndex      kept out of search results, the sitemap and llms.txt
 */
export const siteRoutes = [
  {
    path: "/",
    label: "Home",
    title: "Zerror Studios | Design and Technology Studio, Mumbai",
    description: siteConfig.description,
    image: "/og/home",
    llms: "Who Zerror is, what it builds, selected work and clients.",
    priority: 1,
    changeFrequency: "weekly",
    nav: true,
  },
  {
    path: "/work",
    label: "Work",
    title: "Work: Website Design Portfolio | Zerror Studios",
    description:
      "Case studies from Zerror Studios: custom websites, Shopify and Zcom stores and software for film houses, fashion labels, agencies and founders.",
    image: "/og/work",
    llms: "Every project we can show, with case studies.",
    priority: 0.9,
    changeFrequency: "monthly",
    nav: true,
  },
  {
    path: "/about",
    label: "About",
    title: "About Zerror Studios | We Start at Zero, Mumbai Since 2022",
    description:
      "Zerror means we start at zero: every project begins on a blank page. Meet the Mumbai team of designers and developers behind the work.",
    image: "/og/about",
    llms: "What the name means, how we work with AI, and the team.",
    priority: 0.8,
    changeFrequency: "monthly",
    schemaType: "AboutPage",
    nav: true,
  },
  {
    path: "/expertise/websites",
    label: "Websites",
    title: "Custom Websites with GSAP and Three.js | Zerror Studios",
    description:
      "Award-worthy custom websites, designed and built by one team: GSAP scroll and motion, Three.js moments, Next.js, and Google and AI search built in.",
    image: "/og/websites",
    llms: "Custom websites: design, motion, build, search and care.",
    serviceType: "Custom website design and development",
    priority: 0.9,
    changeFrequency: "monthly",
    nav: "What we do",
  },
  {
    path: "/expertise/ecommerce",
    label: "eCommerce",
    title: "Custom eCommerce Website and Platform, Zcom | Zerror",
    description:
      "Custom ecommerce websites on Zcom, our AI commerce platform: a store designed only for your brand, a team that runs it, and AI that helps it sell.",
    image: "/og/ecommerce",
    llms: "Zcom: a store designed only for your brand, a team that runs it, and AI that helps it sell, in one monthly plan with no build fee.",
    serviceType: "Custom ecommerce website development",
    priority: 0.9,
    changeFrequency: "monthly",
    nav: "What we do",
  },
  {
    path: "/expertise/software-and-tools",
    label: "Software and tools",
    title: "Custom Software and Technology Consulting | Zerror",
    description:
      "Custom software and technology consulting, built around how your business works: CMS and publishing platforms, dashboards, internal tools and AI features.",
    image: "/og/software",
    llms: "Custom CMS, dashboards, internal tools and AI features.",
    serviceType: "Custom software development and technology consulting",
    priority: 0.9,
    changeFrequency: "monthly",
    nav: "What we do",
  },

  {
    path: "/expertise/branding-marketing-and-seo",
    label: "Branding, marketing and SEO",
    title: "Branding, Social Media, SEO and AI Search | Zerror Studios",
    description:
      "Identity, social media, campaigns, and SEO and AI search, run month to month by the studio that built your website. Be found, be remembered.",
    image: "/og/branding",
    llms: "Identity, social, campaigns, SEO and AI search, monthly.",
    serviceType: "Branding, social media, SEO and AI search",
    priority: 0.8,
    changeFrequency: "monthly",
    nav: "What we do",
  },
  {
    path: "/pitchdeck",
    label: "Pitch deck",
    title: "Zerror Studios Pitch Deck | Who We Are and What We Build",
    description:
      "The Zerror Studios pitch deck: who we are, how we work with AI, what we build and the brands we have built for, in ten slides.",
    // Out of search results (and without JSON-LD) until the SEO plan says otherwise; still in the menu
    noIndex: true,
  },
  {
    path: "/contact",
    label: "Contact",
    title: "Contact Zerror Studios | Start a Project or Book a Call",
    description:
      "Start a project with Zerror Studios or book a video call with the team. Tell us what you are building; a real person in Mumbai replies.",
    image: "/og/contact",
    llms: "Start a project or book a call.",
    priority: 0.7,
    changeFrequency: "yearly",
    schemaType: "ContactPage",
    nav: true,
  },
  {
    path: "/privacy",
    label: "Privacy policy",
    title: "Privacy Policy | Zerror Studios, Design Studio in Mumbai",
    description:
      "How Zerror Studios collects, uses and protects personal information on zerrorstudios.com, written with India's DPDP Act, 2023 in mind.",
    llms: "Privacy policy.",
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
