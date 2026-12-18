import { privatePaths } from "@/config/site";
import { absoluteUrl } from "@/utils/url";

/*
 * robots.txt, as the SEO plan's (03-SEO-files/robots.txt): every crawler may read the site but /api/,
 * and the AI search and assistant crawlers are welcomed by name so AI answers can read and cite it —
 * GPTBot and OAI-SearchBot (ChatGPT), ClaudeBot, PerplexityBot, Google-Extended (Gemini and AI
 * Overviews), Applebot-Extended (Apple Intelligence) and CCBot (Common Crawl). Any other crawler,
 * Googlebot and Bingbot included, follows `*`. Remove a name to opt that crawler out.
 */
const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ClaudeBot",
  "PerplexityBot",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
];

export default function robots() {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: privatePaths },
      ...AI_CRAWLERS.map((userAgent) => ({ userAgent, allow: "/" })),
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
