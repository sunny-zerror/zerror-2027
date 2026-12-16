/**
 * How a website usually runs (the Websites page), as a week planner: the phases across the top,
 * the days down the side, and what happens when — a guide, not a contract.
 */
export const runPhases = [
  { when: "Week 1", what: "First call" },
  { when: "Week 1 to 2", what: "Directions" },
  { when: "Week 2 to 3", what: "Design" },
  { when: "Week 3 to 5", what: "Build" },
  { when: "Week 5 to 6", what: "Go-live" },
  { when: "After", what: "Care" },
];

export const runDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/**
 * What happens, by phase (its index above) and day. `window`: the plus that opens it in the app
 * it happens in (runWindows.js, components/sections/websites/run-windows/)
 */
export const runEvents = [
  { phase: 0, day: "Mon", text: "We learn the brand", window: "meet" },
  { phase: 0, day: "Wed", text: "You get a proposal" },
  { phase: 1, day: "Tue", text: "Two to four directions", window: "directions" },
  { phase: 1, day: "Fri", text: "You pick one" },
  { phase: 2, day: "Mon", text: "Every page", window: "wireframes" },
  { phase: 2, day: "Thu", text: "Motion planned in", window: "motion" },
  { phase: 3, day: "Tue", text: "Same team builds it", window: "code" },
  { phase: 3, day: "Fri", text: "Follow along on a live link" },
  { phase: 4, day: "Wed", text: "Tested, set up for search", window: "lighthouse" },
  { phase: 4, day: "Thu", text: "Launched", window: "deploy" },
  { phase: 5, day: "Mon", text: "30 days of free fixes", window: "care" },
  { phase: 5, day: "Sat", text: "Monthly care" },
];
