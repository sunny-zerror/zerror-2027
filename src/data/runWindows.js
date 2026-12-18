import { teamGrid } from "@/data/team";

/**
 * How it usually runs on /expertise/websites: what a step opens — one made-up shop, nobo., seen in
 * the app each step happens in (components/sections/websites/run-windows/), as the live site has
 * them. The team are Zerror's own (names and roles from team.js, no photos); nobo., Rahul and what
 * they say are made up. Each window's `summary` is what a screen reader hears in place of the picture.
 */

const DOMAIN = "nobo-official.com";
const PHOTOS = "/images/websites/run";

/** A teammate by name, with their role from team.js — shown by their first letter, no photo */
const zerrorian = (id, name) => {
  const person = teamGrid.find((member) => member?.name === name);
  return { id, name: person.name, role: person.role, initial: person.name[0], team: true };
};

/** A photo of nobo.'s, by file name */
const photo = (file, alt) => ({ image: `${PHOTOS}/${file}.webp`, alt });

const products = {
  denim: {
    name: "Denim shirt dress",
    price: "₹ 4,500",
    tag: "New",
    ...photo("denim-dress", "A short denim shirt dress"),
  },
  tee: { name: "Everyday tee", price: "₹ 1,800", ...photo("black-tee", "A black T-shirt on a hanger") },
  red: {
    name: "Red floral dress",
    price: "₹ 6,900",
    tag: "Sold out",
    ...photo("red-dress", "A red floral dress with a belt"),
  },
  blouse: { name: "Off-shoulder blouse", price: "₹ 3,900", ...photo("white-blouse", "A pale off-shoulder blouse") },
  poncho: { name: "Knit poncho", price: "₹ 3,200", ...photo("knit-poncho", "A cream knit poncho on a hanger") },
  jacket: {
    name: "Leather biker jacket",
    price: "₹ 14,500",
    ...photo("leather-jacket", "A black leather jacket on a hanger"),
  },
  tees: { name: "Cotton tee, six colours", price: "₹ 1,200", ...photo("folded-tees", "Folded tees in six colours") },
  trousers: {
    name: "Relaxed pink trousers",
    price: "₹ 3,600",
    ...photo("pink-trousers", "Pink trousers with a drawstring waist"),
  },
};

/** nobo.'s site, as the design and build windows draw it (run-windows/Shop.jsx) */
export const shop = {
  name: "nobo.",
  domain: DOMAIN,
  bar: ["Free shipping on all orders", "10% off your first order: NOBO10", "Free returns within 30 days"],
  links: ["Shop", "Collections", "New in", "Our world"],
  bag: 2,
  hero: {
    title: "The New Standard.",
    text: "Everyday pieces in natural fabrics, made to be worn for years.",
    action: "Shop now",
    ...photo("rack", "Rails of linen and cotton shirts in a warmly lit shop"),
  },
  shelf: "New this week",
  more: "View all",
  products: [products.denim, products.tee, products.red, products.blouse],
  bestsellers: { title: "Bestsellers", items: [products.poncho, products.jacket, products.tees, products.trousers] },
  /** A product's page (the Product frames) */
  product: {
    ...products.denim,
    crumbs: ["Women", "Dresses"],
    colour: "Washed blue",
    sizes: ["XS", "S", "M", "L", "XL"],
    size: "M",
    text: "A shirt dress in soft washed denim: buttons all the way down, short sleeves and a waist that sits just right.",
    action: "Add to bag",
    details: ["Fabric and care", "Size and fit", "Shipping and returns"],
  },
  /** A collection's page (the Shop frames) */
  collection: { title: "Women", count: "48 pieces", filters: ["Category", "Size", "Colour", "Price"], sort: "Newest" },
};

/**
 * nobo.'s live site, as the Care window shows it (run-windows/LiveSite.jsx): the full homepage as it
 * went live — numbered chapters, each with its label
 */
