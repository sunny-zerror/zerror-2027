import Image from "next/image";
import Eyebrow from "@/components/ui/Eyebrow";
import IceCut from "@/components/ui/IceCut";
import PlusMark from "@/components/ui/PlusMark";
import StarSky from "@/components/ui/StarSky";
import { homeClients } from "@/data/homeClients";
import { cn } from "@/utils/cn";
import { blink } from "@/utils/motion";

/** A logo's box: its size at 1x (rem, the 1440 design's px / 16), never wider than most of its cell */
const logoBox = ({ width }) => ({ width: `min(${width / 16}rem, 80%)` });

/** The grid's columns: on phones, and from md (its grid-cols-2 md:grid-cols-4) */
const COLUMNS = { phone: 2, md: 4 };

/**
 * Words behind the grid, out of focus (blur-glow) in the brand blue, each fading from solid to clear
 * along its gradient — scattered where they fall (the user, 2026-12-11: "dummy text in bg in random
 * place… blurred 20px… gradient opacity"). Phones show the first few only
 */
const GLOW_WORDS = [
  { text: "Trusted", at: "top-[8%] left-[-4%]", fade: "bg-linear-to-r" },
  { text: "Partners", at: "top-[34%] right-[-6%]", fade: "bg-linear-to-l" },
  { text: "Together", at: "bottom-[10%] left-[12%]", fade: "bg-linear-to-tr" },
  { text: "Brands", at: "top-[18%] left-[46%] max-md:hidden", fade: "bg-linear-to-b" },
  { text: "Since day one", at: "bottom-[30%] right-[18%] max-md:hidden", fade: "bg-linear-to-bl" },
];

/**
 * A plus at a corner of a cell, centred on the crossing of the grid's hairlines — half a pixel out
 * from the cell's own box, where the lines run
 */
const CORNERS = {
  topLeft: "top-[-0.5px] left-[-0.5px] -translate-1/2",
  topRight: "top-[-0.5px] right-[-0.5px] translate-x-1/2 -translate-y-1/2",
  bottomLeft: "bottom-[-0.5px] left-[-0.5px] -translate-x-1/2 translate-y-1/2",
  bottomRight: "right-[-0.5px] bottom-[-0.5px] translate-1/2",
};

/**
 * Which corners of the cell at `index` (of `count`) carry a plus, so every crossing of the lines has
 * exactly one: each cell its top left; the last of each row its top right too; the cells of the
 * last row their bottom left; and the last of those its bottom right — for both column counts
 */
function plusesOf(index, count) {
  const at = (columns) => {
    const endOfRow = index % columns === columns - 1 || index === count - 1;
    const lastRow = index >= count - (count % columns || columns);
    return { topLeft: true, topRight: endOfRow, bottomLeft: lastRow, bottomRight: endOfRow && lastRow };
  };
  const phone = at(COLUMNS.phone);
  const md = at(COLUMNS.md);
  return Object.keys(CORNERS)
    .filter((corner) => phone[corner] || md[corner])
    .map((corner) => ({
      corner,
      shown: cn(!phone[corner] && "max-md:hidden", !md[corner] && "md:hidden"),
    }));
}

/**
 * Clients (Home chapter 05): a grid of logos drawn in particles. Its lines are borders and nothing
 * fills the cells, so as it comes into view there's only the grid — a plus on every crossing of its
 * lines — then the logos come in one by one, row by row (the reveal moves the logos alone). Hovered,
 * a cell fills with the brand blue, its particles settle into the real logo and the client's name
 * appears bottom left (300 ms ease-out). Otherwise each logo blinks on its own beat, as the footer's
 * pieces do (animate-flicker). The logos are the proof — no heading, the label only. Behind it all,
 * a few words glow out of focus in the brand blue (GLOW_WORDS).
 * All on the Home hero's starry black sky (StarSky). It comes in right after What we do as the page
 * scrolls (the user, 2026-12-11: normal scroll, no vacant space between them), its top cut by the
 * IGLOO clone's level ice crack as What we do's foot is — as About's team comes in out of the walk
 * (the user, 2026-12-14): the sky cutting its own side, smeared, its logos and words masked
 * (data-cut-mask). It goes on to the closing call as the page scrolls.
 */
export default function HomeClients() {
  return (
    <IceCut arrive space={false}>
      <section aria-labelledby="clients-title" className="section relative isolate overflow-clip text-paper">
        {/* Its black, cut by the crack as its words are — the sky cuts its own side, clear beyond it, so
            What we do's backdrop shows above the crack as it goes */}
        <div data-cut-mask aria-hidden="true" className="absolute inset-0 -z-30 bg-void" />
        <StarSky cut className="-z-20" />
        <div data-cut-mask aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 select-none">
          {GLOW_WORDS.map(({ text, at, fade }) => (
            <span
              key={text}
              className={cn(
                "absolute font-primary text-display whitespace-nowrap blur-glow",
                "from-brand to-transparent bg-clip-text text-transparent",
                fade,
                at,
              )}
            >
              {text}
            </span>
          ))}
        </div>

        <div data-cut-mask className="container">
          <Eyebrow as="h2" id="clients-title" data-reveal="fade">
            Clients
          </Eyebrow>

          <ul
            data-reveal="stagger"
            className="mt-stack grid grid-cols-2 border-t border-l border-paper/10 md:mt-section md:grid-cols-4"
          >
            {homeClients.map((client, index) => (
              <li
                key={client.key}
                className="group relative center aspect-4/3 border-r border-b border-paper/10 transition-colors duration-300 ease-out hover:bg-brand"
              >
                {plusesOf(index, homeClients.length).map(({ corner, shown }) => (
                  <PlusMark key={corner} className={cn(CORNERS[corner], shown)} />
                ))}
                <span data-reveal-item className="block" style={logoBox(client)}>
                  {/* Blinking as the footer does, each on its own beat; steady while hovered, so the real logo shows clean */}
                  <span style={blink(index)} className="relative block animate-flicker group-hover:animate-none">
                    <Image
                      src={`/images/home/clients/${client.key}-particles.png`}
                      alt={client.name}
                      width={client.width * 2}
                      height={client.height * 2}
                      sizes="(min-width: 48rem) 17rem, 40vw"
                      className="h-auto w-full transition-opacity duration-300 ease-out group-hover:opacity-0"
                    />
                    <Image
                      src={`/images/home/clients/${client.key}.png`}
                      alt=""
                      width={client.width * 2}
                      height={client.height * 2}
                      sizes="(min-width: 48rem) 17rem, 40vw"
                      className="absolute inset-0 h-auto w-full opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100"
                    />
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="absolute bottom-3 left-3 text-label text-paper opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100 md:bottom-4 md:left-4"
                >
                  {client.name}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </IceCut>
  );
}
