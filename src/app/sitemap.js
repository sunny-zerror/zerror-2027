import { siteRoutes } from "@/config/site";
import { projects } from "@/data/projects";
import { absoluteUrl } from "@/utils/url";

// One timestamp per build, so every URL doesn't look changed on every crawl
const lastModified = new Date();

export default function sitemap() {
  const pages = siteRoutes
    .filter((route) => !route.noIndex)
    .map((route) => ({
      url: absoluteUrl(route.path),
      lastModified,
      changeFrequency: route.changeFrequency || "monthly",
      priority: route.priority ?? 0.5,
    }));

  // Each project's page (src/data/projects.js), with its pictures
  const projectPages = projects.map((project) => ({
    url: absoluteUrl(`/work/${project.slug}`),
    lastModified,
    changeFrequency: "yearly",
    priority: 0.6,
    images: [absoluteUrl(project.image), absoluteUrl(project.cover)],
  }));

  return [...pages, ...projectPages];
}
