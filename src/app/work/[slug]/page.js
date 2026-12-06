import { notFound } from "next/navigation";
import { ProjectHero, ProjectMoreWork, ProjectStory } from "@/components/sections/project";
import JsonLd from "@/components/seo/JsonLd";
import { getProject, projects } from "@/data/projects";
import { pageSchema, projectSchema } from "@/lib/schema";
import { createMetadata } from "@/lib/seo";

// Every project's page is built ahead; any other slug is a 404
export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return {};
  return createMetadata({
    title: `${project.title} case study`,
    description: project.tagline,
    path: `/work/${slug}`,
    image: project.image,
    imageAlt: project.imageAlt,
    type: "article",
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
          title: `${project.title} case study`,
          description: project.tagline,
          crumbs: [
            { name: "Work", path: "/work" },
            { name: project.title, path },
          ],
        })}
      />
      <JsonLd data={projectSchema(project)} />
      <ProjectHero project={project} />
      <ProjectStory project={project} />
      <ProjectMoreWork slug={slug} />
    </>
  );
}
