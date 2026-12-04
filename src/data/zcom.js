/*
 * The eCommerce page's Zcom chapters: the three problems every store has (each with its part of
 * the one illustration, public/images/ecommerce/problems/), and Meet Zcom's six cards — what Zcom
 * adds, each with its art (public/images/ecommerce/meet-zcom/), and for two of them the chat they
 * show, as live text.
 */

export const storeProblems = [
  {
    image: "same",
    alt: "One store among identical boxes, built from the same template",
    lines: ["Every store looks the same.", "Same themes, same layouts."],
  },
  {
    image: "upfront",
    alt: "A card payment and a long receipt, all before the first sale",
    lines: ["You pay before you sell.", "Theme, apps, developer, upfront."],
  },
  {
    image: "unread",
    alt: "Zcom's assistant on its pedestal: “Ask me anything”",
    lines: ["Nobody acts on your data.", "The numbers sit there, unread."],
  },
];

/**
 * Meet Zcom's cards, in the track's order. `size` picks the card's frame (MeetZcom); `light`
 * cards have dark text over a pale ground, their art set in a corner.
 */
export const zcomCards = [
  {
    tag: "Custom design",
    title: ["Made only", "for you."],
    line: "Designed by our team around your brand. Never a theme.",
    image: "custom-design",
    alt: "Four puzzle pieces fitting together: your brand, your store, your customers, your products",
    size: "wide",
  },
  {
    tag: "Zero upfront",
    title: ["₹0 to start."],
    line: "One monthly plan covers the rest. Nothing to pay before you sell.",
    tags: ["Design", "Build", "Hosting", "Updates"],
    image: "zero-upfront",
    alt: "A glossy blue zero standing on a long receipt",
    size: "tall",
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
    image: "team",
    alt: "Two pixel signs on a pole: a pencil and a code bracket",
    size: "team",
  },
  {
    tag: "Everything connected",
    title: ["The essentials,", "built in."],
    line: "Reviews, search and support chat are included. Payment and shipping apps connect for free.",
    image: "essentials",
    alt: "Coins with a star, a tag, a bag and a search glass, rising in a ring",
    size: "square",
  },
];
