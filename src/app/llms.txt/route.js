import { siteConfig, siteRoutes } from "@/config/site";
import { projectsForSearch } from "@/data/projects";
import { sameAs } from "@/lib/schema";
import { pageUrl } from "@/lib/seo";

/*
 * /llms.txt — a plain-text brief on the brand for AI assistants (llmstxt.org), in the SEO plan's
 * words (03-SEO-files/llms.txt). Written from site.js (the summary, overview, what the studio is
 * known for, its facts, pages and profiles) and src/data/projects.js (the case studies) at build
 * time, so it never drifts from the site itself.
 */
export const dynamic = "force-static";

const section = (title, lines) => (lines.length ? [`## ${title}`, "", ...lines, ""] : []);
const bullets = (lines) => lines.map((line) => `- ${line}`);

export function GET() {
  const { name, summary, overview, contact, entity } = siteConfig;

  const pages = [
    ...siteRoutes
      .filter((route) => !route.noIndex)
      .map((route) => `[${route.label}](${pageUrl(route.path)}): ${route.llms || route.description}`),
    ...projectsForSearch.map(
      (project) => `[${project.title}](${pageUrl(`/work/${project.slug}`)}): ${project.seo?.llms || project.tagline}`,
    ),
  ];

  const lines = [
    `# ${name}`,
    "",
    `> ${summary}`,
    "",
    contact.email ? `${overview} Contact: ${contact.email}.` : overview,
    "",
    ...section("Pages", bullets(pages)),
    ...section("Elsewhere", bullets(sameAs())),
    ...section("Contact", [contact.email, contact.phone].filter(Boolean)),
    "",
    ...section(`What ${name} is known for`, bullets(entity.knownFor)),
    ...section("Facts", bullets([...entity.facts, contact.email && `Contact: ${contact.email}`].filter(Boolean))),
  ];

  return new Response(`${lines.join("\n").trim()}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
