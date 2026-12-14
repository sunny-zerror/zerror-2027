import Image from "next/image";
import Eyebrow from "@/components/ui/Eyebrow";
import ScrambleReveal from "@/components/ui/ScrambleReveal";
import IceCut from "@/components/ui/IceCut";
import PlusMark from "@/components/ui/PlusMark";
import StarSky from "@/components/ui/StarSky";
import TeamCaption from "./TeamCaption";
import { teamGrid } from "@/data/team";
import { cn } from "@/utils/cn";

/** The grid's columns: on phones (the people only), and from md (with its dark cells) */
const COLUMNS = { phone: 2, md: 4 };

/**
 * A plus at a corner of a card, centred on the crossing of the grid's hairlines: each cell draws its
 * right and bottom ones (the list its top and left), so they run half a pixel out at its top and left,
 * half a pixel in at its right and bottom
 */
const CORNERS = {
  topLeft: "top-[-0.5px] left-[-0.5px] -translate-1/2",
  topRight: "top-[-0.5px] right-[0.5px] translate-x-1/2 -translate-y-1/2",
  bottomLeft: "bottom-[0.5px] left-[-0.5px] -translate-x-1/2 translate-y-1/2",
  bottomRight: "right-[0.5px] bottom-[0.5px] translate-1/2",
};

/**
 * Which corners of each cell carry a plus, as in the Home's Clients: every crossing of the grid
 * that touches a card gets one, drawn by the first card around it (so cards side by side share
 * theirs) — but not on the screen's edges, where the grid runs off
 */
function plusesOf(cells, columns) {
  const rows = Math.ceil(cells.length / columns);
  const card = (row, column) => column >= 0 && column < columns && Boolean(cells[row * columns + column]);
  const corners = cells.map(() => []);
  for (let row = 0; row <= rows; row++) {
    for (let column = 1; column < columns; column++) {
      const around = [
        [row - 1, column - 1, "bottomRight"],
        [row - 1, column, "bottomLeft"],
        [row, column - 1, "topRight"],
        [row, column, "topLeft"],
      ];
      const owner = around.find(([r, c]) => r >= 0 && r < rows && card(r, c));
      if (owner) corners[owner[0] * columns + owner[1]].push(owner[2]);
    }
  }
  return corners;
}

const people = teamGrid.filter(Boolean);
const PLUSES = { phone: plusesOf(people, COLUMNS.phone), md: plusesOf(teamGrid, COLUMNS.md) };

/** A card's pluses: those of its place on phones and from md, each hidden where it isn't one */
function cardPluses(person, index) {
  const phone = PLUSES.phone[people.indexOf(person)];
  const md = PLUSES.md[index];
  return Object.keys(CORNERS)
    .filter((corner) => phone.includes(corner) || md.includes(corner))
    .map((corner) => ({
      corner,
      shown: cn(!phone.includes(corner) && "max-md:hidden", !md.includes(corner) && "md:hidden"),
    }));
}

/**
 * The team (About chapter 06), on black: the label and the line on the top line, then the portraits
 * edge to edge, four across, the black showing in the cells between them, a white/30 hairline along every cell, a white plus on each card's
 * corners as in the Home's Clients (the reveal moves the portraits, the pluses stay on the grid) —
 * on phones, two across and the people only. All on the Home hero's starry black sky (StarSky), half a
 * screen of it before the team (the user, 2026-12-14). It scrolls in out of the walk at the page's
 * pace, nothing pinned, its top cut by the crack the walk leaves along (IceCut, as the walk's foot is):
 * its words masked (data-cut-mask), the sky cutting its own side.
 * The call to join simply scrolls up after it
 */
export default function AboutTeam() {
  return (
    <IceCut arrive space={false}>
      <section aria-labelledby="team-title" className="relative bg-void py-section text-paper">
        <StarSky cut />
        <div aria-hidden="true" className="h-[20vh]" />
        <div
          data-cut-mask
          className="relative container flex flex-col gap-6 md:flex-row md:items-start md:justify-between"
        >
          <Eyebrow data-reveal="fade">The team</Eyebrow>
          <h2 id="team-title" className="h3 max-w-md md:text-right">
            <ScrambleReveal lines={["The people behind the brands."]} />
          </h2>
        </div>

        <ul
          data-cut-mask
          data-reveal="stagger"
          className="relative mt-stack grid grid-cols-2 border-t border-l border-white/40 md:mt-section md:grid-cols-4"
        >
          {teamGrid.map((person, index) =>
            person ? (
              <li key={person.name} className="relative border-r border-b border-white/40">
                {cardPluses(person, index).map(({ corner, shown }) => (
                  <PlusMark key={corner} weight={2} className={cn("size-4 text-white", CORNERS[corner], shown)} />
                ))}
                <figure data-reveal-item className="group relative aspect-4/5 overflow-hidden bg-brand">
                  <Image
                    src={`/images/about/team/${person.photo}.jpg`}
                    alt={`${person.name}, ${person.role}`}
                    fill
                    sizes="(min-width: 48rem) 25vw, 50vw"
                    className="object-cover object-top"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-2/5 bg-linear-to-t from-void/90 to-transparent transition-opacity duration-500 group-hover:opacity-100 [@media(hover:hover)]:opacity-0"
                  />
                  <TeamCaption
                    name={person.name}
                    role={person.role}
                    className="absolute inset-x-3 bottom-3 md:inset-x-6 md:bottom-6"
                  />
                </figure>
              </li>
            ) : (
              <li
                key={`gap-${index}`}
                aria-hidden="true"
                className="aspect-4/5 border-r border-b border-paper/30 max-md:hidden"
              />
            ),
          )}
        </ul>
      </section>
    </IceCut>
  );
}
