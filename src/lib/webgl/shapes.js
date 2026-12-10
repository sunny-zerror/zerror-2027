/*
 * Voxel shapes for <ParticleVolume shape="…" />, drawn as pixel art: one character per voxel, rows
 * top to bottom. `depth` sets how many voxels thick each character is (centred front to back);
 * "." is empty. Keep a shape square-ish — its larger side is scaled to the same on-screen size.
 */
export const shapes = {
  /** A cog: eight teeth, a hole through the middle and a thinner hub set back inside it */
  gear: {
    depth: { "#": 4, o: 2 },
    rows: [
      "......#####......",
      "......#####......",
      "..##.#######.##..",
      "..#############..",
      "...###########...",
      "..#############..",
      "#######...#######",
      "######.....######",
      "######..o..######",
      "######.....######",
      "#######...#######",
      "..#############..",
      "...###########...",
      "..#############..",
      "..##.#######.##..",
      "......#####......",
      "......#####......",
    ],
  },

  /** A browser window: its frame and tab bar (three dots raised on it), the page set back inside — an image, two lines of text, a banner and three buttons */
  browser: {
    depth: { "#": 4, d: 6, o: 2 },
    rows: [
      "..####################..",
      ".######################.",
      ".##d#d#d###############.",
      ".######################.",
      ".##..................##.",
      ".##.ooooo..ooooooooo.##.",
      ".##.ooooo............##.",
      ".##.ooooo..oooooo....##.",
      ".##.ooooo............##.",
      ".##..................##.",
      ".##.oooooooooooooo...##.",
      ".##.oooooooooooooo...##.",
      ".##..................##.",
      ".##..ooo..ooo..ooo...##.",
      ".##..................##.",
      ".######################.",
      "..####################..",
    ],
  },

  /** A shopping cart: the handle, a rim wider than the wire basket under it, the base and two wheels */
  cart: {
    depth: { h: 2, r: 6, "#": 5, b: 3, w: 4 },
    rows: [
      "hhh...................",
      "..hh..................",
      "...hh.................",
      "....rrrrrrrrrrrrrrrrrr",
      "....rrrrrrrrrrrrrrrrrr",
      ".....###..##..##..###.",
      ".....###..##..##..###.",
      ".....###############..",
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

  /**
   * The cart that rides Meet Zcom's line (ParticleShape), seen from its side: the handle, the rim, a
   * solid basket narrowing under it with three raised slats, the post down to the base and two wheels
   */
  trolley: {
    depth: { h: 3, r: 6, "#": 4, s: 6, b: 4, w: 5 },
    rows: [
      "hhhh..................",
      "hhhh..................",
      "...hhh................",
      "....rrrrrrrrrrrrrrrrrr",
      "....rrrrrrrrrrrrrrrrrr",
      "....#################.",
      "....##ssssssssssss##..",
      "....################..",
      "....##sssssssssss##...",
      "....###############...",
      "....##ssssssssss##....",
      "....##############....",
      "....##................",
      "....bbbbbbbbbbbbbb....",
      "....bbbbbbbbbbbbbb....",
      ".....www.....www......",
      ".....www.....www......",
    ],
  },

  /** A megaphone facing right: the cap, a cone widening to a deeper rim, the grip under it and three lines of sound */
  megaphone: {
    depth: { c: 5, "#": 7, r: 9, h: 3, w: 2 },
    rows: [
      "..............rr......",
      ".............#rr......",
      "...........###rr....ww",
      ".........#####rr...ww.",
      ".......#######rr..ww..",
      "..ccc#########rr......",
      ".cccc#########rr......",
      ".cccc#########rr......",
      ".cccc#########rr..wwww",
      ".cccc#########rr......",
      ".cccc#########rr......",
      "..ccc#########rr......",
      "......h#######rr..ww..",
      "......hhh#####rr...ww.",
      "......hhh..###rr....ww",
      "......hhh....#rr......",
      "..............rr......",
    ],
  },
};
