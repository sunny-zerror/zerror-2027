import Image from "next/image";
import { Link } from "next-view-transitions";
import PitchdeckSlide from "@/components/sections/pitchdeck/PitchdeckSlide";
import PitchdeckStartProject from "@/components/sections/pitchdeck/PitchdeckStartProject";
import { clients } from "@/data/clients";
import { deckClientsCall, deckServices, deckStudio } from "@/data/pitchDeck";

/**
 * The studio (slides 05–07), on black: who it is for; what it does — four numbered services, each
 * a row that fills with the brand's blue under the pointer and opens its page; and who it has
 * built for — the client logos in a grid whose last cell, in white, asks for the next one (its lines
 * stay put as it arrives: only the logos come in, one after another).
 */
export default function PitchdeckStudio() {
  return (
    <>
      <PitchdeckSlide id="who-we-are" tone="void" className="justify-between gap-stack">
        <h2 id="who-we-are-title" data-deck-rise className="max-w-3xl text-h1">
          {deckStudio.lead}
          <em className="accent-font">{deckStudio.accent}</em>
        </h2>
        <div
          data-deck-fade="stagger"
          className="grid max-w-5xl gap-grid text-body text-paper/70 md:grid-cols-2 md:gap-x-10"
        >
          {deckStudio.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </PitchdeckSlide>

      <PitchdeckSlide id="services" tone="void" head="h2" className="gap-6">
        <ol data-deck-fade="stagger" className="flex grow flex-col border-b border-paper/15">
          {deckServices.map(({ name, href, points }, index) => (
            <li
              key={name}
              className="group relative grid grow items-center gap-x-10 gap-y-3 border-t border-paper/15 py-5 transition-colors duration-500 ease-out-expo hover:bg-brand md:grid-cols-12 md:px-5"
            >
              <span aria-hidden="true" className="primary-font text-h1 leading-none md:col-span-3">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="text-h4 md:col-span-4">
                {/* The whole row is the link */}
                <Link href={href} className="after:absolute after:inset-0">
                  {name}
                </Link>
              </h3>
              <ul className="text-caption text-paper/70 transition-colors duration-500 ease-out-expo group-hover:text-paper md:col-span-5">
                {points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </PitchdeckSlide>

      <PitchdeckSlide id="clients" tone="void" head={false} pad={false}>
        <h2 id="clients-title" className="sr-only">
          Clients
        </h2>
        {/* Each cell draws its right and bottom lines; the grid runs a pixel past the card, which crops the outer ones */}
        <ul data-deck-fade="stagger" className="-mr-px -mb-px grid grow grid-cols-2 md:grid-cols-5 md:grid-rows-3">
          {clients.map((client) => (
            <li
              key={client.name}
              className="center aspect-4/3 overflow-hidden border-r border-b border-paper/10 transition-colors duration-300 ease-out hover:bg-brand md:aspect-auto"
            >
              {/* The SVGs are square with the mark in a band across the middle: the cell crops the empty top and bottom */}
              <span data-deck-fade-item className="relative block aspect-square w-3/5">
                <Image src={client.logo} alt={client.name} fill unoptimized sizes="12rem" />
              </span>
            </li>
          ))}
          <li
            data-deck-fade-item
            className="col-span-2 flex flex-col justify-between gap-6 bg-paper p-5 text-ink md:col-span-1 md:p-6"
          >
            <h3 className="text-h5">{deckClientsCall}</h3>
            <PitchdeckStartProject tone="dark" className="w-full" />
          </li>
        </ul>
      </PitchdeckSlide>
    </>
  );
}
