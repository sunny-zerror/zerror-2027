import Image from "next/image";
import { runWindows } from "@/data/runWindows";
import { cn } from "@/utils/cn";
import { Comment, Figma, Frame } from "./parts";

const { summary, file, sample, options, comment, panel } = runWindows.directions;

/** A direction's heading face */
const FACES = { accent: "accent-font", primary: "primary-font", mono: "font-mono" };

/** Its buttons' corners */
const CORNERS = { square: "rounded-none", pill: "rounded-full", outline: "rounded-none" };

/** A direction's name on the canvas */
const label = (option, index) => `Direction ${index + 1} — ${option.name}`;

/** One direction as a style tile: its mood photo, type, a headline in it, its colours and buttons */
function Tile({ option, index }) {
  const outline = option.button === "outline";
  return (
    <div className="flex h-full flex-col bg-paper text-ink">
      <div className="relative aspect-square md:aspect-4/3">
        <Image src={option.image} alt={option.alt} fill sizes="(min-width: 48rem) 20rem, 9rem" className="cover" />
      </div>
      <div className="flex flex-col gap-3 p-3 md:gap-5 md:p-5">
        <p className="text-ui-sm">
          <span className="font-semibold">
            0{index + 1} {option.name}
          </span>
          <span className="block text-muted max-md:hidden">{option.note}</span>
        </p>
        <p className="flex items-end gap-3">
          <span className={cn("text-h4 leading-none md:text-h2", FACES[option.font])}>Aa</span>
          <span className="text-ui-sm text-muted max-md:hidden">
            {option.fontName}
            <br />+ Noto Sans
          </span>
        </p>
        <div>
          <p className={cn("text-ui leading-tight md:text-h5", FACES[option.font])}>{sample.title}</p>
          <p className="mt-1.5 text-ui-sm text-muted max-md:hidden">{sample.text}</p>
        </div>
        <ul className="flex gap-1 md:gap-2">
          {option.colors.map((color) => (
            <li key={color} className="flex flex-col items-center gap-1">
              <span className="size-4.5 rounded-full border border-line md:size-8" style={{ backgroundColor: color }} />
              <span className="font-mono text-ui-sm text-muted max-md:hidden">{color.slice(1)}</span>
            </li>
          ))}
        </ul>
        <span className="flex gap-2">
          <span
            style={
              outline
                ? { color: option.accent, borderColor: option.accent }
                : { backgroundColor: option.accent, borderColor: option.accent }
            }
            className={cn(
              "border px-3 py-1.5 text-ui-sm md:px-4 md:py-2",
              !outline && "text-paper",
              CORNERS[option.button],
            )}
          >
            {sample.action}
          </span>
          <span className={cn("border border-line px-4 py-2 text-ui-sm max-md:hidden", CORNERS[option.button])}>
            View all
          </span>
        </span>
      </div>
    </div>
  );
}

/**
 * Tue, weeks 1–2 — two to four directions, as style tiles side by side on a Figma canvas: each with
 * its mood photo, headline face, colours and buttons; nobo.'s founder's comment on the one that feels
 * right, and the first one's styles in the Design panel.
 */
export default function DirectionsApp() {
  return (
    <>
      <p className="sr-only">{summary}</p>
      <div aria-hidden="true" className="h-full">
        <Figma file={file} pages={["Directions"]} page="Directions" layers={options.map(label)} panel={panel}>
          <div className="relative flex gap-3 p-4 md:gap-8 md:p-10">
            {options.map((option, index) => (
              <Frame key={option.name} name={label(option, index)} selected={index === 0} className="w-36 md:w-80">
                <Tile option={option} index={index} />
              </Frame>
            ))}
            <Comment comment={comment} className="top-36 left-72 max-md:hidden" />
          </div>
        </Figma>
      </div>
    </>
  );
}