export const liveSite = {
  name: "nobo.",
  links: ["Shop", "Collections", "Journal", "Our world"],
  bag: 2,
  hero: {
    season: "SS—27 Collection",
    lines: ["The New", "Standard."],
    text: "Everyday pieces in natural fabrics, made to be worn for years.",
    fabrics: "Linen · Cotton · Wool",
    scroll: "Scroll to explore",
    badge: "Made in Mumbai · Since 2019 · ",
    ...photo("rack", "Rails of linen and cotton shirts in a warmly lit shop"),
  },
  marquee: ["Linen", "Cotton", "Wool", "Made to last", "Cut in Mumbai"],
  manifesto: {
    label: "(01) — Our idea",
    /** The words, and the photos set into the line after the word at each index */
    text: "Clothes that outlive the season. Cut and sewn in our Mumbai studio, in fabrics you can trace back to the farm — made to be worn, washed and worn again.",
    photos: [
      { after: 4, ...photo("essentials", "Sage tees on hangers") },
      { after: 18, ...photo("knit-flatlay", "A knit and jeans laid out") },
    ],
  },
  newIn: {
    label: "(02) — New this week",
    title: "New in",
    more: "View all",
    items: Object.values(products),
  },
  categories: {
    label: "(03) — Shop by",
    title: "Find your fit.",
    text: "Three edits, one idea: pieces you'll reach for every day.",
    action: "Shop",
    items: [
      { name: "Women", count: "48 pieces", ...photo("women", "A woman in a check coat on a city street") },
      { name: "Men", count: "32 pieces", ...photo("men", "A man in a plain white tee") },
      { name: "Essentials", count: "18 pieces", ...photo("essentials", "Sage-green tees on wooden hangers") },
    ],
  },
  story: {
    label: "(04) — Our world",
    title: "Made in Mumbai, worn for years.",
    text: "Every piece is cut and sewn in our own studio by people we know by name, in linen, cotton and wool we can trace back to the farm.",
    action: "Read our story",
    ...photo("store", "Inside nobo.'s store: rails of clothes under warm lights"),
    stats: [
      { value: 12, suffix: "", label: "Tailors in our studio" },
      { value: 100, suffix: "%", label: "Natural fibres" },
      { value: 30, suffix: "", label: "Days of free returns" },
    ],
  },
  bestsellers: {
    label: "(05) — Bestsellers",
    title: "Most loved",
    more: "View all",
    action: "Quick add",
    items: [products.poncho, products.jacket, products.tees, products.trousers],
  },
  lookbook: {
    label: "(06) — Worn by you",
    title: "@nobo.official",
    photos: [
      photo("women", "Check coat, worn in the city"),
      photo("knit-poncho", "The knit poncho"),
      photo("red-dress", "The red floral dress"),
      photo("store", "The Mumbai store"),
      photo("denim-dress", "The denim shirt dress"),
      photo("knit-flatlay", "A knit, jeans and tulips laid out on a bed"),
    ],
  },
  footer: {
    title: "Join the list.",
    text: "10% off your first order, and first look at every drop.",
    placeholder: "Your email",
    columns: [
      { title: "Shop", links: ["Women", "Men", "Essentials", "Gift cards"] },
      { title: "Help", links: ["Shipping", "Returns", "Size guide", "Contact"] },
      { title: "Follow", links: ["Instagram", "Pinterest", "YouTube"] },
    ],
    legal: "© 2026 nobo.",
    city: "Mumbai — 16:12 IST",
    credit: "Site by Zerror Studios",
  },
};

