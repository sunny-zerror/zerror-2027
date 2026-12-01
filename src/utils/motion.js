/** Whether the visitor asked for less motion: interface animations should then jump to their end */
export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
