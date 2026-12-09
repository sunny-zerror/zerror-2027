/**
 * The pitch deck (/pitchdeck), slide by slide — the business deck's own copy and figures.
 *
 * `deckSlides` is the deck's order: each slide's `id` (its #anchor, and what PitchdeckSlide looks
 * itself up by) and its `label` (the dial's name for it, the foot's line, the slide's own corner).
 * Add a slide here first, then render a <PitchdeckSlide id="…"> for it in the same place.
 */
export const deckSlides = [
  { id: "the-gap", label: "The gap" },
  { id: "why-zerror", label: "Why Zerror" },
  { id: "our-belief", label: "Our belief" },
  { id: "zerror", label: "Zerror" },
  { id: "who-we-are", label: "Who we are" },
  { id: "services", label: "What we do" },
  { id: "clients", label: "Clients" },
  { id: "case-studies", label: "Case studies" },
  { id: "rpsg-media", label: "RPSG Media" },
  { id: "manifest", label: "Manifest" },
  { id: "salman-khan-films", label: "Salman Khan Films" },
  { id: "deveshe-dreams", label: "Deveshe Dreams" },
  { id: "why-this-matters", label: "Why this matters" },
  { id: "start", label: "Start here" },
];

/** The opening statements, one a slide: `lead`, then its last word in the accent face */
export const deckStatements = [
  {
    id: "the-gap",
    lead: "Great ideas often get lost between design and development. Few can do both, fewer still do it ",
    accent: "fast.",
  },
  {
    id: "why-zerror",
    lead: "We built Zerror to erase that gap. When design and tech move as one, ideas don't just survive, they ",
    accent: "shine.",
  },
  {
    id: "our-belief",
    lead: "Design shouldn't fight development, because choosing between beautiful design and reliable tech is outdated. We bring both together: seamlessly, quickly and with ",
    accent: "intent.",
  },
];

/** Under the logo */
export const deckMotto = "Systems. Structure. Precision.";

/** Who we are */
export const deckStudio = {
  lead: "For founders who dream in ",
  accent: "beta",
  paragraphs: [
    "Zerror is a design-led IT consultancy built for modern digital businesses. We operate at the intersection of design, technology and scalability, crafting systems that don't just look good, they perform. We believe great digital products are continuously shaped through testing, evolution and adaptability.",
    "Our focus is on building high-performance experiences that reduce friction, eliminate noise and scale alongside modern businesses, ensuring every system feels intuitive, future-ready and built to grow.",
  ],
};

/** What we do: each service, what goes into it and its page */
export const deckServices = [
  {
    name: "Website Design & Development",
    href: "/expertise/websites",
    points: [
      "Mood boarding",
      "UI/UX design",
      "Front and back end development",
      "Responsive design",
      "Performance and security",
    ],
  },
  {
    name: "Custom Software Development",
    href: "/expertise/software-and-tools",
    points: ["Content architecture", "Headless CMS", "Admin dashboards", "Custom workflows", "Scalable systems"],
  },
  {
    name: "eCommerce Solutions",
    href: "/expertise/ecommerce",
    points: [
      "Store strategy",
      "UX-led design",
      "Payment and checkout",
      "Platform development",
      "Scalable infrastructure",
    ],
  },
  {
    name: "Branding, Marketing & SEO",
    href: "/expertise/branding-marketing-and-seo",
    points: ["Brand identity", "Visual systems", "Digital marketing", "SEO strategy", "Growth optimisation"],
  },
];

/** The last cell of the clients grid */
export const deckClientsCall = "Your brand could be next.";

/**
 * The case studies, a slide each. `id` is its slide's; `project` its page (/work/<slug>,
 * src/data/projects.js); `media` its pictures, each a project's `cover` (3:4) or `image` (16:9) —
 * shown side by side at one height, each as wide as its `ratio` (width / height) allows.
 */
