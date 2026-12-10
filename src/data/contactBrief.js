/**
 * The contact page's brief (zerrorstudios.com/contact): the rough budgets and where people found
 * the studio — "What do you need?" uses projectKinds, the same choices as the header menu's form
 */
/** The contact page's first question, the two ways in — each kept in the address as ?type=<key> */
export const contactPaths = [
  {
    key: "project",
    label: "Start a project",
    description: "Tell us what you need and a rough budget, and we’ll be in touch.",
  },
  {
    key: "call",
    label: "Schedule a call",
    description: "Pick a day and a time that suit you for a video call with the team.",
  },
];

export const budgets = [
  "Under ₹2,00,000",
  "₹2,00,000 to ₹5,00,000",
  "₹5,00,000 to ₹10,00,000",
  "Above ₹10,00,000",
  "Not sure yet",
];

export const sources = ["Instagram", "LinkedIn", "Google", "A friend or client", "Other"];
