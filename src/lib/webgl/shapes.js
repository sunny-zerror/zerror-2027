/*
 * Voxel shapes for <ParticleVolume shape="…" />, drawn as pixel art: one character per voxel, rows
 * top to bottom. `depth` sets how many voxels thick each character is (centred front to back);
 * "." is empty. Keep a shape square-ish — its larger side is scaled to the same on-screen size.
 *
 * `tone` sets the stone each character's particles are drawn in, as the designer's particle renders
 * drew the site's icons (zerror-dev-handoff shared/zerror_particles.py, Home's What we do and the
 * expertise openings): `light` for outlines and frames, `dark` for fills, `white` for highlights,
 * which glow, and `grey` for a body between them (the gear's) — a character left out is `light`.
 * Characters exist for their tones as well as their depths: two as deep as each other are one
 * solid (voxel-field.js), only drawn in different stones.
 */
export const shapes = {
  /** A cog: eight teeth, a hole through the middle and a thinner hub set back inside it — a light rim round its edges, as the designer's gear had */
  gear: {
    depth: { "+": 4, "#": 4, o: 2 },
    tone: { "+": "light", "#": "grey", o: "dark" },
    rows: [
      "......+++++......",
      "......+###+......",
      "..++.+#####+.++..",
      "..+#+#######+#+..",
      "...+#########+...",
      "..+####+++####+..",
      "++####+...+####++",
      "+####+.....+####+",
      "+####+..o..+####+",
      "+####+.....+####+",
      "++####+...+####++",
      "..+####+++####+..",
      "...+#########+...",
      "..+#+#######+#+..",
      "..++.+#####+.++..",
      "......+###+......",
      "......+++++......",
    ],
  },

  /** A browser window: its frame and tab bar (three dots raised on it), the page set back inside — an image, two lines of text, a banner and three buttons */
  browser: {
    depth: { "#": 4, t: 4, d: 6, i: 2, l: 2, b: 2, u: 2 },
    tone: { "#": "light", t: "dark", d: "light", i: "dark", l: "light", b: "white", u: "light" },
    rows: [
      "..####################..",
      ".##tttttttttttttttttt##.",
      ".##dtdtdttttttttttttt##.",
      ".######################.",
      ".##..................##.",
      ".##.iiiii..lllllllll.##.",
      ".##.iiiii............##.",
      ".##.iiiii..llllll....##.",
      ".##.iiiii............##.",
      ".##..................##.",
      ".##.bbbbbbbbbbbbbb...##.",
      ".##.bbbbbbbbbbbbbb...##.",
      ".##..................##.",
      ".##..uuu..uuu..uuu...##.",
      ".##..................##.",
      ".######################.",
      "..####################..",
    ],
  },

  /** A shopping cart: the handle, a rim wider than the wire basket under it (a light line across it), the base and two wheels */
  cart: {
    depth: { h: 2, r: 6, "#": 5, "=": 5, b: 3, w: 4 },
    tone: { h: "light", r: "light", "#": "dark", "=": "light", b: "light", w: "light" },
    rows: [
      "hhh...................",
      "..hh..................",
      "...hh.................",
      "....rrrrrrrrrrrrrrrrrr",
      "....rrrrrrrrrrrrrrrrrr",
      ".....###..##..##..###.",
      ".....###..##..##..###.",
      ".....===============..",
      ".....###..##..##..##..",
      ".....###..##..##..##..",
      "......#############...",
      "......##..............",
      "......bbbbbbbbbbbbbbb.",
      "......bbbbbbbbbbbbbbb.",
      ".......www......www...",
      ".......www......www...",
    ],
  },

  /** A megaphone facing right: the cap, a cone widening to a deeper rim, the grip under it and three lines of sound — the cone's edges light, its mouth glowing */
  megaphone: {
    depth: { c: 5, "+": 7, "#": 7, r: 9, h: 3, w: 2 },
    tone: { c: "light", "+": "light", "#": "dark", r: "white", h: "light", w: "dark" },
    rows: [
      "..............rr......",
      ".............+rr......",
      "...........++#rr....ww",
      ".........++###rr...ww.",
      ".......++#####rr..ww..",
      "..ccc++#######rr......",
      ".cccc#########rr......",
      ".cccc#########rr......",
      ".cccc#########rr..wwww",
      ".cccc#########rr......",
      ".cccc#########rr......",
      "..ccc+########rr......",
      "......h#######rr..ww..",
      "......hhh++###rr...ww.",
      "......hhh..++#rr....ww",
      "......hhh....+rr......",
      "..............rr......",
    ],
  },

  /** A shop on its plot: the sign on its roof, a ribbed awning out over the front, a window and a door set back in the wall — and the same box either side, dimmer (the designer's: yours lit, the others dim) */
  store: {
    depth: { s: 5, "#": 9, a: 14, A: 11, w: 3, d: 5, b: 5, g: 16 },
    tone: { s: "white", "#": "light", a: "light", A: "grey", w: "white", d: "dark", b: "dark", g: "grey" },
    rows: [
      "..........ssssssss..........",
      "..........ssssssss..........",
      "..........ssssssss..........",
      "......################......",
      ".....aaAAaaAAaaAAaaAAaa.....",
      ".....aaAAaaAAaaAAaaAAaa.....",
      ".....aaAAaaAAaaAAaaAAaa.....",
      ".....aa##aa##aa##aa##aa.....",
      "......################......",
      "......##wwwwww########......",
      "......##wwwwww##dddd##......",
      "......##wwwwww##dddd##......",
      "......##wwwwww##dddd##......",
      "bbbb..##wwwwww##dddd##..bbbb",
      "bbbb..##########dddd##..bbbb",
      "bbbb..##########dddd##..bbbb",
      "bbbb..##########dddd##..bbbb",
      "bbbb..##########dddd##..bbbb",
      "gggggggggggggggggggggggggggg",
      "gggggggggggggggggggggggggggg",
    ],
  },

  /** A card terminal: its screen set back, glowing, its keys raised, the bill fed out of its top (a thin sheet, its lines raised) — and the card held to it, its signal between them */
  terminal: {
    depth: { r: 1, l: 3, "#": 9, s: 5, k: 12, c: 2, h: 4, v: 2 },
    tone: { r: "light", l: "white", "#": "dark", s: "white", k: "light", c: "grey", h: "light", v: "light" },
    rows: [
      "................r.r.r.r...",
      "................rrrrrrrr..",
      "................rllllllr..",
      "................rrrrrrrr..",
      "................rllllrrr..",
      "................rrrrrrrr..",
      "................rlllllrr..",
      "................rrrrrrrr..",
      "................rllrrllr..",
      "................rrrrrrrr..",
      "...............##########.",
      "..............############",
      "............v.##ssssssss##",
      "ccccccccc.v..v##ssssssss##",
      "cchhhcccc..v.v##ssssssss##",
      "cchhhcccc..v.v##ssssssss##",
      "ccccccccc..v.v############",
      "ccccccccc..v.v##kk#kk#kk##",
      "ccccccccc.v..v##kk#kk#kk##",
      "............v.############",
      "..............##kk#kk#kk##",
      "..............##kk#kk#kk##",
      "..............############",
      "..............##kk#kk#kk##",
      "..............##kk#kk#kk##",
      "...............##########.",
    ],
  },

  /** An assistant over its pedestal: a ball (deeper ring by ring, 1–4) with two eyes through it, a two-tier drum under it (deepest in the middle) and what it says beside it — a thin plate, two lines raised, glowing */
  assistant: {
    depth: { 1: 3, 2: 6, 3: 9, 4: 12, T: 16, U: 12, V: 7, P: 22, Q: 16, R: 9, m: 2, n: 4 },
    tone: { T: "grey", U: "grey", V: "grey", P: "dark", Q: "dark", R: "dark", n: "white" },
    rows: [
      ".........11211................",
      ".......122333221...mmmmmmmmmmm",
      "......12333433321..mmmmmmmmmmm",
      "......23344444332..mnnnnnnnnmm",
      ".....1234.444.4321.mmmmmmmmmmm",
      ".....1334.444.4331.mnnnnnnmmmm",
      ".....2344.444.4432.mmmmmmmmmmm",
      ".....1334.444.4331.mmmmmmmmmmm",
      ".....1234444444321.mmm........",
      "......23344444332..mm.........",
      "......12333433321.............",
      ".......122333221..............",
      ".........11211................",
      "..............................",
      "...VVUUTTTTTTTTTTUUVV.........",
      "...VVUUTTTTTTTTTTUUVV.........",
      "RRQQQPPPPPPPPPPPPPPQQQRR......",
      "RRQQQPPPPPPPPPPPPPPQQQRR......",
      "RRQQQPPPPPPPPPPPPPPQQQRR......",
      "RRQQQPPPPPPPPPPPPPPQQQRR......",
    ],
  },
};
