import Image from "next/image";
import PitchdeckSlide from "@/components/sections/pitchdeck/PitchdeckSlide";
import Button from "@/components/ui/Button";
import NavLink from "@/components/ui/NavLink";
import { deckCaseStudies } from "@/data/pitchDeck";
import { getProject } from "@/data/projects";

const SUBHEAD = "secondary-font text-label text-paper/60";

/** A case study's picture: a project's cover or its wide still, with that picture's own alt */
function shotOf({ project, shot }) {
  const { cover, alt, image, imageAlt } = getProject(project);
  return shot === "cover" ? { src: cover, alt } : { src: image, alt: imageAlt };
}

/** One case study: what it was and what it took, its pictures, then the problem, the solution and the outcome */
function CaseStudy({ study }) {
  const { id, title, project, overview, scope, media, steps } = study;

  return (
    <PitchdeckSlide id={id} className="gap-stack">
      <div className="grid gap-grid md:grid-cols-12 md:gap-x-10">
        <h2 id={`${id}-title`} data-deck-rise className="text-h3 md:col-span-3">
          {title}
        </h2>
        <div data-deck-fade className="md:col-span-6">
          <h3 className={SUBHEAD}>Overview</h3>
          <p className="mt-3 text-caption text-paper/85">{overview}</p>
        </div>
        <div data-deck-fade className="md:col-span-3">
          <h3 className={SUBHEAD}>Scope of work</h3>
          <ul className="mt-3 flex flex-col gap-1 text-caption text-paper/85">
            {scope.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* One height for all; each as wide as its own shape allows */}
      <ul data-deck-fade className="flex h-56 gap-2 md:h-96 md:gap-grid">
        {media.map((item) => {
          const { src, alt } = shotOf(item);
          return (
            <li
              key={src}
              style={{ flexGrow: item.ratio }}
              className="relative basis-0 overflow-hidden rounded-lg bg-void/20"
            >
              <Image src={src} alt={alt} fill sizes="(min-width: 48rem) 50vw, 100vw" className="object-cover" />
            </li>
          );
        })}
      </ul>

      <ol className="flex flex-col gap-2 md:gap-grid">
        {steps.map((step, index) => (
          <li
            key={step.title}
            className="grid gap-3 rounded-lg bg-paper/10 p-5 md:grid-cols-12 md:items-start md:gap-x-10 md:p-8"
          >
            <span aria-hidden="true" className="primary-font text-display md:col-span-2">
              {String(index + 1).padStart(2, "0")}
            </span>
            <h3 className="text-h5 md:col-span-3">{step.title}</h3>
            <div className="flex flex-col gap-3 text-caption text-paper/85 md:col-span-7">
              {step.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </li>
        ))}
      </ol>

      <div className="flex justify-end">
        <Button href={`/work/${project}`}>View the project</Button>
      </div>
    </PitchdeckSlide>
  );
}

/**
 * The proof (slides 08–12), on the brand's blue: a divider that lists the four case studies —
 * each name glides to its slide — then one slide a study (deckCaseStudies). A study is longer than
 * its card: it's read by scrolling on, its content moving up inside the card (PitchdeckSlide).
 */
export default function PitchdeckCaseStudies() {
  return (
    <>
      <PitchdeckSlide id="case-studies" className="justify-between gap-stack">
        <h2 id="case-studies-title" data-deck-rise className="my-auto text-center text-display">
          Case studies
        </h2>
        <ol data-deck-fade="stagger" className="grid grid-cols-2 gap-grid md:grid-cols-4">
          {deckCaseStudies.map(({ id, title }, index) => (
            <li key={id} className="border-t border-paper/30">
              <NavLink href={`#${id}`} className="group flex items-baseline gap-3 pt-3 text-caption">
                <span aria-hidden="true" className="text-label text-paper/60 tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="underline-offset-4 group-hover:underline">{title}</span>
              </NavLink>
            </li>
          ))}
        </ol>
      </PitchdeckSlide>

      {deckCaseStudies.map((study) => (
        <CaseStudy key={study.id} study={study} />
      ))}
    </>
  );
}
