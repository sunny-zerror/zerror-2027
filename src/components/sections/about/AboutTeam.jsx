import Image from "next/image";
import Eyebrow from "@/components/ui/Eyebrow";
import { teamGrid } from "@/data/team";

/**
 * The team (About chapter 06), on the plain black: the label and the line on the top line, then
 * the portraits edge to edge, four across, with dark cells between them as in the design — on
 * phones, two across and the people only.
 */
export default function AboutTeam() {
  return (
    <section aria-labelledby="team-title" className="bg-void py-section text-paper">
      <div className="container flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
        <Eyebrow data-reveal="fade">The team</Eyebrow>
        <h2 id="team-title" className="h3 max-w-md md:text-right" data-heading-effect>
          The people behind the brands.
        </h2>
      </div>

      <ul
        data-reveal="stagger"
        className="mt-stack grid grid-cols-2 border-y border-paper/10 md:mt-section md:grid-cols-4"
      >
        {teamGrid.map((person, index) =>
          person ? (
            <li key={person.name}>
              <figure className="relative aspect-4/5 overflow-hidden bg-brand">
                <Image
                  src={`/images/about/team/${person.photo}.jpg`}
                  alt={`${person.name}, ${person.role}`}
                  fill
                  sizes="(min-width: 48rem) 25vw, 50vw"
                  className="object-cover object-top"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-2/5 bg-linear-to-t from-void/90 to-transparent"
                />
                <figcaption className="absolute inset-x-3 bottom-3 md:inset-x-6 md:bottom-6">
                  <span className="block text-caption md:text-body">{person.name}</span>
                  <span className="block text-caption text-paper/70">{person.role}</span>
                </figcaption>
              </figure>
            </li>
          ) : (
            <li key={`gap-${index}`} aria-hidden="true" className="aspect-4/5 max-md:hidden" />
          ),
        )}
      </ul>
    </section>
  );
}
