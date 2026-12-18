/** The credit on the titles designed under Rohit's lead, built by the team now behind Zerror (the website copy, 2026-12-18) */
const CREDIT = "Design led by Rohit Tiwari. Built by the team behind Zerror.";

/**
 * Every project, in the order the Work page lists them (the grid, the list) — and each one's page,
 * /work/<slug>. The copy is zerrorstudios.com's (the 2026 site's case studies); `industry` and
 * `result` are the Work list's columns, and `result` shows in the grid's label too. The results
 * are the business deck's own figures; a project without one has none — no figures until a client
 * signs them off.
 *
 *   cover    3:4 — the grid's card and the list's hover picture, and the page's social card (og:image)
 *   image    16:9 — the project page's opening (or its reel's poster), More work's card
 *   reel     optional, landscape: plays muted behind the project page's opening
 *   liveLink the client's site — null where there isn't one to send people to
 *   credit   optional: the "Credits" row under Year in About the client (titles designed under Rohit's
 *            lead before Zerror, built by the team behind it)
 *   seo      the page's <title> and meta description (also its JSON-LD), its line in llms.txt and its
 *            priority in sitemap.xml — the SEO plan's words (feedback/…/03-SEO-files/meta-tags.csv)
 *
 * Media in public/images/work/<slug>/ and public/videos/work/.
 */
