import { RiArrowRightLine } from "@remixicon/react";
import { Link } from "next-view-transitions";
import Image from "next/image";
import Button from "@/components/ui/Button";
import Eyebrow from "@/components/ui/Eyebrow";
import { nextProjects } from "@/data/projects";

/**
 * More work, a project page's last section: on the night, the eyebrow and the page's one primary
 * button up top, then the next three projects in the list (src/data/projects.js, round to the
 * start) as cards — the still, the name, what the client does — each a link to its page.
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
              <Link
                href={`/work/${project.slug}`}
                className="group flex h-full flex-col rounded-xl border border-paper/10 p-3 transition-colors duration-300 hover:border-brand hover:bg-brand focus-visible:border-brand focus-visible:bg-brand"
              >
                <div className="relative aspect-video overflow-hidden rounded-lg bg-paper/5">
                  <Image
                    src={project.image}
                    alt={project.imageAlt}
                    fill
                    sizes="(min-width: 48rem) 30vw, 100vw"
                    className="object-cover transition-transform duration-700 ease-out-expo group-hover:scale-105"
                  />
                </div>
                <div className="flex items-start justify-between gap-4 px-2 pt-5 pb-2">
                  <div>
                    <h3 className="h6">{project.title}</h3>
                    <p className="mt-1.5 text-caption text-mist transition-colors duration-300 group-hover:text-paper group-focus-visible:text-paper">{project.industry}</p>
                  </div>
                  <RiArrowRightLine
                    aria-hidden="true"
                    className="mt-0.5 size-5 shrink-0 transition-transform duration-300 group-hover:translate-x-1"
                  />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