export const deckCaseStudies = [
  {
    id: "rpsg-media",
    title: "RPSG Media",
    project: "rpsg-lifestyle-media",
    overview:
      "RPSG Media partnered with us to launch the India editions of The Hollywood Reporter, Esquire and Robb Report through a completely custom publishing ecosystem built for scale, speed and brand distinction. Instead of relying on restrictive templates, we developed a unified backend with tailored CMS workflows and custom websites for each publication, optimised individually for breaking news, editorial storytelling and luxury curation. The result: 500+ editors publishing seamlessly, 3M+ monthly users, and all three brands reaching #1 category rankings within 12 months.",
    scope: [
      "Custom CMS development",
      "Custom website design and development",
      "Editorial workflow systems",
      "Scalable backend infrastructure",
    ],
    media: [
      { project: "the-hollywood-reporter-india", shot: "cover", ratio: 1 },
      { project: "esquire-india", shot: "cover", ratio: 1 },
      { project: "robb-report-india", shot: "cover", ratio: 1 },
    ],
    steps: [
      {
        title: "The Problem",
        paragraphs: [
          "RPSG Media launched three international publishing brands in India, but standard WordPress templates couldn't support the scale, speed or premium editorial experience required.",
          "While the backend infrastructure remained unified and scalable, every editorial workflow and frontend experience was tailored specifically to each publication's content style, audience and publishing needs.",
        ],
      },
      {
        title: "The Solution",
        paragraphs: [
          "We designed and developed a completely custom CMS and custom-built websites for The Hollywood Reporter, Esquire and Robb Report.",
          "Each publication had entirely different operational needs, from breaking news publishing to luxury product curation, while still needing to maintain the prestige and identity of globally recognised media brands.",
        ],
      },
      {
        title: "The Outcome",
        paragraphs: [
          "The platform now supports 500+ editors publishing seamlessly at scale and delivers sophisticated digital experiences to over 3M+ monthly users.",
          "Within 12 months, all three publications achieved category-leading rankings, powered by infrastructure designed to enable editorial excellence rather than restrict it.",
        ],
      },
    ],
  },
  {
    id: "manifest",
    title: "Manifest",
    project: "manifest",
    overview:
      "Manifest partnered with us to migrate from a restrictive WordPress setup to a fully custom publishing platform built for scalability, performance and long-term growth. The challenge wasn't just redesigning the experience: it was preserving five years of SEO authority, editorial content, media assets and search rankings without downtime or data loss. We engineered a custom migration infrastructure and rebuilt the platform from the ground up, enabling a seamless transition with zero disruption to readers while significantly improving performance, flexibility and publishing capabilities. The result was a 200% increase in traffic post-launch alongside a completely preserved content ecosystem.",
    scope: [
      "Custom CMS development",
      "WordPress migration infrastructure",
      "Website design and development",
      "SEO and data preservation systems",
    ],
    // Its cover is the same picture as its still: the still alone
    media: [{ project: "manifest", shot: "image", ratio: 16 / 9 }],
    steps: [
      {
        title: "The Problem",
        paragraphs: [
          "Manifest had spent five years building content, SEO authority and editorial infrastructure on WordPress, but the platform had become limiting in both design flexibility and performance.",
          "They needed a modern, fully custom publishing experience without risking years of accumulated data, rankings, URLs and media assets during migration.",
        ],
      },
      {
        title: "The Solution",
        paragraphs: [
          "We engineered a fully custom publishing platform alongside a custom migration infrastructure capable of intelligently translating and transferring large-scale content, metadata, media assets and relationships from WordPress without disruption.",
          "Every original URL structure and SEO signal was preserved while the new platform was rebuilt for speed, scalability and editorial flexibility.",
        ],
      },
      {
        title: "The Outcome",
        paragraphs: [
          "The migration launched with zero downtime, zero broken links and zero data loss.",
          "Post-launch, traffic increased by 200%, page speeds improved significantly, and the editorial team gained the flexibility to scale and innovate on a modern publishing system built for long-term growth.",
        ],
      },
    ],
  },
  {
    id: "salman-khan-films",
    title: "Salman Khan Films",
    project: "salman-khan-films",
    overview:
      "Salman Khan Films partnered with us to create a premium digital showcase reflecting the scale, prestige and timelessness of one of Bollywood's most recognised production houses. Rather than building a trend-driven entertainment website, the focus was on crafting a refined and cinematic digital experience designed to remain visually relevant across multiple film cycles. Through custom design, intentional motion and restrained visual storytelling, we developed a platform that continues to feel contemporary years after launch.",
    scope: [
      "Custom website design and development",
      "Creative direction and digital experience design",
      "Motion and interaction design",
      "Responsive frontend development",
    ],
    media: [
      { project: "salman-khan-films", shot: "image", ratio: 16 / 9 },
      { project: "salman-khan-films", shot: "cover", ratio: 3 / 4 },
    ],
    steps: [
      {
        title: "The Problem",
        paragraphs: [
          "Salman Khan Films needed a digital presence that reflected their position as one of Bollywood's leading production houses. Most entertainment websites rely heavily on design trends that age quickly, making it difficult to create something that feels modern today while remaining relevant years later.",
          "The challenge was to build a sophisticated, cinematic experience without sacrificing timelessness.",
        ],
      },
      {
        title: "The Solution",
        paragraphs: [
          "We designed and developed a completely custom showcase website rooted in cinematic storytelling and restrained visual design.",
          "Every interaction, from typography and spacing to animations and transitions, was carefully crafted to communicate elegance, confidence and premium brand positioning without relying on temporary design trends or visual excess.",
        ],
      },
      {
        title: "The Outcome",
        paragraphs: [
          "The platform continues to remain visually contemporary years after launch, adapting seamlessly across multiple film releases and portfolio updates without requiring redesign.",
          "The result is a timeless digital experience that reinforces the production house's prestige while sustaining long-term brand relevance.",
        ],
      },
    ],
  },
  {
    id: "deveshe-dreams",
    title: "Deveshe Dreams",
    project: "deveshe-dreams",
    overview:
      "Deveshe Dreams partnered with us to build a completely custom e-commerce platform reflecting the exclusivity, craftsmanship and intentionality of their limited-collection fashion model. Traditional e-commerce systems built for mass retail couldn't support their operational workflows or premium brand positioning. We designed a proprietary platform tailored specifically to their business, combining sophisticated digital storytelling with custom infrastructure for pre-orders, collection drops, inventory management and customer experience. The result was a significant transformation in both brand perception and business performance.",
    scope: [
      "Custom e-commerce platform development",
      "Custom storefront design and development",
      "Inventory and collection management systems",
      "Customer experience and automation infrastructure",
    ],
    media: [
      { project: "deveshe-dreams", shot: "image", ratio: 16 / 9 },
      { project: "deveshe-dreams", shot: "cover", ratio: 3 / 4 },
    ],
    steps: [
      {
        title: "The Problem",
        paragraphs: [
          "Deveshe Dreams operates on limited handcrafted collections with premium positioning, scarcity-based releases and pre-order workflows.",
          "Traditional platforms like Shopify and WooCommerce are designed for volume retail and couldn't support the brand's unique operational model or communicate the exclusivity and artistry central to the experience.",
        ],
      },
      {
        title: "The Solution",
        paragraphs: [
          "We engineered a completely custom e-commerce platform tailored specifically to the brand's workflow and positioning.",
          "Beyond the storefront experience, the system included collection-based releases, pre-order handling, real-time inventory tracking, production workflow management, customer automation and analytics, all managed through a unified backend designed around the business itself.",
        ],
      },
      {
        title: "The Outcome",
        paragraphs: [
          "The platform drove 165% traffic growth, 350% year-over-year revenue growth, significantly higher average order values and strong repeat customer retention.",
          "More importantly, the digital experience finally aligned with the brand's premium identity, allowing every interaction to communicate craftsmanship, scarcity and intentional design.",
        ],
      },
    ],
  },
];

/** Synthesis: what the four case studies have in common */
export const deckSynthesis = {
  title: "Synthesis:",
  subtitle: "why this matters",
  lines: ["We build systems designed for your business.", "Not websites forced into templates."],
  body: "These aren't template-based website projects. They're custom-built infrastructure projects. RPSG Media needed custom websites plus a custom CMS reflecting three distinct brands. Manifest needed intelligent migration preserving five years of value. Salman Khan Films needed timeless prestige design, not trend-following. Deveshe needed infrastructure designed for her business model, not forced into generic platforms. In each case, we rejected templates and built exactly what that business needed.",
};

/** The closing slide */
export const deckClosing = {
  lead: "For founders who move fast & brands that refuse to look ",
  accent: "average.",
  line: "Your next version starts here.",
};