export const projects = [
  {
    slug: "disrptve",
    title: "Disrptve",
    year: "2025",
    industry: "Marketing agency",
    services: ["Websites"],
    liveLink: "https://www.disrptve.com",
    tagline: "A strategy-led growth agency that needed a site to earn attention back.",
    keywords: ["Agency site", "Brand strategy", "Motion", "Case studies"],
    about: "Disrptve is a strategy-led, integrated growth marketing agency.",
    whatTheyDo:
      "They help brands from the first idea to the final execution: brand strategy, go-to-market, research, digital marketing and creative.",
    whatWeDid: [
      "Designed a bold site around their 'attention' idea",
      "Built service and case study pages that read fast",
      "Added a showreel and motion throughout",
      "Set up pages for careers and new business",
    ],
    impact:
      "Disrptve's site now practises what it preaches: it holds attention, and points visitors straight to the work and a conversation.",
    cover: "/images/work/disrptve/cover.webp",
    alt: "Chess pieces on a red and black board, beside a block that reads Strategy",
    image: "/images/work/disrptve/still.webp",
    imageAlt: "Proost lager cans from Disrptve's showreel",
    reel: "/videos/work/disrptve.mp4",
    seo: {
      title: "Disrptve Agency Website Case Study | Zerror Studios",
      description:
        "A bold site for a strategy-led growth agency: the work and showreel come first, and every page points to a conversation.",
      llms: "Case study: marketing agency website.",
      priority: 0.6,
    },
  },
  {
    slug: "studio-akto",
    title: "Studio Akto",
    year: "2025",
    industry: "Interior design studio",
    services: ["Websites"],
    liveLink: "https://www.studioakto.com",
    tagline: "A portfolio that feels like walking through the spaces it shows.",
    keywords: ["Portfolio", "Scroll motion", "Video-led", "Architecture"],
    about: "Studio Akto is a multidisciplinary interior design studio that blends creativity with precision.",
    whatTheyDo:
      "They design interiors that are functional, timeless and personal, from warm homes to calm, modern workspaces.",
    whatWeDid: [
      "Designed a video-led portfolio around their projects",
      "Planned scroll motion that paces each space",
      "Built a site that stays fast with heavy imagery",
      "Wrote the structure so new projects slot in easily",
    ],
    impact:
      "Akto's work is now presented the way it is experienced. The site does the first pitch before a client ever calls.",
    cover: "/images/work/studio-akto/cover.webp",
    alt: "A calm living room by Studio Akto, a low sofa under the studio's mark on the wall",
    image: "/images/work/studio-akto/still.webp",
    imageAlt: "A bright living room designed by Studio Akto",
    seo: {
      title: "Studio Akto Interior Design Website | Zerror Studios",
      description:
        "A video-led portfolio for an interior design studio that feels like walking through the spaces it shows, and does the first pitch for them.",
      llms: "Case study: interior studio portfolio.",
      priority: 0.6,
    },
  },
  {
    slug: "bros-moving",
    title: "Bro's Moving",
    year: "2026",
    industry: "Moving and logistics",
    services: ["Websites"],
    liveLink: "https://www.brosmovinginc.com/",
    tagline: "A moving company site that turns visitors into booked moves.",
    keywords: ["Lead generation", "Instant estimate", "Local SEO", "Service pages"],
    about: "Bros Moving Inc. is a licensed and insured moving company based in Regina, Saskatchewan.",
    whatTheyDo:
      "It handles residential, commercial, long-distance and specialty moves, plus packing, storage and junk removal, across Saskatchewan and Canada.",
    whatWeDid: [
      "Designed a clear, trustworthy service site",
      "Built an instant estimate form on the homepage",
      "Created a page for every service and city",
      "Set up local SEO and a blog",
    ],
    impact:
      "Visitors get a price in seconds instead of waiting for a callback, and every service now has a page that can be found in search.",
    cover: "/images/work/bros-moving/cover.webp",
    alt: "A Bro's Moving truck being loaded outside a house",
    image: "/images/work/bros-moving/still.webp",
    imageAlt: "A Bro's Moving truck on the highway, the city behind it",
    reel: "/videos/work/bros-moving.mp4",
    seo: {
      title: "Bro's Moving: Moving Company Website | Zerror Studios",
      description:
        "A moving company site with an instant estimate and a page for every service, so visitors get a price in seconds and each service can be found.",
      llms: "Case study: moving company website.",
      priority: 0.6,
    },
  },
  {
    slug: "i-white-korea",
    title: "I White Korea",
    year: "2024",
    industry: "Korean beauty essentials",
    services: ["eCommerce"],
    liveLink: null,
    tagline: "Korean beauty essentials, sold online in India.",
    keywords: ["Beauty eCommerce", "K-beauty", "D2C"],
    about: "I White Korea brings Korean beauty essentials to Indian shoppers.",
    whatTheyDo: "It sells Korean skincare and beauty products online.",
    whatWeDid: [
      "Designed a clean store for K-beauty",
      "Built product and category pages",
      "Set up checkout and delivery",
    ],
    impact: "Shoppers get a clear, trustworthy store for Korean beauty, built to grow with the range.",
    cover: "/images/work/i-white-korea/cover.webp",
    alt: "A model holding an I White Korea skincare tube",
    image: "/images/work/i-white-korea/still.webp",
    imageAlt: "A model with an I White Korea skincare tube",
    seo: {
      title: "I White Korea K-Beauty Store Case Study | Zerror Studios",
      description:
        "A clean, trustworthy store for Korean beauty essentials in India, with product and category pages built to grow with the range.",
      llms: "Case study: K-beauty store.",
      priority: 0.5,
    },
  },
  {
    slug: "rpsg-lifestyle-media",
    title: "RPSG Lifestyle Media",
    year: "2025",
    industry: "Publishing group",
    services: ["Websites", "Software"],
    result: "3M+ monthly readers",
    liveLink: null,
    tagline: "One publishing platform behind three of India's best-known magazine titles.",
    keywords: ["Publishing platform", "Custom CMS", "Editorial workflow", "Multi-title"],
    about:
      "RPSG Lifestyle Media is the publishing arm of the RPSG Group, home to The Hollywood Reporter India, Esquire India and Robb Report India.",
    whatTheyDo:
      "Its newsrooms publish film, culture, style and luxury journalism every day, across print, web and social, for readers who expect international standards.",
    whatWeDid: [
      "Mapped how each newsroom writes, edits and publishes",
      "Designed one shared platform with room for each title's identity",
      "Built the editorial tools, roles and publishing workflow",
      "Rolled it out title by title, with training for editors",
    ],
    impact:
      "Three titles now run on one system. Editors share tools and habits, and a new title can launch on the platform instead of starting from scratch.",
    cover: "/images/work/rpsg-lifestyle-media/cover.webp",
    alt: "The RPSG Media logo on purple: Curate. Connect. Culture.",
    image: "/images/work/rpsg-lifestyle-media/still.webp",
    imageAlt: "The RPSG Media logo on purple",
    seo: {
      title: "RPSG Lifestyle Media Publishing Platform | Zerror Studios",
      description:
        "One custom publishing platform behind three of India's best-known magazine titles, built with room for each title's identity and editorial workflow.",
      llms: "Case study: RPSG Lifestyle Media",
      priority: 0.6,
    },
  },
  {
    slug: "salman-khan-films",
    title: "Salman Khan Films",
    year: "2026",
    industry: "Film production house",
    services: ["Websites"],
    result: "0 redesigns since launch",
    liveLink: "https://www.salmankhanfilms.com/",
    tagline: "An official home for the studio behind Bajrangi Bhaijaan, Bharat and Dabangg 3.",
    keywords: ["Cinematic web", "Film catalogue", "Motion", "Headless CMS"],
    about:
      "Salman Khan Films is a Mumbai-based film production and distribution company, founded in 2011 by Salman Khan.",
    whatTheyDo:
      "SKF makes high-entertainment commercial cinema, from Bajrangi Bhaijaan to Dabangg 3, and backs directors known for big, emotional storytelling.",
    whatWeDid: [
      "Designed a cinematic site led by film, not text",
      "Built a film catalogue with upcoming releases up front",
      "Gave directors their own spotlight pages",
      "Set up a CMS so the team adds films and stories themselves",
    ],
    impact:
      "The studio now has an official site that feels like its films. New releases, trailers and stories go live from the CMS, without a developer.",
    cover: "/images/work/salman-khan-films/cover.webp",
    alt: "The Salman Khan Films logo",
    image: "/images/work/salman-khan-films/still.webp",
    imageAlt: "Salman Khan with folded hands in a festive crowd, from the studio's reel",
    reel: "/videos/work/salman-khan-films.mp4",
    seo: {
      title: "Salman Khan Films Website Case Study | Zerror Studios",
      description:
        "An official, cinematic home for the production house behind Bajrangi Bhaijaan and Dabangg 3, led by film, with a CMS the team runs itself.",
      llms: "Case study: film production house website.",
      priority: 0.6,
    },
  },
  {
    slug: "the-hollywood-reporter-india",
    title: "The Hollywood Reporter India",
    year: "2024",
    industry: "Entertainment news",
    services: ["Websites", "Software"],
    result: "#1 in its category in 12 months",
    liveLink: "https://www.hollywoodreporterindia.com/",
    credit: CREDIT,
    tagline: "Film and entertainment news, at the pace Indian cinema moves.",
    keywords: ["Newsroom", "Publishing platform", "Reviews", "Interviews"],
    about:
      "The Hollywood Reporter India brings the world's best-known entertainment title to Indian cinema and culture.",
    whatTheyDo:
      "It covers Bollywood, Hollywood and regional film with news, reviews, exclusive interviews and industry reporting, every day.",
    whatWeDid: [
      "Designed a news site that carries the THR identity",
      "Built story, review and interview templates",
      "Connected it to the RPSG publishing platform",
      "Made pages fast for search and social traffic",
    ],
    impact:
      "Editors publish breaking stories in minutes, and readers get a site that matches the authority of the brand.",
    cover: "/images/work/the-hollywood-reporter-india/cover.webp",
    alt: "The Hollywood Reporter India's site on a tablet",
    image: "/images/work/the-hollywood-reporter-india/still.webp",
    imageAlt: "A Hollywood Reporter India cover",
    seo: {
      title: "The Hollywood Reporter India Website | Zerror Studios",
      description:
        "Film and entertainment news at the pace Indian cinema moves, built by Rohit Tiwari and the Zerror team on the RPSG Lifestyle Media platform.",
      llms: "Case study: The Hollywood Reporter India",
      priority: 0.6,
    },
  },
  {
    slug: "esquire-india",
    title: "Esquire India",
    year: "2024",
    industry: "Men's style and culture",
    services: ["Websites", "Software"],
    result: "#1 in its category in 12 months",
    liveLink: "https://www.esquireindia.co.in/",
    credit: CREDIT,
    tagline: "Style, culture and long reads for the modern Indian man.",
    keywords: ["Magazine", "Long reads", "Style", "Publishing platform"],
    about: "Esquire India is the Indian edition of the men's magazine, known for style and culture.",
    whatTheyDo:
      "It publishes style, grooming, entertainment, watches, travel and culture, with interviews, trend reports and expert advice.",
    whatWeDid: [
      "Designed a reading experience built for long-form",
      "Built section templates for style, culture and OTT",
      "Connected it to the RPSG publishing platform",
      "Set up search and social basics on every story",
    ],
    impact:
      "Esquire India reads like a magazine online, and its editors work in the same tools as the group's other titles.",
    cover: "/images/work/esquire-india/cover.webp",
    alt: "An Esquire India shoot: a man in a linen kurta on a stool",
    image: "/images/work/esquire-india/still.webp",
    imageAlt: "An Esquire India shoot: a man in a linen kurta",
    seo: {
      title: "Esquire India Website Case Study | Zerror Studios",
      description:
        "Style, culture and long reads for the modern Indian man, built by Rohit Tiwari and the Zerror team on the RPSG Lifestyle Media platform.",
      llms: "Case study: Esquire India",
      priority: 0.6,
    },
  },
  {
    slug: "robb-report-india",
    title: "Robb Report India",
    year: "2025",
    industry: "Luxury lifestyle",
    services: ["Websites", "Software"],
    result: "#1 in its category in 12 months",
    liveLink: "https://www.robbreportindia.com/",
    credit: CREDIT,
    tagline: "The authority on luxury, given a site to match.",
    keywords: ["Luxury", "Editorial design", "Watches and cars", "Publishing platform"],
    about: "Robb Report India is the Indian edition of the world's leading luxury lifestyle title.",
    whatTheyDo:
      "It covers watches, cars, travel, design, food and the people behind them, for readers who live the subject.",
    whatWeDid: [
      "Designed a quiet, image-first editorial site",
      "Built story templates that let photography lead",
      "Connected it to the RPSG publishing platform",
      "Kept pages fast despite full-bleed imagery",
    ],
    impact:
      "Robb Report India now looks as considered online as it does in print, on the same platform as its sister titles.",
    cover: "/images/work/robb-report-india/cover.webp",
    alt: "A man in a rust jacket before a patterned carpet, from Robb Report India",
    image: "/images/work/robb-report-india/still.webp",
    imageAlt: "A man in a rust jacket before a patterned carpet, from Robb Report India",
    seo: {
      title: "Robb Report India Website Case Study | Zerror Studios",
      description:
        "The authority on luxury, given a site to match, built by Rohit Tiwari and the Zerror team on the RPSG Lifestyle Media publishing platform.",
      llms: "Case study: Robb Report India",
      priority: 0.6,
    },
  },
  {
    slug: "manifest",
    title: "Manifest",
    year: "2025",
    industry: "Luxury wedding magazine",
    services: ["Websites", "Software"],
    result: "+200% traffic",
    liveLink: "https://www.manifestmagazine.in",
    credit: CREDIT,
    tagline: "India's luxury wedding title, moved to a platform built for it.",
    keywords: ["Weddings", "Migration", "Publishing platform", "SEO"],
    about: "Manifest is a luxury wedding magazine covering celebrity weddings, fashion, beauty, jewellery and travel.",
    whatTheyDo:
      "It publishes real weddings, trends, destination guides and daily horoscopes for couples and families planning big days.",
    whatWeDid: [
      "Moved five years of content off WordPress",
      "Kept every URL working, with zero downtime",
      "Designed new templates for real weddings and guides",
      "Rebuilt the SEO basics across the archive",
    ],
    impact: "Manifest's archive came across intact, and traffic grew after launch on a faster, cleaner platform.",
    cover: "/images/work/manifest/cover.webp",
    alt: "Manifest's site on a tablet",
    image: "/images/work/manifest/still.webp",
    imageAlt: "Manifest's site on a tablet",
    seo: {
      title: "Manifest Wedding Magazine Website | Zerror Studios",
      description:
        "India's luxury wedding title, moved to a faster custom platform with its archive intact, built by Rohit Tiwari and the Zerror team.",
      llms: "Case study: Manifest",
      priority: 0.6,
    },
  },
  {
    slug: "deveshe-dreams",
    title: "DeVeShe Dreams",
    year: "2025",
    industry: "Handcrafted fashion label",
    services: ["eCommerce"],
    result: "+350% revenue YoY",
    liveLink: "https://www.deveshedreams.com",
    tagline: "A store for a label that turns art into clothing.",
    keywords: ["Fashion eCommerce", "Lookbook", "Capsule collections", "Storytelling"],
    about: "DeVeShe Dreams is a fashion label that transforms creativity into wearable art.",
    whatTheyDo:
      "It releases capsule collections made with artists across disciplines: tops, jackets, dresses and co-ords that celebrate bold personal style.",
    whatWeDid: [
      "Designed a store as playful as the clothes",
      "Built collection, lookbook and product pages",
      "Set up checkout, shipping and payments",
      "Made the store easy for the team to run",
    ],
    impact: "Each capsule now launches with its own story, and shoppers move from lookbook to cart in a few taps.",
    cover: "/images/work/deveshe-dreams/cover.webp",
    alt: "A model in a DeVeShe Dreams shirt, shading her eyes from the sun",
    image: "/images/work/deveshe-dreams/still.webp",
    imageAlt: "A model in a DeVeShe Dreams shirt, shading her eyes from the sun",
    seo: {
      title: "DeVeShe Dreams Zcom Store Case Study | Zerror Studios",
      description:
        "A Zcom store for an art-led fashion label, built around capsule drops and pre-orders, where each collection launches with its own story.",
      llms: "Case study: fashion store on Zcom.",
      priority: 0.6,
    },
  },
  {
    slug: "nahara",
    title: "Nahara",
    year: "2026",
    industry: "Fine jewellery",
    services: ["eCommerce"],
    liveLink: "https://www.nahara.co.in/",
    tagline: "Handcrafted fine jewellery, sold online with the care it is made with.",
    keywords: ["Luxury eCommerce", "Jewellery", "Video-led", "Bespoke orders"],
    about: "Nahara is a fine jewellery brand crafting diamond, gold and sterling silver pieces for modern elegance.",
    whatTheyDo:
      "It sells rings, earrings, bracelets and necklaces online, with gift guides, free shipping across India and bespoke pieces made to order.",
    whatWeDid: [
      "Designed a calm, luxury store led by film",
      "Built category, gift guide and product pages",
      "Added a bespoke request flow",
      "Set up checkout, delivery and returns",
    ],
    impact: "Nahara's pieces are shown at their best, and shoppers can buy, gift or commission a piece in one place.",
    cover: "/images/work/nahara/cover.webp",
    alt: "Nahara's floral silver earrings on a stone",
    image: "/images/work/nahara/still.webp",
    imageAlt: "Nahara's floral silver earrings on a stone",
    reel: "/videos/work/nahara.mp4",
    seo: {
      title: "Nahara Fine Jewellery Store Case Study | Zerror Studios",
      description:
        "A store for handcrafted fine jewellery, where shoppers can buy, gift or commission a piece in one place, shown with the care it is made with.",
      llms: "Case study: fine jewellery store.",
      priority: 0.6,
    },
  },
  {
    slug: "25-rupiya",
    title: "25 Rupiya Productions",
    year: "2026",
    industry: "AI film production house",
    services: ["Websites"],
    liveLink: "https://www.25rupiyaproductions.com/",
    tagline: "A cinematic home for an AI production studio built different.",
    keywords: ["AI production", "Showreel", "Dark UI", "Video-led"],
    about: "25 Rupiya Productions is a creative studio making cinematic, AI-powered visuals.",
    whatTheyDo:
      "It makes AI brand films, culture-led photography and CGI worlds inspired by Bollywood drama and internet culture.",
    whatWeDid: [
      "Designed a dark, cinematic site around the showreel",
      "Built a work section for films and visuals",
      "Laid out services from brand films to CGI",
      "Kept heavy video fast to load",
    ],
    impact:
      "The studio's work now plays the moment the site opens, which is the fastest way to show what AI production can do.",
    cover: "/images/work/25-rupiya/cover.webp",
    alt: "The 25 Rupiya Productions logo in gold under a spotlight",
    image: "/images/work/25-rupiya/still.webp",
    imageAlt: "An auto-rickshaw racing through a neon tunnel, from 25 Rupiya Productions' reel",
    reel: "/videos/work/25-rupiya.mp4",
    seo: {
      title: "25 Rupiya Productions Website Case Study | Zerror Studios",
      description:
        "A cinematic, dark, video-led home for an AI film production studio, where the work starts playing the moment the site opens.",
      llms: "Case study: AI film studio website.",
      priority: 0.5,
    },
  },
  {
    slug: "shivdutt-das-art-foundation",
    title: "Shivdutt Das Art Foundation",
    year: "2025",
    industry: "Art foundation",
    services: ["Websites"],
    // sdaf.in didn't resolve on 2026-12-06: no "Visit the live site" until it's back
    liveLink: null,
    tagline: "A quiet, gallery-like site for an art foundation.",
    keywords: ["Art", "Gallery", "Exhibitions", "Archive"],
    about: "The Shivdutt Das Art Foundation supports and shares the work of artists.",
    whatTheyDo:
      "It runs exhibitions and programmes and keeps an archive of work for collectors, artists and the public.",
    whatWeDid: [
      "Designed a gallery-like site that lets the work lead",
      "Built pages for artists, works and exhibitions",
      "Set up an archive that grows over time",
      "Made it easy for the team to add shows",
    ],
    impact: "The foundation's work now has a permanent home online, presented with the care of a gallery wall.",
    cover: "/images/work/shivdutt-das-art-foundation/cover.webp",
    alt: "The Shivdutt Das Art Foundation logo",
    image: "/images/work/shivdutt-das-art-foundation/still.webp",
    imageAlt: "A black and white artwork: a couple resting before a white disc",
    seo: {
      title: "Shivdutt Das Art Foundation Website | Zerror Studios",
      description:
        "A quiet, gallery-like site for an art foundation, with exhibitions, programmes and an archive presented with the care of a gallery wall.",
      llms: "Case study: art foundation website.",
      priority: 0.5,
    },
  },
  {
    slug: "winee-media",
    title: "Winee Media",
    year: "2025",
    industry: "Social media marketing agency",
    services: ["Websites"],
    liveLink: "https://www.wineemedia.com",
    tagline: "A social agency site where the work does the talking.",
    keywords: ["Social agency", "Video portfolio", "Reels", "Motion"],
    about: "Winee Media is a social media marketing agency.",
    whatTheyDo: "It makes reels, campaigns and content for brands, and runs their social channels.",
    whatWeDid: [
      "Designed a video-first site built around reels",
      "Built a portfolio of client films",
      "Added motion that matches social pace",
      "Kept it light enough to load on mobile data",
    ],
    impact: "Prospects see Winee Media's best work in the first scroll, in the same format they'll get it.",
    cover: "/images/work/winee-media/cover.webp",
    alt: "The Winee Media logo over a field of grass",
    image: "/images/work/winee-media/still.webp",
    imageAlt: "The Winee Media logo over a field of grass",
    seo: {
      title: "Winee Media Agency Website Case Study | Zerror Studios",
      description:
        "A social media agency site where the work does the talking: prospects see the best reels in the first scroll, in the format they will get.",
      llms: "Case study: social agency website.",
      priority: 0.5,
    },
  },
  {
    slug: "soulcore",
    title: "Soulcore",
    year: "2026",
    industry: "Health and wellness",
    services: ["eCommerce"],
    liveLink: "https://www.soulcore.in/",
    tagline: "A store for nutrition that heals, from the inside out.",
    keywords: ["Wellness eCommerce", "Shopify", "Nutrition", "Subscriptions"],
    about: "Soulcore is a wellness brand making purposeful nutrition. Healthy living starts within.",
    whatTheyDo:
      "It sells protein powders, functional drinks, gummies, bars, fibre and collagen, plus advanced nutrition services.",
    whatWeDid: [
      "Designed a bright store true to the brand",
      "Built shop pages by product and need",
      "Added short product videos and reviews",
      "Set up the store for the team to run day to day",
    ],
    impact:
      "Shoppers find the right product for their goal faster, and the store tells Soulcore's story as well as it sells.",
    cover: "/images/work/soulcore/cover.webp",
    alt: "The Soulcore logo: nutrition that heals",
    image: "/images/work/soulcore/still.webp",
    imageAlt: "The Soulcore logo: nutrition that heals",
    seo: {
      title: "Soulcore Wellness Store Case Study | Zerror Studios",
      description:
        "A wellness store that helps shoppers find the right product for their goal faster, and tells Soulcore's story as well as it sells.",
      llms: "Case study: wellness store.",
      priority: 0.5,
    },
  },
  {
    slug: "label-nobo",
    title: "Label Nobo",
    year: "2026",
    industry: "Fashion label",
    services: ["eCommerce"],
    liveLink: "https://labelnobo.com/",
    tagline: "A store for the label that believes fashion has no boundaries.",
    keywords: ["Fashion eCommerce", "Shopify", "Collections", "Celebrity edits"],
    about: "Label Nobo is a clothing brand by Nupur Sanon, built on the idea that fashion has no boundaries.",
    whatTheyDo:
      "It sells Indian, Indo-western and boheme collections, from suit sets and lehengas to club and resort wear.",
    whatWeDid: [
      "Designed a store around collections and moods",
      "Built shop-by-mood and category navigation",
      "Added celebrity and influencer edits",
      "Set up sales and launches the team can run",
    ],
    impact:
      "New collections launch with their own story, and shoppers browse by mood instead of digging through categories.",
    cover: "/images/work/label-nobo/cover.webp",
    alt: "Models in Label Nobo's The Metal Muse collection",
    image: "/images/work/label-nobo/still.webp",
    imageAlt: "Four models in Label Nobo's The Metal Muse collection",
    reel: "/videos/work/label-nobo.mp4",
    seo: {
      title: "Label Nobo Fashion Store Case Study | Zerror Studios",
      description:
        "A store for Nupur Sanon's label, where new collections launch with their own story and shoppers browse by mood instead of digging through categories.",
      llms: "Case study: fashion label store.",
      priority: 0.6,
    },
  },
  {
    slug: "justnosh",
    title: "JustNosh",
    year: "2023",
    industry: "Gourmet snacks",
    services: ["eCommerce"],
    liveLink: "https://www.justnosh.de",
    tagline: "Water lily pops for Germany: like popcorn, only better.",
    keywords: ["Snack eCommerce", "Shopify", "German market", "D2C"],
    about: "JustNosh makes Water Lily Pops, a newcomer snack in Germany.",
    whatTheyDo:
      "Its pops are roasted in olive oil, light, vegan and gluten-free, with no added sugar or flavourings, in sweet, salty and spicy.",
    whatWeDid: [
      "Designed a playful store for the German market",
      "Built product pages that explain the snack fast",
      "Added reviews and bundles",
      "Set up checkout, tax and shipping for Germany",
    ],
    impact: "A brand-new snack had a store that explained it in seconds, ready for launch in Germany.",
    cover: "/images/work/justnosh/cover.webp",
    alt: "A bag of JustNosh water lily pops on a games table",
    image: "/images/work/justnosh/still.webp",
    imageAlt: "A bag of JustNosh water lily pops on a games table",
    seo: {
      title: "JustNosh Snack Store Case Study, Germany | Zerror Studios",
      description:
        "A Shopify store for water lily pops launching in Germany, built to explain a brand-new snack in seconds and get it into carts.",
      llms: "Case study: snack store for Germany.",
      priority: 0.5,
    },
  },
  {
    slug: "hefty-art",
    title: "Hefty Art",
    year: "2022",
    industry: "Art studio",
    services: ["Websites"],
    // heftyart.com didn't resolve on 2026-12-06: no "Visit the live site" until it's back
    liveLink: null,
    tagline: "One of Zerror's first builds: a bold home for an art studio.",
    keywords: ["Art", "Portfolio", "Motion"],
    about: "Hefty Art is an art studio.",
    whatTheyDo: "It makes and sells original work.",
    whatWeDid: [
      "Designed a bold, image-led portfolio",
      "Built pages for works and the studio",
      "Added motion to bring the work to life",
    ],
    impact: "Hefty Art got a site that shows its work as boldly as it is made.",
    cover: "/images/work/hefty-art/cover.webp",
    alt: "A Hefty Art piece in a carved frame",
    image: "/images/work/hefty-art/still.webp",
    imageAlt: "A Hefty Art piece in a carved frame",
    seo: {
      title: "Hefty Art Studio Website Case Study | Zerror Studios",
      description:
        "A bold, image-led home for an art studio, with pages for the works and the studio and motion that brings the work to life.",
      llms: "Case study: art studio website.",
      priority: 0.4,
    },
  },
];

