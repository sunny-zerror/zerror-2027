import { runWindows } from "@/data/runWindows";
import { Figma, Frame } from "./parts";
import { ShopHome, ShopProduct } from "./Shop";

const { summary, file, pages, page, layers, layer, frames, flow, panel } = runWindows.motion;

/** The prototype panel's easing: ease out (cubic-bezier 0.22, 1, 0.36, 1), drawn on a 100-unit square */
function Easing() {
  return (
    <div className="p-4">
      <svg viewBox="-4 -4 108 108" className="w-full rounded-md bg-app-raised">
        <path d="M0 100 L100 0" className="stroke-paper/15" strokeDasharray="3 3" fill="none" />
        <path d="M0 100 C22 0 36 0 100 0" className="stroke-glint" strokeWidth="2.5" fill="none" />
        <circle cx="0" cy="100" r="3" className="fill-paper" />
        <circle cx="100" cy="0" r="3" className="fill-paper" />
      </svg>
      <p className="mt-2 font-mono text-ui-sm text-paper/50">cubic-bezier(0.22, 1, 0.36, 1)</p>
    </div>
  );
}

/**
 * Thu, weeks 2–3 — the approved design in Figma, with its motion planned in: the homepage in full
 * colour playing its opening as it's set (words rise, photos settle), a product wired to its page in
 * the prototype's blue, and the Prototype panel saying how it moves.
 */
export default function MotionApp() {
  return (
    <>
      <p className="sr-only">{summary}</p>
      <div aria-hidden="true" className="h-full">
        <Figma
          file={file}
          pages={pages}
          page={page}
          layers={layers}
          layer={layer}
          tab="Prototype"
          panel={panel}
          extra={<Easing />}
        >
          <div className="flex flex-col items-start gap-6 p-5 md:flex-row md:gap-0 md:p-10">
            <Frame name={frames.home} badge={flow} selected className="w-80 md:w-150" aspect="aspect-4/3">
              <ShopHome play hotspot sizes="(min-width: 48rem) 40vw, 80vw" />
            </Frame>
            {/* The noodle: from the product (its card's edge, low on the home frame) to its page */}
            <svg viewBox="0 0 96 472" preserveAspectRatio="none" className="h-118 w-24 shrink-0 max-md:hidden">
              <path
                d="M0 428 C60 428 36 260 90 260"
                fill="none"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
                className="stroke-brand"
              />
              <circle cx="2" cy="428" r="4" className="fill-brand" />
              <path d="M88 254 L96 260 L88 266 Z" className="fill-brand" />
            </svg>
            <Frame name={frames.product} className="w-80 md:mt-24 md:w-110" aspect="aspect-4/3">
              <ShopProduct sizes="(min-width: 48rem) 30vw, 80vw" />
            </Frame>
          </div>
        </Figma>
      </div>
    </>
  );
}
