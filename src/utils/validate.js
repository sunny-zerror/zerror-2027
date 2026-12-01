/* Form input checks — the same on the page (before sending) and in the API routes */

export const isEmail = (value = "") => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim());

/** Trimmed text, cut to a maximum length */
export const clip = (value, max) =>
  String(value ?? "")
    .trim()
    .slice(0, max);
