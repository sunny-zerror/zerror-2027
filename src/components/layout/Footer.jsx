import Image from "next/image";
import DevHint from "@/components/ui/DevHint";
import NavLink from "@/components/ui/NavLink";
import { navigation, siteConfig } from "@/config/site";
import { cn } from "@/utils/cn";

/** The logo's letters — white SVGs in public/images/common/footer/ — and their drawn sizes */
const LETTERS = {
  z: [313, 313],
  e: [331, 332],
  r: [66, 109],
  o: [90, 109],
};

/**
 * From md up, a 9 × 3 grid, cell by cell (`{}` stays empty): a letter of the logo; a line or a
 * cursor bar (`text`) at the cell's `from` edge, which slides to the other edge on hover; the
 * social links; or the small print. The layout of zerrorstudios.com's footer. On Home, a picture
 * from the closing call falls onto each letter with a `tile` and glitches into it (HomeClosing).
 */
const CELLS = [
  { text: "Built to last.", from: "top" },
  {},
  { letter: "e", tile: "idea" },
  {},
  { text: "Prototypes that bring ideas to life.", from: "bottom" },
  {},
  { text: "|", from: "top" },
  { letter: "o" },
  {},

  { text: "|", from: "bottom" },
  { letter: "z", tile: "design" },
  {},
  { text: "|", from: "top" },
  {},
  { letter: "r", tile: "build" },
  {},
  { text: "Design. Development. Marketing.", from: "bottom" },
  { letter: "r" },

  { text: "Where ideas become usable.", from: "bottom" },
  {},
  {},
  { letter: "r", tile: "launch" },
  { text: "Refine through feedback.", from: "top" },
  { text: "|", from: "bottom" },
  { socials: true },
  {},
  { smallPrint: true },
];

/** Phones: a 3 × 4 grid, the white logo over its middle */
const PHONE_CELLS = [
  { text: "Built to last.", from: "bottom" },
  {},
  { text: "|", from: "bottom" },
  {},
  {},
  {},
  {},
  {},
  { socials: true },
  { smallPrint: true, from: "top" },
  { text: "|", from: "top" },
  {},
];

/** The social profiles (siteConfig.socials) the footer lists */
const SOCIALS = [
  { key: "instagram", label: "Instagram" },
  { key: "linkedin", label: "LinkedIn" },
];

/** Offsets for the blink (seconds), so no two pieces blink together — fixed, so every render matches */
const BLINK_DELAYS = [
  6.2, 1.4, 8.7, 3.9, 0.5, 7.3, 2.8, 9.6, 4.4, 5.8, 1.9, 7.9, 3.1, 6.8, 0.9, 8.2, 2.3, 5.1, 9.1, 4.8,
];
const blink = (n) => ({ animationDelay: `${BLINK_DELAYS[n % BLINK_DELAYS.length]}s` });

const LABEL = "text-label font-light";
const EASE = "duration-500 ease-out-expo";

function Socials({ className, n }) {
  const links = SOCIALS.filter(({ key }) => siteConfig.socials[key]);
  if (!links.length) {
    return (
      <div className={className}>
        <DevHint>instagram and linkedin under socials</DevHint>
      </div>
    );
  }

  // The label size on the list itself, so each item's line is the label's, not the body's
  return (
    <ul className={cn("flex flex-col gap-1", LABEL, className)}>
      {links.map(({ key, label }, i) => (
        <li key={key}>
          <a
            href={siteConfig.socials[key]}
            target="_blank"
            rel="noopener noreferrer"
            style={blink(n + i)}
            className="animate-flicker hover:underline"
          >
            {label}
          </a>
        </li>
      ))}
    </ul>
  );
}

function SmallPrint({ className, n }) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <p style={blink(n)} className={cn(LABEL, "animate-flicker")}>
        © {new Date().getFullYear()} {siteConfig.legalName}
      </p>
      {navigation.legal.map((item, i) => (
        <NavLink
          key={item.href}
          href={item.href}
          style={blink(n + i + 1)}
          className={cn(LABEL, "w-fit animate-flicker hover:underline")}
        >
          {item.label}
        </NavLink>
      ))}
    </div>
  );
}

/** One cell of the grid — with `hover`, it fills with the brand blue and its line or letter moves */
function Cell({ cell, n, hover }) {
  const { letter, tile, text, socials, smallPrint, from = "bottom" } = cell;
  const edge = cn("absolute inset-x-3", from === "top" ? "top-1/20" : "bottom-1/20");
  // To the other edge: its far side lands where its near side was
  const slide =
    from === "top"
      ? "group-hover:top-19/20 group-hover:-translate-y-full"
      : "group-hover:bottom-19/20 group-hover:translate-y-full";

  return (
    <div
      className={cn(
        "group relative flex items-center justify-center rounded-md border border-paper/10",
        hover && `transition-colors ${EASE} hover:bg-brand`,
      )}
    >
      {letter && (
        <Image
          src={`/images/common/footer/${letter}.svg`}
          alt=""
          width={LETTERS[letter][0]}
          height={LETTERS[letter][1]}
          unoptimized
          data-tile={tile}
          style={blink(n)}
          className={cn(
            "h-22 w-auto animate-flicker",
            hover && `transition-transform ${EASE} group-hover:-translate-y-5`,
          )}
        />
      )}
      {text && (
        <span
          aria-hidden={text === "|" || undefined}
          style={blink(n)}
          className={cn(LABEL, edge, "animate-flicker", hover && `transition-all ${EASE} ${slide}`)}
        >
          {text}
        </span>
      )}
      {socials && <Socials className={edge} n={n} />}
      {smallPrint && <SmallPrint className={edge} n={n} />}
    </div>
  );
}

/**
 * The site's footer, after zerrorstudios.com's: a screen-tall grid of outlined cells — the logo's
 * letters scattered through it with a few lines, the socials and the small print, each blinking on
 * its own beat (animate-flicker). From md up a cell fills with the brand blue under the pointer,
 * and its line slides to the other edge (its letter lifts).
 *
 * See-through on a page that keeps the hero's backdrop fixed behind everything (on-backdrop: the
 * software-and-tools stage, which reads data-shape="none" as "the backdrop alone here, no gear").
 * Elsewhere it stands on the same night haze in CSS (bg-night-haze), held still against the screen.
 * On a page that's one screen and nothing more (on-one-screen: the Work grid) it steps aside, as it
 * does on one that ends with its own last word (on-footerless: the pitch deck).
 */
export default function Footer() {
  return (
    <footer
      data-shape="none"
      className="bg-void text-paper on-backdrop:bg-transparent on-backdrop:bg-none on-one-screen:hidden on-footerless:hidden"
    >
      <div className="hidden h-svh grid-cols-9 grid-rows-3 padding py-3 md:grid">
        {CELLS.map((cell, index) => (
          <Cell key={index} cell={cell} n={index} hover />
        ))}
      </div>

      <div className="relative grid h-svh grid-cols-3 grid-rows-4 padding py-3 md:hidden">
        {PHONE_CELLS.map((cell, index) => (
          <Cell key={index} cell={cell} n={index} />
        ))}
        <Image
          src={siteConfig.logoLight}
          alt={siteConfig.name}
          width={215}
          height={44}
          unoptimized
          className="pointer-events-none absolute top-1/2 left-1/2 w-4/5 -translate-1/2"
        />
      </div>
    </footer>
  );
}
