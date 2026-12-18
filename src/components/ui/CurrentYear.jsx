"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};

/**
 * This year, always: a page rendered ahead (at build time) shows the year it was built in, `built`,
 * till it hydrates — then the visitor's own year, so the footer's © never goes stale between deploys
 */
export default function CurrentYear({ built }) {
  return useSyncExternalStore(
    never,
    () => new Date().getFullYear(),
    () => built,
  );
}
