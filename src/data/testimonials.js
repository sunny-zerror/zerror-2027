/**
 * What clients say on the expertise pages — the same on each. Real quotes only, each approved by
 * the client (the website copy, 2026-12-18: the ones shown before were placeholders). While this
 * list is empty the section isn't on any page (Testimonials renders nothing). Each quote:
 *
 *   quote     the words, as the client approved them
 *   name      who said it
 *   role      their designation alone — the logo names the company
 *   initials  optional, for the circle beside the name (else from the name: "First Last" → "FL")
 *   company   the client. `logo`: its white SVG, a 288-unit square with its mark in the band 60 tall,
 *             114 down (shown black here), with where its mark sits across it (`x`, `width`) so it
 *             lines up on the left — the clients' old SVGs of this kind are in git history
 *             (public/images/software-and-tools/clients/, removed 2026-12-18 while unused). Without
 *             a logo, the company's name stands in.
 *   stat      optional — only once the client approves the number: `value` (a sign, a number, a
 *             unit, e.g. "+45%"), which counts up as the quote opens, and its `label`
 *
 * e.g. {
 *   quote: "…",
 *   name: "…",
 *   role: "Head of Digital",
 *   company: "…",
 *   logo: { src: "/images/testimonials/rpsg.svg", x: 44, width: 200 },
 *   stat: { value: "+45%", label: "…" },
 * }
 */
export const testimonials = [];