export const runWindows = {
  /** Mon, week 1: the kickoff call */
  meet: {
    window: { name: "Meet", title: "Kickoff call with nobo." },
    summary:
      "A video call: nobo.'s founder tells our designer, developers and manager about the brand, while the chat fills in.",
    meeting: "Kickoff: nobo.",
    clock: "10:30",
    people: [
      { id: "rahul", name: "Rahul Sharma", role: "Founder, nobo.", initial: "R" },
      zerrorian("lingkan", "Lingkan Mondal"),
      zerrorian("sunny", "Sunny Kurmi"),
      zerrorian("mehak", "Mehak Nayak"),
      zerrorian("ayush", "Ayush Kumar Ahirwar"),
    ],
    /** The captions, one line at a time */
    captions: [
      { who: "rahul", line: "We make everyday clothes in natural fabrics. Most of it sells in our Mumbai store." },
      { who: "lingkan", line: "How should the site feel when someone opens it?" },
      { who: "rahul", line: "Calm and premium, like walking into the store." },
      { who: "sunny", line: "And what does it need to do on day one?" },
      { who: "rahul", line: "Sell well on phones. Most of our buyers find us on Instagram." },
      { who: "ayush", line: "Then we'll keep checkout to one page, and orders will sync with your store's stock." },
      { who: "mehak", line: "Perfect. You'll have a proposal on Wednesday." },
    ],
    /** The in-call messages: the first three are there, then one more with each caption */
    chat: [
      { who: "mehak", text: "Welcome, Rahul! We're recording, so nothing gets lost." },
      { who: "rahul", text: "Sharing our lookbook and last season's best sellers.", file: "nobo-lookbook.pdf" },
      { who: "lingkan", text: "Love the earthy colours in this." },
      { who: "sunny", text: "Is the shop on Shopify today?" },
      { who: "rahul", text: "Yes, but we've outgrown the theme." },
      { who: "ayush", text: "Can you share read access to the store? I'll check the product data." },
      { who: "rahul", text: "Sent you an invite just now.", file: "nobo-products.csv" },
      { who: "lingkan", text: "Any sites you love the feel of? Drop links here." },
      { who: "rahul", text: "Aesop and Toast. Calm, lots of space." },
      { who: "mehak", text: "Noted. Proposal by Wednesday." },
    ],
  },

  /** Tue, weeks 1–2: two to four directions, side by side */
  directions: {
    window: { name: "Figma", title: "nobo. — Directions" },
    summary: "Three style directions for nobo., each with a mood photo, its colours, type and buttons.",
    file: "nobo. — Directions",
    sample: { title: "The New Standard.", text: "Everyday pieces in natural fabrics.", action: "Shop now" },
    /**
     * Each: its mood photo, its headings' face (font-accent, -primary or -mono), its colours, the
     * one its buttons are in and their shape
     */
    options: [
      {
        name: "Quiet",
        note: "Calm and editorial. Lots of white.",
        ...photo("rail", "A hanging rail of pale clothes against a white wall"),
        font: "accent",
        fontName: "Instrument Serif",
        colors: ["#111111", "#ffffff", "#f5f5f3", "#d8d2c4", "#6b6b6b"],
        accent: "#111111",
        button: "square",
      },
      {
        name: "Bold",
        note: "Big type, one strong colour.",
        ...photo("red-dress", "A red floral dress against a mustard wall"),
        font: "primary",
        fontName: "Rinter",
        colors: ["#111111", "#ffffff", "#e2412f", "#f6d7cf", "#2a2a2a"],
        accent: "#e2412f",
        button: "pill",
      },
      {
        name: "Studio",
        note: "Precise and grid-led.",
        ...photo("folded-tees", "Folded tees in a neat grid"),
        font: "mono",
        fontName: "IBM Plex Mono",
        colors: ["#1b1d22", "#eef0f3", "#3b5bdb", "#c9d1e3", "#ffffff"],
        accent: "#3b5bdb",
        button: "outline",
      },
    ],
    /** A comment pinned on the first direction */
    comment: { who: "Rahul Sharma", initial: "R", text: "This one feels like us." },
    /** The Design panel: the first direction's styles */
    panel: [
      {
        title: "Colour styles",
        rows: [
          ["Ink", "#111111"],
          ["Paper", "#FFFFFF"],
          ["Stone", "#F5F5F3"],
          ["Sand", "#D8D2C4"],
          ["Ash", "#6B6B6B"],
        ],
      },
      {
        title: "Text styles",
        rows: [
          ["Display", "64 / 64"],
          ["Heading", "32 / 40"],
          ["Body", "16 / 24"],
        ],
      },
    ],
  },

  /** Mon, weeks 2–3: every page, as a wireframe */
  wireframes: {
    window: { name: "Figma", title: "nobo. — Wireframes" },
    summary:
      "A Figma file: nobo.'s pages as black-and-white wireframes — home on a desktop and a phone, a collection and a product.",
    file: "nobo. — Website",
    pages: ["Wireframes", "Design"],
    page: "Wireframes",
    layers: ["Home", "Home — Phone", "Shop", "Product", "Cart", "Checkout", "About", "Contact"],
    frames: {
      home: "Home — Desktop",
      phone: "Home — Phone",
      collection: "Shop — Desktop",
      product: "Product — Desktop",
    },
    /** A teammate's cursor on the canvas, and a comment pinned on the home frame */
    cursor: "Lingkan",
    comment: { who: "Rahul Sharma", initial: "R", text: "Can the hero show the new linen drop?" },
    panel: [
      {
        title: "Frame",
        rows: [
          ["W", "1280"],
          ["H", "960"],
        ],
      },
      {
        title: "Layout grid",
        rows: [
          ["Columns", "12"],
          ["Gutter", "24"],
          ["Margin", "48"],
        ],
      },
      { title: "Fill", rows: [["Background", "#FFFFFF"]] },
      { title: "Export", rows: [["Format", "PNG · 2x"]] },
    ],
  },

  /** Thu, weeks 2–3: the approved design, with its motion planned in */
  motion: {
    window: { name: "Figma", title: "nobo. — Approved design" },
    summary:
      "The approved design in Figma, with its motion set on it: a product opens its page with a smart animate, and content fades up as you scroll.",
    file: "nobo. — Website",
    pages: ["Wireframes", "Design"],
    page: "Design",
    layers: ["Header", "Hero", "New this week", "Product card", "Footer"],
    /** The layer the prototype panel is about */
    layer: "Product card",
    frames: { home: "Home — Desktop", phone: "Home — Phone", product: "Product — Desktop" },
    flow: "Flow 1",
    panel: [
      {
        title: "Interaction",
        rows: [
          ["On tap", "Navigate to"],
          ["Destination", "Product"],
          ["Animation", "Smart animate"],
          ["Easing", "Ease out"],
          ["Duration", "600 ms"],
        ],
      },
      { title: "While scrolling", rows: [["New this week", "Fade up"]] },
    ],
  },

  /**
   * Tue, weeks 3–5: the same team builds it. Code lines are marked up for colour as
   * ‹kind|text› — k keyword, s string, t tag or component, a attribute, f function.
   */
  code: {
    window: { name: "VS Code", title: "nobo-web — Hero.jsx" },
    summary:
      "VS Code: the homepage's hero being built, with a phone preview of it beside the code and the dev server running below.",
    project: "nobo-web",
    branch: "main",
    changes: 3,
    preview: "localhost:3000",
    tree: [
      { name: "app", folder: true, depth: 0 },
      { name: "layout.js", depth: 1 },
      { name: "page.js", depth: 1 },
      { name: "globals.css", depth: 1 },
      { name: "components", folder: true, depth: 0 },
      { name: "Header.jsx", depth: 1 },
      { name: "Hero.jsx", depth: 1, open: true, changed: true },
      { name: "ProductCard.jsx", depth: 1, changed: true },
      { name: "Footer.jsx", depth: 1 },
      { name: "data", folder: true, depth: 0 },
      { name: "products.js", depth: 1, changed: true },
      { name: "public", folder: true, depth: 0, closed: true },
      { name: "next.config.mjs", depth: 0 },
      { name: "package.json", depth: 0 },
    ],
    tabs: ["Hero.jsx", "ProductCard.jsx", "page.js"],
    crumbs: ["components", "Hero.jsx", "Hero"],
    /** The line the cursor is on (from 1) */
    cursor: 9,
    lines: [
      '‹k|import› Image ‹k|from› ‹s|"next/image"›;',
      '‹k|import› Button ‹k|from› ‹s|"@/components/Button"›;',
      "",
      "‹k|export› ‹k|default› ‹k|function› ‹f|Hero›() {",
      "  ‹k|return› (",
      '    <‹t|section› ‹a|className›=‹s|"hero"›>',
      '      <‹t|div› ‹a|className›=‹s|"hero-text"› ‹a|data-reveal›>',
      "        <‹t|h1›>The New Standard.</‹t|h1›>",
      "        <‹t|p›>Everyday pieces in natural fabrics.</‹t|p›>",
      '        <‹t|Button› ‹a|href›=‹s|"/shop"›>Shop now</‹t|Button›>',
      "      </‹t|div›>",
      '      <‹t|Image› ‹a|src›=‹s|"/rack.webp"› ‹a|alt›=‹s|"The new collection"› ‹a|fill› ‹a|priority› />',
      "    </‹t|section›>",
      "  );",
      "}",
    ],
    terminal: [
      { text: "$ npm run dev" },
      { text: "▲ Next.js 16 — Local: http://localhost:3000" },
      { text: "✓ Ready in 1.2s", good: true },
      { text: "○ Compiling / …" },
      { text: "✓ Compiled / in 412ms", good: true },
    ],
  },

  /** Wed, weeks 5–6: tested and set up for search */
  lighthouse: {
    window: { name: "Chrome", title: "Lighthouse — nobo-official.com" },
    summary:
      "A Lighthouse report for the finished site: 98 for performance and 100 for accessibility, best practices and SEO, and how it shows on Google.",
    url: DOMAIN,
    captured: "18 Dec 2026, 4:12 pm · Emulated Moto G Power · Lighthouse 12.3",
    scores: [
      { name: "Performance", value: 98 },
      { name: "Accessibility", value: 100 },
      { name: "Best practices", value: 100 },
      { name: "SEO", value: 100 },
    ],
    metrics: [
      { name: "First Contentful Paint", value: "0.6 s" },
      { name: "Largest Contentful Paint", value: "1.1 s" },
      { name: "Total Blocking Time", value: "10 ms" },
      { name: "Cumulative Layout Shift", value: "0" },
      { name: "Speed Index", value: "0.9 s" },
    ],
    /** The page loading, frame by frame: how much of it is drawn by then (0–1), and when */
    filmstrip: [
      { shown: 0, time: "0.1 s" },
      { shown: 0.12, time: "0.3 s" },
      { shown: 0.55, time: "0.5 s" },
      { shown: 1, time: "0.7 s" },
      { shown: 1, time: "0.9 s" },
      { shown: 1, time: "1.1 s" },
    ],
    checks: [
      "Title and meta description on every page",
      "Structured data is valid",
      "Every image has alt text",
      "sitemap.xml and robots.txt",
    ],
    result: {
      site: "nobo.",
      url: `https://${DOMAIN}`,
      title: "nobo. — Everyday clothes in natural fabrics",
      text: "Shirts, dresses and tees in linen and cotton, made in Mumbai. Free shipping on all orders and free returns within 30 days.",
      links: ["Women", "New in", "Our world", "Contact"],
    },
  },

  /** Thu, weeks 5–6: launched */
  deploy: {
    window: { name: "AWS Amplify", title: "nobo-web — main" },
    summary: "AWS Amplify: the site builds, deploys and goes live at nobo-official.com.",
    app: "nobo-web",
    branch: "main",
    commit: "4f2c1ad",
    message: "Launch: home, shop and product pages",
    domain: DOMAIN,
    deployment: "Deployment 14",
    nav: [
      "Overview",
      "Custom domains",
      "Build settings",
      "Environment variables",
      "Monitoring",
      "Rewrites and redirects",
    ],
    /** The steps, how long each took, and the lines each writes to the log */
    steps: [
      {
        name: "Build",
        time: "1m 04s",
        log: [
          "Cloning nobo-web at main (4f2c1ad)",
          "npm ci — 312 packages installed",
          "✓ next build — 24 pages generated",
        ],
      },
      { name: "Deploy", time: "14s", log: ["Uploading to the CDN", "✓ Cache invalidated in 12 regions"] },
      { name: "Verify", time: "6s", log: ["Every page loads — 24 of 24", `✓ Live at https://${DOMAIN}`] },
    ],
    domains: [
      { host: DOMAIN, status: "Available", ssl: "SSL active" },
      { host: `www.${DOMAIN}`, status: "Redirects", ssl: `To ${DOMAIN}` },
    ],
  },

  /** After: live, with 30 days of free fixes */
  care: {
    window: { name: "Chrome", title: "nobo-official.com" },
    summary:
      "The finished site, live at nobo-official.com — home, categories, new pieces, the story, bestsellers, newsletter and footer — with 23 of its 30 days of free fixes left.",
    url: DOMAIN,
    care: "Free fixes: 23 days left",
  },
};
