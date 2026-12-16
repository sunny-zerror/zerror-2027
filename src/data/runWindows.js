import { teamGrid } from "@/data/team";

/**
 * How it usually runs on /expertise/websites: what a step's plus opens — one made-up project, Kiln
 * Coffee's new site, seen in the window of the app each step happens in
 * (components/sections/websites/run-windows/). The team are Zerror's own (names and roles from
 * team.js, no photos); Kiln, Maya and everything they say are made up.
 */

const CLIENT = "Kiln Coffee";
const DOMAIN = "kilncoffee.com";

/** A name's initials: its first and last words' first letters */
const initials = (name) => {
  const words = name.split(" ");
  return words.length > 1 ? words[0][0] + words[words.length - 1][0] : words[0][0];
};

/** A teammate by name, with their role from team.js — shown by their initials, no photo */
const zerrorian = (name) => {
  const person = teamGrid.find((member) => member?.name === name);
  return { name: person.name, role: person.role, initial: initials(person.name), team: true };
};

export const runWindows = {
  /** Mon, week 1: the kickoff call — questions asked, the brief filling in beside it */
  meet: {
    window: { name: "Meet", title: `Kickoff call with ${CLIENT}` },
    clock: "10:30",
    people: [
      { id: "maya", name: "Maya Rao", role: `Founder, ${CLIENT}`, initial: initials("Maya Rao") },
      { id: "rohit", ...zerrorian("Rohit Tiwari") },
      { id: "lingkan", ...zerrorian("Lingkan Mondal") },
      { id: "sunny", ...zerrorian("Sunny Kurmi") },
      { id: "mehak", ...zerrorian("Mehak Nayak") },
      { id: "you", name: "You", role: "Watching", initial: "Y" },
    ],
    /** The call as it goes: who speaks, what they say, and the note it adds to the brief */
    script: [
      { who: "rohit", line: "Tell us about Kiln. Who buys from you today?" },
      {
        who: "maya",
        line: "Regulars at the café, mostly. We want to sell our beans online.",
        note: { label: "Audience", text: "Café regulars first, then new buyers online" },
      },
      { who: "lingkan", line: "When someone opens the site, how should it feel?" },
      {
        who: "maya",
        line: "Warm and slow. Like walking in on a roasting morning.",
        note: { label: "Feel", text: "Warm, slow, roasted — not another clean white shop" },
      },
      { who: "sunny", line: "What does it have to do on day one?" },
      {
        who: "maya",
        line: "Coffee subscriptions. And a map to the café.",
        note: { label: "Day one", text: "Subscriptions, one-off orders, café map" },
      },
      { who: "lingkan", line: "Any brands you love the look of?" },
      {
        who: "maya",
        line: "Old roasters' packaging. Paper bags, stamps, hand-set type.",
        note: { label: "Look", text: "Paper, stamps, hand-set type" },
      },
      {
        who: "mehak",
        line: "That's plenty to start. You'll have a proposal on Wednesday.",
        note: { label: "Next", text: "Proposal with scope, timeline and price — Wednesday" },
      },
    ],
    reactions: ["👍", "☕", "🎉", "👏"],
  },

  /** Tue, weeks 1–2: three directions for the brand, one picked */
  directions: {
    window: { name: "Figma", title: `${CLIENT} — Three directions` },
    /** The site every later window shows, in the picked direction (components: KilnSite) */
    site: {
      brand: "Kiln",
      bar: "This week: Chikmagalur, washed — roasted Tuesday",
      links: ["Shop", "Subscribe", "Café"],
      cart: "Cart (0)",
      headline: "Roasted on Tuesday. On your table by Friday.",
      text: "Small-batch coffee from our roastery in Bengaluru, sent out the week it's roasted.",
      actions: ["Shop beans", "Visit the café"],
      stamp: "Roasted weekly · Bengaluru · ",
      shelf: "This week's coffee",
      products: [
        { name: "House blend", note: "Chocolate, toffee", price: "₹650" },
        { name: "Single origin", note: "Citrus, jasmine", price: "₹820" },
        { name: "Night owl decaf", note: "Cocoa, plum", price: "₹700" },
      ],
      add: "Add",
      subscribe: { title: "Never run out.", text: "Fresh beans every two weeks, from ₹1,100.", action: "Subscribe" },
    },
    /** The direction the later windows are drawn in */
    chosen: "roast",
    /**
     * Each direction: its colours (the page, its text, the accent, and a soft second shade), its
     * headings' face (font-accent, -primary or -mono) and its corners (px)
     */
    options: [
      {
        id: "roast",
        name: "Roast",
        line: "Warm and slow. Cream paper, dark roast, a serif with character.",
        colors: { page: "#f3ebdd", text: "#2b1a12", accent: "#b4532a", soft: "#e4d3b8", onAccent: "#fff8ee" },
        font: "accent",
        fontName: "Instrument Serif + Noto Sans",
        radius: 2,
      },
      {
        id: "bloom",
        name: "Bloom",
        line: "Bright and friendly. Fresh colour, round corners, a bold sans.",
        colors: { page: "#fff4ec", text: "#1f2a44", accent: "#ff6b4a", soft: "#ffd9c7", onAccent: "#ffffff" },
        font: "primary",
        fontName: "Rinter + Noto Sans",
        radius: 24,
      },
      {
        id: "night",
        name: "Night shift",
        line: "A late-night roastery. Dark, exact, a little technical.",
        colors: { page: "#101216", text: "#eef0f4", accent: "#c8f169", soft: "#23272f", onAccent: "#101216" },
        font: "mono",
        fontName: "IBM Plex Mono + Noto Sans",
        radius: 0,
      },
    ],
    picked: "Design starts Monday.",
  },

  /** Mon, weeks 2–3: every page as a wireframe, side by side on the canvas */
  wireframes: {
    window: { name: "Figma", title: `${CLIENT} — Wireframes` },
    file: "Kiln Coffee — Website",
    pages: ["Wireframes", "Design", "Prototype"],
    /** Each frame: its name, how wide it's drawn (phone or desktop), and what the page has to do */
    frames: [
      {
        id: "home",
        name: "Home",
        note: "What Kiln is, this week's roast, and the way to subscribe — before the first scroll.",
      },
      {
        id: "home-phone",
        name: "Home — phone",
        phone: true,
        note: "The same order on a phone. The cart and the menu stay one thumb away.",
      },
      { id: "shop", name: "Shop", note: "Every coffee on one page. Filter by taste, roast and brew method." },
      {
        id: "product",
        name: "Product",
        note: "Taste notes, the grind you need, and when it was roasted. One clear button.",
      },
      { id: "subscribe", name: "Subscribe", note: "Three plans side by side. Skip or pause any time, said up front." },
      { id: "cafe", name: "Café", note: "Where it is, when it's open, and what's on the counter today." },
    ],
    /** Comments pinned on the frames (by id) */
    comments: [
      { frame: "home", who: "Lingkan Mondal", text: "Subscribe sits right under the hero — it's the main ask." },
      { frame: "product", who: "Maya Rao", text: "Can we show the roast date this big? Regulars always ask." },
      {
        frame: "subscribe",
        who: "Sunny Kurmi",
        text: "Plans come from the store's API, so prices stay in sync.",
      },
    ],
  },

  /** Thu, weeks 2–3: the approved design, with its motion set out on a timeline */
  motion: {
    window: { name: "Figma", title: `${CLIENT} — Home, with motion` },
    /** The layers that move as the page opens, in ms */
    layers: [
      {
        id: "headline",
        name: "Headline",
        effect: "Rise in",
        from: "Y +32, 0%",
        to: "Y 0, 100%",
        delay: 0,
        duration: 900,
      },
      { id: "text", name: "Intro", effect: "Fade up", from: "Y +16, 0%", to: "Y 0, 100%", delay: 150, duration: 700 },
      {
        id: "actions",
        name: "Buttons",
        effect: "Fade up",
        from: "Y +16, 0%",
        to: "Y 0, 100%",
        delay: 300,
        duration: 700,
      },
      {
        id: "art",
        name: "Hero bag",
        effect: "Settle",
        from: "Scale 112%, 0%",
        to: "Scale 100%, 100%",
        delay: 0,
        duration: 1200,
      },
      {
        id: "stamp",
        name: "Stamp",
        effect: "Roll in",
        from: "Rotate −90°, 60%",
        to: "Rotate 0°, 100%",
        delay: 400,
        duration: 1400,
      },
      {
        id: "products",
        name: "Products",
        effect: "Stagger up",
        from: "Y +32, 0%",
        to: "Y 0, 100%",
        delay: 600,
        duration: 900,
      },
    ],
    easing: { name: "Ease out expo", curve: "0.22, 1, 0.36, 1" },
    note: "Everything settles within two seconds. Nothing waits for an animation before it can be used.",
  },

  /**
   * Tue, weeks 3–5: the same team builds it. Code lines are marked up for colour as
   * ‹kind|text› — k keyword, s string, t tag or component, a attribute, f function, c comment.
   */
  code: {
    window: { name: "VS Code", title: "kiln-coffee — Hero.jsx" },
    project: "kiln-coffee",
    branch: "main",
    preview: `preview.${DOMAIN}`,
    /** Who's in the file with you (team.js) */
    liveShare: "Sunny, Ayush",
    tree: [
      { name: "app", folder: true, depth: 0 },
      { name: "layout.js", depth: 1 },
      { name: "page.js", depth: 1, file: "page" },
      { name: "components", folder: true, depth: 0 },
      { name: "Hero.jsx", depth: 1, file: "hero" },
      { name: "Products.jsx", depth: 1, file: "products" },
      { name: "data", folder: true, depth: 0 },
      { name: "roasts.js", depth: 1 },
      { name: "package.json", depth: 0 },
    ],
    files: {
      hero: {
        name: "Hero.jsx",
        typed: true,
        lines: [
          '‹k|import› Image ‹k|from› ‹s|"next/image"›;',
          '‹k|import› Button ‹k|from› ‹s|"@/components/ui/Button"›;',
          "",
          "‹k|export› ‹k|default› ‹k|function› ‹f|Hero›({ roast }) {",
          "  ‹k|return› (",
          '    <‹t|section› ‹a|className›=‹s|"hero"› ‹a|data-reveal›>',
          "      <‹t|h1› ‹a|data-heading-effect›>",
          "        Roasted on Tuesday. On your table by Friday.",
          "      </‹t|h1›>",
          "      <‹t|p›>Small-batch coffee from our roastery in Bengaluru.</‹t|p›>",
          '      <‹t|Button› ‹a|href›=‹s|"/shop"›>Shop beans</‹t|Button›>',
          "      <‹t|Image› ‹a|src›={roast.bag} ‹a|alt›={roast.name} ‹a|priority› />",
          "    </‹t|section›>",
          "  );",
          "}",
        ],
      },
      page: {
        name: "page.js",
        lines: [
          '‹k|import› Hero ‹k|from› ‹s|"@/components/Hero"›;',
          '‹k|import› Products ‹k|from› ‹s|"@/components/Products"›;',
          '‹k|import› { roasts } ‹k|from› ‹s|"@/data/roasts"›;',
          "",
          "‹c|// This week's roast leads, the rest follow›",
          "‹k|export› ‹k|default› ‹k|function› ‹f|Home›() {",
          "  ‹k|const› roast = roasts.‹f|find›((item) => item.current);",
          "  ‹k|return› (",
          "    <>",
          "      <‹t|Hero› ‹a|roast›={roast} />",
          "      <‹t|Products› ‹a|items›={roasts} />",
          "    </>",
          "  );",
          "}",
        ],
      },
      products: {
        name: "Products.jsx",
        lines: [
          '‹k|import› ProductCard ‹k|from› ‹s|"./ProductCard"›;',
          "",
          "‹k|export› ‹k|default› ‹k|function› ‹f|Products›({ items }) {",
          "  ‹k|return› (",
          '    <‹t|ul› ‹a|className›=‹s|"products"› ‹a|data-reveal›=‹s|"stagger"›>',
          "      {items.‹f|map›((item) => (",
          "        <‹t|li› ‹a|key›={item.name}>",
          "          <‹t|ProductCard› {...item} />",
          "        </‹t|li›>",
          "      ))}",
          "    </‹t|ul›>",
          "  );",
          "}",
        ],
      },
    },
    terminal: {
      start: ["$ npm run dev", "▲ Next.js 16 — Local: http://localhost:3000", "✓ Ready in 1.4s"],
      saved: "✓ Compiled / in 380ms",
    },
    shared: "Preview updated. Maya sees it on the live link.",
  },

  /** Wed, weeks 5–6: tested and set up for search — a Lighthouse run on the finished site */
  lighthouse: {
    window: { name: "Chrome", title: `${DOMAIN} — Lighthouse` },
    url: DOMAIN,
    steps: ["Loading the page", "Measuring speed", "Checking accessibility", "Checking search setup"],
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
      { name: "Cumulative Layout Shift", value: "0.001" },
      { name: "Speed Index", value: "0.9 s" },
    ],
    search: [
      "A title and description on every page",
      "Structured data: the business, its café, every product",
      "sitemap.xml and robots.txt",
      "Alt text on every image",
      "A canonical link on every page",
      "A share image for every page",
    ],
    result: {
      site: CLIENT,
      title: "Kiln Coffee — Small-batch coffee, roasted in Bengaluru",
      url: `https://${DOMAIN}`,
      text: "Fresh beans roasted every Tuesday and sent out the same week. Shop single origins and blends, start a subscription, or visit the café in Indiranagar.",
    },
  },

  /** Thu, weeks 5–6: launched — the deploy, stage by stage, and the domain going live */
  deploy: {
    window: { name: "AWS Amplify", title: "kiln-coffee — Production" },
    app: "kiln-coffee",
    branch: "main",
    commit: "4f2c1ad",
    region: "ap-south-1 (Mumbai)",
    domain: DOMAIN,
    /** The stages, and the log lines each one writes (ms after the stage starts) */
    stages: [
      { name: "Provision", time: "4s", log: ["Starting a build machine in ap-south-1"] },
      {
        name: "Build",
        time: "48s",
        log: [
          "Cloning kiln-coffee/web at main (4f2c1ad)",
          "npm ci — 312 packages installed",
          "next build",
          "✓ Compiled successfully",
          "✓ 14 pages generated",
        ],
      },
      { name: "Test", time: "12s", log: ["Every page loads — 14 of 14", "Links checked — none broken"] },
      {
        name: "Deploy",
        time: "9s",
        log: ["Uploading to the CDN", `${DOMAIN} — SSL certificate valid`, `✓ Live at https://${DOMAIN}`],
      },
    ],
    domains: [
      { host: DOMAIN, status: "Live" },
      { host: `www.${DOMAIN}`, status: `Redirects to ${DOMAIN}` },
    ],
  },

  /** After: the site's live — 30 days of free fixes, then monthly care */
  care: {
    window: { name: "Chrome", title: `${DOMAIN} — Care` },
    url: DOMAIN,
    daysLeft: 23,
    days: 30,
    fixes: [
      { text: "Menu overlapped the logo on small phones", took: "Fixed in 3 hours" },
      { text: "Second café address added to the footer", took: "Done in 1 day" },
      { text: "Typo in the subscription email", took: "Fixed in 40 minutes" },
    ],
    reply: "Got it. We're on it — you'll hear back within a working day.",
    after: "After 30 days: monthly care — updates, backups, uptime checks and small changes.",
  },
};
