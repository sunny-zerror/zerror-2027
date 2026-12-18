/** Where a client's two logos are: the real one (white) and the same in particles, framed alike */
const logos = (key) => ({
  logo: `/images/common/clients/${key}.webp`,
  particles: `/images/common/clients/${key}-particles.webp`,
});

/**
 * The clients the site shows, in order — Home's Clients grid (each logo in particles at rest, the real
 * one on hover: HomeClients, src/lib/webgl/clients-grid.js) and the marquee along the foot of every
 * expertise hero (ClientMarquee, the real logos).
 *
 * Logos in public/images/common/clients/, from the designer's pairs (feedback/new_client_logos,
 * 2026-12-18): <key>.webp and <key>-particles.webp, the same size and framing so they swap 1:1 —
 * trimmed to the mark with a hair of air round it, and a little more on the side its weight leans
 * away from, so the picture's middle is the mark's optical middle (half its ink's centroid's offset).
 * At the designer's resolution, not enlarged.
 *
 * `width` × `height`: the picture's size on the 1440 design (px; rem = px / 16), each logo balanced
 * by its area and how much ink it has — area ∝ density^-0.31, the mark no wider than 240 px nor
 * taller than 84 — as the designer's earlier layout was (fitted to it), so none looks heavier than
 * the rest. Change a logo: replace both files and work its size out the same way.
 */
export const clients = [
  { key: "thr", name: "The Hollywood Reporter India", width: 199.5, height: 58, ...logos("thr") },
  { key: "esquire", name: "Esquire India", width: 245, height: 40.5, ...logos("esquire") },
  { key: "manifest", name: "Manifest", width: 191, height: 56.5, ...logos("manifest") },
  { key: "robbreport", name: "Robb Report India", width: 237.5, height: 48, ...logos("robbreport") },
  { key: "skf", name: "Salman Khan Films", width: 138.5, height: 59.5, ...logos("skf") },
  { key: "po", name: "Point Of", width: 250.5, height: 27.5, ...logos("po") },
  { key: "disrptve", name: "Disrptve", width: 229, height: 38.5, ...logos("disrptve") },
  { key: "justnosh", name: "Just Nosh", width: 175.5, height: 46, ...logos("justnosh") },
  { key: "rpsg", name: "RP-Sanjiv Goenka Group", width: 229, height: 63.5, ...logos("rpsg") },
  { key: "madearth", name: "Mad Earth", width: 112, height: 95, ...logos("madearth") },
  { key: "rpsgmedia", name: "RPSG Media", width: 153, height: 68, ...logos("rpsgmedia") },
  { key: "akto", name: "Studio Akto", width: 150.5, height: 98, ...logos("akto") },
  { key: "heftyart", name: "Hefty Art", width: 259.5, height: 34.5, ...logos("heftyart") },
  { key: "nahara", name: "Nahara", width: 220, height: 42.5, ...logos("nahara") },
  { key: "sdaf", name: "Shivdutt Das Art Foundation", width: 174.5, height: 74.5, ...logos("sdaf") },
  { key: "reside", name: "Reside in Being", width: 244.5, height: 25.5, ...logos("reside") },
];

/** The widest of them on the design (px): every logo is scaled alike so this one fits its cell */
export const widestClient = Math.max(...clients.map(({ width }) => width));
