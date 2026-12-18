import { contentUpdated, siteRoutes } from "@/config/site";
import { projectsForSearch } from "@/data/projects";
import { pageUrl } from "@/lib/seo";

/*
 * sitemap.xml: every page in siteRoutes that isn't hidden, then every case study in the SEO plan's
 * order (src/data/projects.js), each with its priority and the day the content last changed.
 */
export default function sitemap() {
  const pages = siteRoutes
    .filter((route) => !route.noIndex)
    .map((route) => ({
      url: pageUrl(route.path),
      lastModified: contentUpdated,
      changeFrequency: route.changeFrequency || "monthly",
      priority: route.priority ?? 0.5,
    }));

  const projectPages = projectsForSearch.map((project) => ({
    url: pageUrl(`/work/${project.slug}`),
    lastModified: contentUpdated,
    changeFrequency: "yearly",
    priority: project.seo?.priority ?? 0.5,
  }));

  return [...pages, ...projectPages];
}
