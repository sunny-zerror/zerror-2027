import { ImageResponse } from "next/og";
import { MARK, readSvg, Svg } from "@/app/og/card";
import { siteConfig } from "@/config/site";

/*
 * Interim favicon — the wordmark's "z", white on the intro screen's black, drawn at build time.
 * Next.js links it in <head> automatically. For the designer's set: delete this file and
 * apple-icon.js and drop icon.svg, favicon.ico (16/32/48) and apple-icon.png (180×180) into
 * src/app/, and icon-192.png, icon-512.png and icon-maskable-512.png into public/icons/, listed
 * in manifest.js.
 */
export const size = { width: 192, height: 192 };
export const contentType = "image/png";

export default async function Icon() {
  const mark = await readSvg(MARK);

  return new ImageResponse(
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        height: "100%",
        background: siteConfig.colors.void,
      }}
    >
      <Svg svg={mark} width={128} color={siteConfig.colors.background} />
    </div>,
    size,
  );
}
