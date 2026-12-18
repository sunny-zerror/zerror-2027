import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";

/*
 * What the generated share cards (/og/<name>) and icons (icon.js, apple-icon.js) are drawn with,
 * at build time. Interim: the designer's files replace them (see shareCards in src/config/site.js).
 */

/**
 * The white logo (siteConfig.logoLight) and the wordmark's "z", read from public/ — written out in
 * full so the build traces just these two files
 */
export const LOGO = join(process.cwd(), "public/logo.svg");
export const MARK = join(process.cwd(), "public/images/common/footer/z.svg");

/** A one-colour SVG file: its viewBox, size and the outlines of its paths */
export async function readSvg(file) {
  const svg = await readFile(file, "utf8");
  const viewBox = svg.match(/viewBox="([^"]+)"/)[1];
  const [, , width, height] = viewBox.split(/\s+/).map(Number);
  const paths = [...svg.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((match) => match[1]);
  return { viewBox, width, height, paths };
}

/** That SVG drawn `width` px wide, in one colour */
export function Svg({ svg, width, color }) {
  return (
    <svg viewBox={svg.viewBox} width={width} height={Math.round((width * svg.height) / svg.width)}>
      {svg.paths.map((d) => (
        <path key={d} d={d} fill={color} />
      ))}
    </svg>
  );
}

const CARD = { width: 1200, height: 630 };
/** WhatsApp may crop the card to a square from its middle: the headline stays inside it */
const SAFE = 630;

/** Large: the shorter the headline, the bigger, from 96px down to 52px */
const fontSizeFor = (headline) => Math.round(Math.min(96, Math.max(52, 116 - 1.2 * headline.length)));

/**
 * A 1200×630 share card in the designer's spec: black, the zerror logo small at the top left, the
 * page's headline large in the middle (the still from the page's 3D scene comes with the designed files)
 */
export async function shareCard(headline) {
  const logo = await readSvg(LOGO);
  const { void: black, background: white } = siteConfig.colors;
  const fontSize = fontSizeFor(headline);

  return new ImageResponse(
    <div
      style={{ display: "flex", position: "relative", width: "100%", height: "100%", background: black, color: white }}
    >
      <div style={{ display: "flex", position: "absolute", top: 56, left: 64 }}>
        <Svg svg={logo} width={136} color={white} />
      </div>
      <div
        style={{
          display: "flex",
          position: "absolute",
          top: 0,
          left: (CARD.width - SAFE) / 2,
          width: SAFE,
          height: CARD.height,
          alignItems: "center",
          justifyContent: "center",
          padding: "0 32px",
        }}
      >
        <div
          style={{
            display: "flex",
            textAlign: "center",
            textWrap: "balance",
            fontSize,
            lineHeight: 1.1,
            letterSpacing: Math.round(fontSize * -0.02),
          }}
        >
          {headline}
        </div>
      </div>
    </div>,
    CARD,
  );
}
