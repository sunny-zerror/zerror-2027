import { notFound } from "next/navigation";
import { ProjectHero, ProjectMoreWork, ProjectStory } from "@/components/sections/project";
import JsonLd from "@/components/seo/JsonLd";
import { getProject, projects } from "@/data/projects";
import { pageSchema, projectSchema } from "@/lib/schema";
import { createMetadata, getRoute, projectMeta } from "@/lib/seo";

// Every project's page is built ahead; any other slug is a 404 (Point Of's old page redirects to
// /work: next.config.mjs)
export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return {};
  // Shared with its cover (3:4) as the picture
  return createMetadata({
    ...projectMeta(project),
    path: `/work/${slug}`,
    image: project.cover,
    imageAlt: project.alt,
  });
}

export default async function ProjectPage({ params }) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  const path = `/work/${slug}`;
  return (
    <>
      <JsonLd
        data={pageSchema(path, {
          ...projectMeta(project),
          crumbs: [
            { name: getRoute("/work").label, path: "/work" },
            { name: project.title, path },
          ],
          nodes: [projectSchema(project)],
        })}
      />
      <ProjectHero project={project} />
      <ProjectStory project={project} />
      <ProjectMoreWork slug={slug} />
    </>
  );
}
