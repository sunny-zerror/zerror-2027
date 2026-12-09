/*
 * The eCommerce page's Zcom chapters: the three problems every store has (each with the `shape`
 * the page's particles turn into for it — src/lib/webgl/shapes.js — and `alt`, what that shows),
 * and Meet Zcom's six cards — what Zcom
 * adds, each with its art (public/images/ecommerce/meet-zcom/), and for two of them the chat they
 * show, as live text.
 */

export const storeProblems = [
  {
    shape: "store",
    alt: "One store between identical boxes, built from the same template",
    lines: ["Every store looks the same.", "Same themes, same layouts."],
  },
  {
    shape: "terminal",
    alt: "A card payment and a long bill, all before the first sale",
    lines: ["You pay before you sell.", "Theme, apps, developer, upfront."],
  },
  {
    shape: "assistant",
    alt: "An assistant over its pedestal, waiting to be asked",
    lines: ["Nobody acts on your data.", "The numbers sit there, unread."],
  },
];

/**
 * Meet Zcom's cards, in the track's order. `size` picks the card's frame (MeetZcom); `light`
 * cards have dark text over a pale ground, their `image` set in a corner.
 *
 * A dark card's `art` covers it (public/images/ecommerce/meet-zcom/), on a canvas of `width` ×
 * `height` px: `back`, the picture with its movable things taken out, and under the pointer —
 *   `parts`   the things themselves, each a cut-out at { x, y, w, h } that goes `move` px ([x, y])
 *             and turns `turn` degrees;
 *   `ring`    …or all go round the point `at`, `turn` degrees, each staying upright;
 *   `lights`  screens that take turns going dark, each the four corners of one.
 */
export const zcomCards = [
  {
    tag: "Custom design",
    title: ["Made only", "for you."],
    line: "Designed by our team around your brand. Never a theme.",
    alt: "Four puzzle pieces fitting together: your brand, your store, your customers, your products",
    size: "wide",
    art: {
      width: 1600,
      height: 1050,
      back: "custom-design-back",
      parts: [
        { file: "custom-design-customers", x: 824, y: 485, w: 351, h: 336, move: [-70, 44], turn: -4 },
        { file: "custom-design-products", x: 1080, y: 489, w: 341, h: 395, move: [52, 70], turn: 4 },
        { file: "custom-design-brand", x: 888, y: 260, w: 350, h: 304, move: [-48, -58], turn: -5 },
        { file: "custom-design-store", x: 1217, y: 176, w: 323, h: 320, move: [70, -64], turn: 8 },
      ],
    },
  },
  {
    tag: "Zero upfront",
    title: ["₹0 to start."],
    line: "One monthly plan covers the rest. Nothing to pay before you sell.",
    tags: ["Design", "Build", "Hosting", "Updates"],
    alt: "A glossy blue zero standing on a long receipt",
    size: "tall",
    art: {
      width: 960,
      height: 1280,
      back: "zero-upfront-back",
      parts: [{ file: "zero-upfront-zero", x: 375, y: 517, w: 344, h: 442, move: [0, -50], turn: -4 }],
    },
  },
  {
    tag: "Ask Zcom",
    title: ["Ask your store", "anything."],
    image: "ask",
    alt: "Zcom's assistant: a dotted blue sphere with two glowing eyes",
    size: "ask",
    light: true,
    chat: {
      title: "Zcom AI",
      note: "sees your store",
      messages: [
        ["you", "How did sales go this week?"],
        ["store", "₹2.4L, up 18% on last week. Linen shirts led, mostly from Instagram."],
        ["you", "Anything running low?"],
        ["store", "Linen shirt (S) and the tote bag: 4 left each. Want a restock list?"],
      ],
      placeholder: "Ask anything…",
    },
  },
  {
    tag: "Works with your AI",
    title: ["Run it", "by chat."],
    line: "Add products and launch a sale from Claude or ChatGPT.",
    image: "chat",
    alt: "A claw holding two tiles: Claude's mark and ChatGPT's",
    size: "chat",
    light: true,
    chat: {
      tabs: ["Claude", "ChatGPT"],
      messages: [
        ["you", "Start a 20% sale on summer dresses this weekend."],
        ["store", "Set for Saturday and Sunday. 18 products updated."],
      ],
      placeholder: "Message your store…",
    },
  },
  {
    tag: "Your team",
    title: ["Your team,", "built in."],
    line: "Ask for a change. Our designers and developers ship it.",
    alt: "Two pixel signs on a pole: a pencil and a code bracket",
    size: "team",
    art: {
      width: 1536,
      height: 1024,
      back: "team",
      lights: [
        [
          [742, 148],
          [954, 120],
          [955, 358],
          [742, 388],
        ],
        [
          [1132, 505],
          [1332, 526],
          [1332, 768],
          [1132, 753],
        ],
      ],
    },
  },
  {
    tag: "Everything connected",
    title: ["The essentials,", "built in."],
    line: "Reviews, search and support chat are included. Payment and shipping apps connect for free.",
    alt: "Coins with a star, a tag, a bag and a search glass, rising in a ring",
    size: "square",
    art: {
      width: 1200,
      height: 1200,
      back: "essentials-back",
      ring: { at: [888, 868], turn: 45 },
      parts: [
        { file: "essentials-coin-1", x: 708, y: 972, w: 150, h: 155 },
        { file: "essentials-coin-2", x: 611, y: 837, w: 142, h: 150 },
        { file: "essentials-coin-3", x: 645, y: 684, w: 133, h: 145 },
        { file: "essentials-coin-4", x: 767, y: 596, w: 140, h: 145 },
        { file: "essentials-coin-5", x: 915, y: 632, w: 135, h: 144 },
        { file: "essentials-coin-6", x: 1013, y: 732, w: 141, h: 155 },
        { file: "essentials-coin-7", x: 1004, y: 895, w: 146, h: 147 },
        { file: "essentials-coin-8", x: 874, y: 1004, w: 150, h: 151 },
      ],
    },
  },
];
