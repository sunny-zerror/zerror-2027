import PitchdeckSlide from "@/components/sections/pitchdeck/PitchdeckSlide";
import PitchdeckStartProject from "@/components/sections/pitchdeck/PitchdeckStartProject";
import Button from "@/components/ui/Button";
import { siteConfig } from "@/config/site";
import { deckClosing, deckSynthesis } from "@/data/pitchDeck";

/** The site's address as people type it: no protocol */
const siteHost = new URL(siteConfig.url).host;

/**
 * The deck's end (slides 13–14): what the four case studies have in common, on black; then the
 * closing call on the brand's blue — the page's last word, so no footer follows it — with the
 * project form, the deck as a PDF (siteConfig.pitchDeckPdf) and where to write.
 */
export default function PitchdeckClosing() {
  const { email } = siteConfig.contact;

  return (
    <>
      <PitchdeckSlide id="why-this-matters" tone="void" className="justify-between gap-stack">
        <h2 id="why-this-matters-title" data-deck-rise className="text-h1">
          {deckSynthesis.title} <span className="text-paper/50">{deckSynthesis.subtitle}</span>
        </h2>
        <div data-deck-fade="stagger" className="grid gap-grid md:grid-cols-12 md:gap-x-10">
          <p className="accent-font text-h5 md:col-span-5">
            {deckSynthesis.lines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </p>
          <p className="text-body text-paper/70 md:col-span-7">{deckSynthesis.body}</p>
        </div>
      </PitchdeckSlide>

      <PitchdeckSlide id="start" className="justify-between gap-stack">
        <div className="my-auto">
          <h2 id="start-title" data-deck-rise className="max-w-4xl text-h1">
            {deckClosing.lead}
            <em className="accent-font">{deckClosing.accent}</em>
          </h2>
          <p data-deck-fade className="mt-6 accent-font text-h5 text-paper/80">
            {deckClosing.line}
          </p>
        </div>

        <div data-deck-fade className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-wrap gap-2">
            <PitchdeckStartProject />
            {siteConfig.pitchDeckPdf && <Button href={siteConfig.pitchDeckPdf}>Download the PDF</Button>}
          </div>
          <p className="flex flex-wrap gap-x-3 text-caption text-paper/80">
            {email && (
              <a href={`mailto:${email}`} className="underline-offset-4 hover:underline">
                {email}
              </a>
            )}
            {email && <span aria-hidden="true">/</span>}
            <span>{siteHost}</span>
          </p>
        </div>
      </PitchdeckSlide>
    </>
  );
}
