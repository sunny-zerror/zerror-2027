/*
 * The site's chrome — the header bar and the sound toggle — comes in as a page opens. A page with
 * an intro of its own (the Home hero) marks itself `data-holds-chrome` and lets the chrome in once
 * its intro is far enough along (releaseChrome). Only on the page the visitor opens first: from
 * then on <html> carries `data-chrome-in`, and a page reached later finds the chrome already in.
 * globals.css hides the held chrome from the first paint.
 */

import { whenEntered } from "@/utils/entry";

const RELEASE = "chrome:release";

/**
 * Should the page never let it in (its intro stuck loading), the chrome comes in anyway this long
 * (ms) after the visitor has entered the site (entry.js)
 */
const WAIT = 20000;

const isIn = () => document.documentElement.hasAttribute("data-chrome-in");

/** Whether this page is holding the chrome back (browser only) */
export function chromeHeld() {
  return !isIn() && document.querySelector("[data-holds-chrome]") !== null;
}

/** The page's intro lets the chrome in */
export function releaseChrome() {
  if (isIn()) return;
  document.documentElement.setAttribute("data-chrome-in", "");
  window.dispatchEvent(new Event(RELEASE));
}

/**
 * Calls `callback` once the chrome may come in: at once on a page that doesn't hold it, otherwise
 * when the page lets it in (or after WAIT). Returns a function that cancels the wait.
 */
export function onChromeIn(callback) {
  if (!chromeHeld()) {
    document.documentElement.setAttribute("data-chrome-in", "");
    callback();
    return () => {};
  }
  let timer = 0;
  let stopped = false;
  const stop = () => {
    stopped = true;
    clearTimeout(timer);
    window.removeEventListener(RELEASE, run);
  };
  function run() {
    stop();
    releaseChrome();
    callback();
  }
  whenEntered().then(() => {
    if (!stopped) timer = setTimeout(run, WAIT);
  });
  window.addEventListener(RELEASE, run);
  return stop;
}