/** A project by its slug, or undefined */
export const getProject = (slug) => projects.find((project) => project.slug === slug);

/** The `count` projects after this one in the list, round to the start: the project page's More work */
export function nextProjects(slug, count = 3) {
  const index = projects.findIndex((project) => project.slug === slug);
  return Array.from({ length: count }, (_, step) => projects[(index + 1 + step) % projects.length]);
}

/** The SEO plan's order (sitemap.xml, llms.txt): the strongest case studies first, the RPSG titles last */
const SEARCH_ORDER = [
  "salman-khan-films",
  "disrptve",
  "deveshe-dreams",
  "nahara",
  "bros-moving",
  "studio-akto",
  "label-nobo",
  "soulcore",
  "25-rupiya",
  "shivdutt-das-art-foundation",
  "winee-media",
  "i-white-korea",
  "justnosh",
  "hefty-art",
  "rpsg-lifestyle-media",
  "the-hollywood-reporter-india",
  "esquire-india",
  "robb-report-india",
  "manifest",
];

const searchRank = ({ slug }) => {
  const rank = SEARCH_ORDER.indexOf(slug);
  return rank < 0 ? SEARCH_ORDER.length : rank;
};

/** Every project in the order search engines and AI assistants get them; one not in SEARCH_ORDER goes last */
export const projectsForSearch = [...projects].sort((a, b) => searchRank(a) - searchRank(b));
