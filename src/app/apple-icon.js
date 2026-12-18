import { ImageResponse } from "next/og";
import { MARK, readSvg, Svg } from "@/app/og/card";
import { siteConfig } from "@/config/site";

// Home-screen icon for iPhone/iPad: the "z" on solid black, as the favicon (icon.js). Replace with
// the designer's apple-icon.png (180×180, no transparency) when it arrives.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default async function AppleIcon() {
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
      <Svg svg={mark} width={104} color={siteConfig.colors.background} />
    </div>,
    size,
  );
}
