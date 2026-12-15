"use client";

import { useEffect, useRef } from "react";
import { createPixelSigns, signsBox } from "@/lib/pixel-signs";

const share = (value, of) => `${(value / of) * 100}%`;

/**
 * The live screens of a Meet Zcom card's art (zcomCards' `art.signs`): a canvas over the picture's
 * dot-matrix signs that redraws them, so their symbols change — every screen at once, each to a
 * different one (a pencil, a plus, a smile, a tick, code brackets, an arrow, a heart, a star), over
 * and over (src/lib/pixel-signs.js). With reduced motion it stays empty and the picture's own
 * symbols show. Decorative: the art carries the words.
 */
export default function EcommerceMeetZcomSigns({ art }) {
  const canvasRef = useRef(null);
  const box = signsBox(art.signs);

  useEffect(() => {
    const signs = createPixelSigns(canvasRef.current, { screens: art.signs, box: signsBox(art.signs) });
    return () => signs?.destroy();
  }, [art.signs]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        left: share(box.left, art.width),
        top: share(box.top, art.height),
        width: share(box.width, art.width),
        aspectRatio: `${box.width} / ${box.height}`,
      }}
      className="absolute"
    />
  );
}
