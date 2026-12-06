import { MathUtils } from "three";
import { createNoise3D } from "@/lib/webgl/noise";
import { createHeight } from "@/lib/webgl/planet/terrain";

/*
 * About's land (the designer's assets/about/planet/room_v5.py, room_lake.py and lake2.py): the
 * hero's planet seen from a new place. The studio room stands on it a little way off the gate's
 * hill, square to a line across the land; 26 m beyond its back wall a small natural lake lies in a
 * hollow below the room's floor, its shore irregular, its banks melting into the land.
 *
 * Everything here is in the room's frame: x to the right, y straight ahead (out through the back
 * wall), heights from the room's floor. In three.js a point (x, y) of it at height h is (x, h, −y).
 */

/** The room's line across the planet (room_v5.py: from (1.6, −1.2) toward (−6, 14), the room 9 m along it) */
const ROOM_LINE = { from: [1.6, -1.2], toward: [-6, 14], along: 9 };

/** Where the room's floor is laid; the land is kept below it */
export const FLOOR = { x: [-8, 16], y: [-10, 9.8] };

/**
 * The lake (room_lake.py with render_frame3_lake.sh's settings): its centre, rough radius, the
 * water this far below the room's floor, and how far out its banks reach into the land
 */
export const LAKE = { center: [3.8, 35.8], radius: 9, drop: 2.6, banks: 34 };

/** The ground just past the arched door stays a step below the floor, sloping away (the door must stay clear) */
const THRESHOLD = { x: [1.6, 5.8], y: [9.8, 15], depth: 0.06, slope: 0.08 };

const smooth = (a, b, x) => MathUtils.smoothstep(x, a, b);

export function createLand() {
  const planet = createHeight();
  const [fromX, fromY] = ROOM_LINE.from;
  const length = Math.hypot(ROOM_LINE.toward[0] - fromX, ROOM_LINE.toward[1] - fromY);
  const ahead = [(ROOM_LINE.toward[0] - fromX) / length, (ROOM_LINE.toward[1] - fromY) / length];
  const right = [ahead[1], -ahead[0]];
  const origin = [fromX + ahead[0] * ROOM_LINE.along, fromY + ahead[1] * ROOM_LINE.along];
  const natural = (x, y) => planet(origin[0] + right[0] * x + ahead[0] * y, origin[1] + right[1] * x + ahead[1] * y);

  // The floor sits just above the highest land under the room (G4)
  let floor = -Infinity;
  for (const x of [-3, 0, 3, 6, 9]) for (const y of [0, 3, 6, 9]) floor = Math.max(floor, natural(x, y));
  floor += 0.05;

  const water = -LAKE.drop;
  const noise = createNoise3D(23);
  const [cx, cy] = LAKE.center;

  /** The shoreline's radius at an angle: two lobes, a small bay, noise; the far side wider (the script's step, softened) */
  const rim = (theta) =>
    LAKE.radius *
    (1 +
      0.22 * Math.sin(2 * theta + 0.7) +
      0.1 * Math.sin(3 * theta - 1.1) +
      0.26 * noise(Math.cos(theta) * 1.3, Math.sin(theta) * 1.3, 4)) *
    (1 + 0.25 * smooth(-0.25, 0.25, Math.sin(theta)));

  /** Roughly metres from the shore: below 0 in the water */
  const shore = (x, y) => Math.hypot(x - cx, y - cy) - rim(Math.atan2(y - cy, x - cx));

  function height(x, y) {
    let h = natural(x, y) - floor;
    const d = shore(x, y);
    if (d < LAKE.banks) {
      // The basin, shallow at the edge and deeper toward the middle; gentle banks rising out of it.
      // The script's steps at the waterline (−0.08 under it, +0.03 over it) eased in over a metre, so
      // the shore is a smooth line at any grid size rather than following the grid's cells
      const bowl =
        d < 0
          ? water - 0.08 * smooth(0, 1, -d) - 0.9 * smooth(0, 4, -d)
          : water + 0.06 * d + 0.012 * d * d + 0.03 * smooth(0, 1, d);
      const k = 0.6;
      const soft = Math.min(h, bowl) - (k * Math.max(0, k - Math.abs(h - bowl)) ** 2) / (4 * k);
      h = d < 0 ? soft : Math.max(soft, water + 0.02 * smooth(0, 0.5, d));
    }
    if (x > FLOOR.x[0] && x < FLOOR.x[1] && y > FLOOR.y[0] && y < FLOOR.y[1]) return Math.min(h, -0.15);
    if (x > THRESHOLD.x[0] && x < THRESHOLD.x[1] && y < THRESHOLD.y[1]) {
      const step = -THRESHOLD.depth - THRESHOLD.slope * (y - THRESHOLD.y[0]);
      const edge = Math.min(x - THRESHOLD.x[0], THRESHOLD.x[1] - x, THRESHOLD.y[1] - y);
      return Math.min(h, MathUtils.lerp(Math.max(h, step), step, smooth(0, 0.8, edge)));
    }
    return h;
  }

  return { height, water, rim, shore };
}
