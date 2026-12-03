/**
 * How a month runs — on /expertise/branding-marketing-and-seo: the month's four steps (the wording
 * of zerrorstudios.com), each opening its `tab` on the phone beside them, and what the phone's
 * screens show — a made-up brand, pictured with the studio's own work
 * (public/images/branding-marketing-and-seo/month/).
 */
const image = (name) => `/images/branding-marketing-and-seo/month/${name}`;

export const monthSteps = [
  {
    title: "Plan",
    text: "We map out the month’s posts, campaigns and key dates in one shared calendar, and you approve it before anything goes live.",
    tab: "calendar",
  },
  {
    title: "Instagram",
    text: "Carousels and Reels designed in-house, in your voice, and posted on the days we agreed.",
    tab: "posts",
  },
  {
    title: "LinkedIn",
    text: "Thought-leadership posts for the founder and updates for the company page, written to sound like you.",
    tab: "insights",
  },
  {
    title: "Search and report",
    text: "Ongoing SEO on your site, then a short monthly report on what moved, what didn’t, and what comes next.",
    tab: "report",
  },
];

export const monthScreens = {
  /** Calendar: the week's posts, waiting for the client's approval */
  calendar: {
    month: "December",
    title: "Content plan",
    total: "9 posts",
    week: [
      { day: "M", date: "08", today: true, posts: true },
      { day: "T", date: "09" },
      { day: "W", date: "10" },
      { day: "T", date: "11", posts: true },
      { day: "F", date: "12" },
      { day: "S", date: "13", posts: true },
      { day: "S", date: "14", posts: true },
    ],
    posts: [
      { channel: "IG", title: "Reel · New drop", when: "Mon 08 · 7:30 pm", image: image("deveshe.webp") },
      { channel: "in", title: "Founder note", when: "Thu 11 · 9:00 am", image: image("nahara.webp") },
      { channel: "Blog", title: "Journal · Care guide", when: "Sat 13 · 11:00 am", image: image("soulcore.webp") },
      { channel: "IG", title: "Carousel · Lookbook", when: "Sun 14 · 6:30 pm", image: image("label-nobo.jpg") },
    ],
  },

  /** Posts: the brand's Instagram profile */
  posts: {
    handle: "yourbrand",
    name: "Your Brand",
    bio: "Slow fashion, made in India.",
    link: "yourbrand.in",
    avatar: image("nahara.webp"),
    stats: [
      { value: "128", label: "posts" },
      { value: "12.4K", label: "followers" },
      { value: "312", label: "following" },
    ],
    highlights: [
      { label: "New", image: image("deveshe.webp") },
      { label: "Drops", image: image("iwhite-korea.webp") },
      { label: "Studio", image: image("ananta.webp") },
      { label: "Press", image: image("hefty-art.webp") },
    ],
    grid: [
      { image: image("deveshe.webp") },
      { image: image("label-nobo.jpg"), reel: true },
      { image: image("soulcore.webp") },
      { image: image("just-nosh.webp") },
      { image: image("hefty-art.webp"), reel: true },
      { image: image("iwhite-korea.webp") },
      { image: image("casa-carigar.webp") },
      { image: image("nahara.webp") },
      { image: image("ananta.webp"), reel: true },
    ],
  },

  /** Insights: the founder's LinkedIn post and how it's doing, the company page's update after it */
  insights: {
    author: { name: "Founder Name", initials: "FN", role: "Founder at Your Brand", time: "2h · Edited" },
    text: "Six months ago we launched with three products. Here is what we learned about building a brand people come back to.",
    image: image("casa-carigar.webp"),
    reactions: "249",
    replies: "36 comments · 12 reposts",
    next: { name: "Your Brand", initials: "YB", meta: "12,480 followers · 1d" },
  },

  /** Report: last month's figures, sent on the 1st */
  report: {
    month: "November",
    title: "Monthly report",
    sent: "Sent 1 Dec",
    stats: [
      { label: "Reach", value: "48.2K", change: "18%" },
      { label: "Profile visits", value: "6.1K", change: "12%" },
      { label: "Organic clicks", value: "3.4K", change: "22%" },
      { label: "Engagement", value: "5.8%", change: "0.9 pt" },
    ],
    /** Each week's organic visits, as a share of the best week (the last) */
    traffic: { title: "Organic traffic", period: "Last 8 weeks", weeks: [34, 46, 40, 58, 54, 66, 72, 100] },
    next: {
      title: "Next month",
      plans: ["Festive drop: three Reels", "Two carousels on the new range", "A gift guide on the blog"],
    },
  },
};
