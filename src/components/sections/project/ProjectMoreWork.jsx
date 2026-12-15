import ProjectMoreWorkCard from "@/components/sections/project/ProjectMoreWorkCard";
import Button from "@/components/ui/Button";
import Eyebrow from "@/components/ui/Eyebrow";
import { nextProjects } from "@/data/projects";

/**
 * More work, a project page's last section: on the night, the eyebrow and the page's one primary
 * button up top, then the next three projects in the list (src/data/projects.js, round to the
 * start) as cards (ProjectMoreWorkCard) — the still, the name, what the client does — each a link
 * to its page.
 */
export default function ProjectMoreWork({ slug }) {
  const more = nextProjects(slug);

  return (
    <section className="section bg-void text-paper">
      <div className="container">
        <div className="flex items-start justify-between gap-grid">
          <Eyebrow as="h2" className="secondary-font" data-reveal="fade">
            More work
          </Eyebrow>
          <div data-reveal="fade">
            <Button href="/contact">Tell us about your project</Button>
          </div>
        </div>

        <ul data-reveal="stagger" className="mt-stack grid gap-grid md:mt-section md:grid-cols-3">
          {more.map((project) => (
            <li key={project.slug}>
              <ProjectMoreWorkCard project={project} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
