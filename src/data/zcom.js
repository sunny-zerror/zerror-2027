/*
 * The eCommerce page's Zcom chapters, one story (the website copy, 2026-12-18): the three problems
 * every store has (each with the `key` of its picture — EcommerceProblemsArt draws it, from
 * public/images/ecommerce/problems/ — `alt`, what that shows, and the problem in a `title` and a
 * line of `text`, or for the second a short `receipt`), then Meet Zcom's six cards answering them in
 * order — "Made only for you" the first; "₹0 until you go live" and "Your team, built in" the second;
 * "Ask your store anything" and "Run it by chat" the third — each with its art
 * (public/images/ecommerce/meet-zcom/), and for two of them the chat they show, as live text.
 */

export const storeProblems = [
  {
    key: "same",
    alt: "One store between identical boxes, built from the same template",
    title: "Every store looks the same.",
    text: "Same themes. Same layouts. Different logo.",
  },
  {
    key: "upfront",
    alt: "A card held to a terminal, and the bill it prints",
    title: "Five bills before your first order.",
    // What's paid and how often, then the total that matters
    receipt: {
      bills: [
        ["Platform plan", "every month"],
        ["Premium theme", "once"],
        ["Apps", "each, monthly"],
        ["Developer", "once"],
        ["Each change", "every time"],
      ],
      total: ["Orders so far", "0"],
    },
  },
  {
    key: "unread",
    alt: "An assistant over its pedestal, waiting to be asked",
    title: "Your store knows. It just can't tell you.",
    text: "What's selling, what's stuck, who left at checkout. It's all in there, buried in reports nobody has time for.",
  },
];

/**
 * Meet Zcom's cards, in the track's order. `size` picks the card's frame (MeetZcom); `light`
 * cards have dark text over a pale ground, their `image` set in a corner.
 *
 * A dark card's `art` covers it (public/images/ecommerce/meet-zcom/), on a canvas of `width` ×
 * `height` px: `back`, the picture with its movable things taken out, and under the pointer —
 *   `parts`   the things themselves, each a cut-out at { x, y, w, h } that goes `move` px ([x, y])
 *             and turns `turn` degrees — with `loop`, on their own instead: apart and back
 *             together, over and over (on phones, where the card shows less of the canvas, only
 *             `reach` of the way);
 *   `ring`    …or, on their own, a ring of them: each flies in from `move` px away (outside the
 *             card), all go once round the point `at`, each staying upright, and fly out again;
 *   `signs`   …and, on their own, dot-matrix screens whose symbols keep changing
 *             (MeetZcomSigns), each its four corners: top left, top right, bottom right, bottom left.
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
      loop: true,
      reach: 0.35,
      parts: [
        // Each to its own corner of the card — the brand's as far into the top left as the title leaves room
        { file: "custom-design-customers", x: 824, y: 485, w: 351, h: 336, move: [-776, 186], turn: -14 },
        { file: "custom-design-products", x: 1080, y: 489, w: 341, h: 395, move: [136, 122], turn: 10 },
        { file: "custom-design-brand", x: 888, y: 260, w: 350, h: 304, move: [-388, -218], turn: -10 },
        { file: "custom-design-store", x: 1217, y: 176, w: 323, h: 320, move: [6, -132], turn: 8 },
      ],
    },
  },
  {
    tag: "Nothing upfront",
    title: ["₹0 until you go live."],
    line: "Design, build, hosting and updates in one monthly plan that starts on launch day.",
    tags: ["Design", "Build", "Hosting", "Updates"],
    alt: "A glossy blue zero standing on a long receipt",
    size: "tall",
    art: {
      width: 960,
      height: 1280,
      back: "zero-upfront-back",
      loop: true,
      parts: [{ file: "zero-upfront-zero", x: 375, y: 517, w: 344, h: 442, move: [0, -50], turn: -4 }],
    },
  },
  {
    tag: "Ask Zcom",
    title: ["Ask your store", "anything."],
    line: "What's selling, what isn't, and what to do next.",
    orb: true,
    alt: "Zcom's assistant: a dotted blue sphere with two glowing eyes",
    size: "ask",
    light: true,
    chat: {
      title: "Zcom AI",
      note: "sees your store",
      messages: [
        ["you", "How did sales go this week?"],
        // Money written in full (₹2,40,000), never shortened (2.4L)
        ["store", "₹2,40,000, up 18% on last week. Linen shirts led, mostly from Instagram."],
        ["you", "Anything running low?"],
        ["store", "Linen shirt (S) and the tote bag: 4 left each. Want a restock list?"],
      ],
      placeholder: "Ask anything…",
    },
  },
  {
    tag: "Works with your AI",
    title: ["Run it", "by chat."],
    line: "Add products, start a sale or update stock, just by asking.",
    claw: true,
    alt: "A claw holding two tiles: Claude's mark and a plain silver one",
    size: "chat",
    light: true,
    chat: {
      // Claude alone: its connector is the one confirmed (a second tab would take turns with it)
      tabs: ["Claude"],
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
    line: "Need a change? Our designers and developers ship it.",
    alt: "Two pixel signs on a pole, their symbols changing: a pencil, code brackets, a plus, an arrow, a smile",
    size: "team",
    art: {
      width: 1536,
      height: 1024,
      back: "team",
      signs: [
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
    line: "Reviews, search and support chat included. Payments and shipping connect free.",
    alt: "Coins with a star, a tag, a bag and a search glass, flying in to turn in a ring",
    size: "square",
    art: {
      width: 1200,
      height: 1200,
      back: "essentials-back",
      ring: { at: [888, 868] },
      parts: [
        { file: "essentials-coin-1", x: 708, y: 972, w: 150, h: 155, move: [-162, 280] },
        { file: "essentials-coin-2", x: 611, y: 837, w: 142, h: 150, move: [-812, 173] },
        { file: "essentials-coin-3", x: 645, y: 684, w: 133, h: 145, move: [-829, -524] },
        { file: "essentials-coin-4", x: 767, y: 596, w: 140, h: 145, move: [-204, -799] },
        { file: "essentials-coin-5", x: 915, y: 632, w: 135, h: 144, move: [315, -547] },
        { file: "essentials-coin-6", x: 1013, y: 732, w: 141, h: 155, move: [244, -73] },
        { file: "essentials-coin-7", x: 1004, y: 895, w: 146, h: 147, move: [249, 132] },
        { file: "essentials-coin-8", x: 874, y: 1004, w: 150, h: 151, move: [73, 254] },
      ],
    },
  },
];
