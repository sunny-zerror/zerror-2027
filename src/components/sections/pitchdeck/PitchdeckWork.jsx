import Image from "next/image";
import { Link } from "next-view-transitions";
import PitchdeckSlide from "@/components/sections/pitchdeck/PitchdeckSlide";
import { deckWork } from "@/data/pitchDeck";
import { projects } from "@/data/projects";
import { cn } from "@/utils/cn";

const twoDigits = (number) => String(number).padStart(2, "0");

/** "https://www.brand.com/" → "brand.com" */
const hostOf = (url) => new URL(url).hostname.replace(/^www\./, "");

/** The deck's projects: each one's own record (src/data/projects.js) and its slide's line */
const WORK = deckWork.projects.map(({ project, title }) => ({
  ...projects.find(({ slug }) => slug === project),
  line: title,
}));

/** A project's facts, a row each; `tags` are set as pills; `wide` rows are left out on phones */
const factsOf = (project) =>
  [
    { label: "Project", value: project.title },
    project.liveLink && { label: "Website", value: hostOf(project.liveLink) },
    { label: "Category", tags: [project.industry], wide: true },
    { label: "Services", tags: project.services, wide: true },
    { label: "Year", value: project.year },
  ].filter(Boolean);

/**
 * The work. First a slide listing the projects (deckWork): its line in mono over the list, then
 * numbered rows between hairlines, each
 * with its picture at the right, opening the project's page — under the pointer a row's rules
 * darken and its name steps to the right. Then a slide for each project: its line across the top;
 * at the foot its picture on the left (its reel plays over it while the slide is the one in view —
 * PitchdeckDeck.jsx) and its facts in a ruled table on the right. From md up the whole card opens
 * the project; on phones, where a tap turns the slide, a link under the table does.
 */
export default function PitchdeckWork() {
  return (
    <>
      <PitchdeckSlide id={deckWork.id}>
        <h2 id={`${deckWork.id}-title`} className="primary-font text-deck-title">
          {deckWork.title}
        </h2>

        <p className="mt-auto pt-deck-pad font-mono text-deck-label uppercase">{deckWork.line}</p>
        <ol className="mt-deck-gap">
          {WORK.map((project, index) => (
            <li
              key={project.slug}
              className="relative before:absolute before:inset-x-0 before:-top-px before:h-px before:bg-ink before:opacity-0 before:transition-opacity before:duration-300 first:before:hidden hover:before:opacity-100"
            >
              <Link
                href={`/work/${project.slug}`}
                data-deck-cursor="View project"
                className="group/row flex items-center gap-deck-gap border-b border-ink/20 py-1.5 transition-colors duration-300 hover:border-ink"
              >
                <span aria-hidden="true" className="font-mono text-deck-label">
                  {twoDigits(index + 1)}
                </span>
                <span className="grow text-deck-body transition-transform duration-400 ease-out group-hover/row:translate-x-4 group-focus-visible/row:translate-x-4">
                  {project.title}
                </span>
                <span className="relative aspect-video w-deck-thumb shrink-0 overflow-hidden rounded-sm bg-surface">
                  <Image src={project.image} alt="" fill sizes="8rem" className="object-cover" />
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </PitchdeckSlide>

      {WORK.map((project) => (
        <PitchdeckSlide key={project.slug} id={project.slug}>
          <h2 id={`${project.slug}-title`} className="primary-font text-deck-title">
            {project.line}
          </h2>

          <div className="mt-auto grid items-end gap-deck-gap pt-deck-pad md:grid-cols-2">
            <div className="relative aspect-video w-3/5 overflow-hidden rounded-xl bg-surface md:w-full">
              <Image
                src={project.image}
                alt={project.imageAlt}
                fill
                sizes="(min-width: 48rem) 35vw, 60vw"
                className="object-cover"
              />
              {project.reel && (
                <video
                  src={project.reel}
                  muted
                  loop
                  playsInline
                  preload="none"
                  aria-hidden="true"
                  tabIndex={-1}
                  className="absolute inset-0 cover"
                />
              )}
            </div>

            <dl className="font-mono text-deck-label uppercase">
              {factsOf(project).map((fact) => (
                <div
                  key={fact.label}
                  className={cn(
                    "grid-cols-2 items-start gap-deck-gap border-b border-ink/20 py-deck-row",
                    fact.wide ? "hidden md:grid" : "grid",
                  )}
                >
                  <dt>{fact.label}</dt>
                  <dd className="flex flex-wrap gap-1">
                    {fact.tags
                      ? fact.tags.map((tag) => (
                          <span key={tag} className="rounded-xs bg-ink/5 px-1.5 pt-0.75 pb-0.5">
                            {tag}
                          </span>
                        ))
                      : fact.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* One link: a line under the table on phones, the whole card from md up */}
          <Link
            href={`/work/${project.slug}`}
            data-deck-cursor="View project"
            className="mt-6 self-start font-mono text-deck-label uppercase underline underline-offset-4 md:absolute md:inset-0 md:mt-0 md:rounded-2xl md:text-transparent md:no-underline md:-outline-offset-4 md:focus-visible:outline-ink"
          >
            View project<span className="sr-only">: {project.title}</span>
          </Link>
        </PitchdeckSlide>
      ))}
    </>
  );
}
