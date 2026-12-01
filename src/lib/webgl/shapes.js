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
};
