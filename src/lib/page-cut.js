import { getImageProps } from "next/image";
import { gsap } from "@/lib/gsap";
import { cutShift } from "@/lib/ice-cut";
import { prefersReducedMotion } from "@/utils/motion";

/*
 * Leaving a page for the next through the ice cut (src/lib/ice-cut.js), as if that page were the next
 * section down (the user, 2026-12-09: "first scroll my work page in full speed and with my section
 * based transition, change my page into work detail page"). A project clicked on the Work page: the
 * page rushes on — its scroll (or the grid) speeding up to full speed — then the crack comes up the
 * screen, fast as the rush left it and settling, the project's page below it (src/lib/webgl/page-cut.js:
 * its opening, as it will stand, rising the last of the way into place), the Work page drifting up
 * only the little the clone's first scene does, above it. The cut done, the project's page takes the
 * place of its picture and the canvas goes. Nothing on the page answers the pointer meanwhile (main
 * inert), nor does the page scroll (Lenis stopped). With reduced motion there's no cut: the link goes
 * as any other.
 */

/**
 * The rush: `screens` of scroll in `duration` s, speeding up all the way (the user: "scroll it to 500
 * page with full speed" — five screens); the cut: `duration` s on `ease`;
 * the longest the arriving page's picture and canvas are waited for once the rush is done (`wait`,
 * s) — the page then simply goes — and the longest the arriving page is waited for (`land`, s)
 */
export const PAGE_CUT = {
  rush: { duration: 0.9, screens: 5 },
  cut: { duration: 1.4, ease: "power3.out" },
  wait: 2.5,
  land: 8,
};

let busy = false;

const delay = (seconds) => new Promise((resolve) => window.setTimeout(resolve, seconds * 1000));
const frame = () => new Promise((resolve) => window.requestAnimationFrame(resolve));

/** The arriving page's picture, fetched as its own <Image fill sizes="100vw"> will be (so it's there for it), decoded */
function loadPicture(src) {
  const { props } = getImageProps({ src, alt: "", fill: true, sizes: "100vw" });
  const image = new Image();
  if (props.srcSet) {
    image.sizes = props.sizes;
    image.srcset = props.srcSet;
  }
  image.src = props.src;
  return image.decode().then(() => image);
}

/** The arriving page's canvas, its picture drawn and the cut ready to draw — null where it can't be */
async function prepareArrival(src) {
  const [{ createPageArrival }, image] = await Promise.all([import("@/lib/webgl/page-cut"), loadPicture(src)]);
  const arrival = createPageArrival();
  if (!arrival) return null;
  try {
    await arrival.prepare(image);
    return arrival;
  } catch (error) {
    arrival.dispose();
    throw error;
  }
}

/** The rush's speed at its end, px a second: twice its average, speeding up evenly from none */
export function rushSpeed() {
  const { duration, screens } = PAGE_CUT.rush;
  return (2 * screens * window.innerHeight) / duration;
}

/** The page's own rush: its scroll speeding up to the rush's speed, as far on as it can go. Settles at its end */
export function rushPage() {
  const { lenis } = window;
  if (!lenis) return Promise.resolve();
  const { duration, screens } = PAGE_CUT.rush;
  const full = screens * window.innerHeight;
  const distance = Math.min(full, lenis.limit - lenis.scroll);
  if (distance < 1) return Promise.resolve();
  return new Promise((resolve) =>
    lenis.scrollTo(lenis.scroll + distance, {
      // As fast at its end, wherever that is
      duration: duration * Math.sqrt(distance / full),
      easing: (t) => t * t,
      force: true,
      lock: true,
      onComplete: () => resolve(),
    }),
  );
}

/** How the leaving page drifts up `lift` screens: its scroll going on ("scroll"), or main moved ("transform") */
function drifter(drift) {
  const height = window.innerHeight;
  const main = document.getElementById("main");
  const { lenis } = window;
  const from = lenis?.scroll ?? window.scrollY;
  if (drift === "transform")
    return (lift) => {
      main.style.transform = lift ? `translate3d(0, ${(-lift * height).toFixed(2)}px, 0)` : "";
    };
  return (lift) => lenis?.scrollTo(from + lift * height, { immediate: true, force: true });
}

/** The cut, over its time: the arriving page coming up, the leaving one drifting off. Settles at its end */
function playCut(arrival, drift) {
  const move = drifter(drift);
  const state = { progress: 0 };
  return new Promise((resolve) =>
    gsap.to(state, {
      progress: 1,
      ...PAGE_CUT.cut,
      onUpdate: () => {
        const { leaving, arriving } = cutShift(state.progress);
        move(leaving);
        arrival.set(state.progress, arriving);
      },
      onComplete: resolve,
    }),
  );
}

/**
 * Settles once `href`'s page is in, its opening's picture (data-cut-picture: `src`, through Next's
 * image optimiser or not) painted — or after PAGE_CUT.land s
 */
async function landed(href, src) {
  const { pathname } = new URL(href, window.location.href);
  const until = performance.now() + PAGE_CUT.land * 1000;
  while (performance.now() < until) {
    const picture = window.location.pathname === pathname ? document.querySelector("img[data-cut-picture]") : null;
    const its = picture && decodeURIComponent(picture.currentSrc || picture.src).includes(src);
    if (its && picture.complete && picture.naturalWidth) {
      await picture.decode().catch(() => {});
      // Laid out and painted under the canvas
      await frame();
      await frame();
      return;
    }
    await frame();
  }
}

/** The cut, from the click to the next page in place. `went` hears that the page has been sent on */
async function run(href, { picture, router, rush, drift }, went) {
  const main = document.getElementById("main");
  const { lenis } = window;
  main.inert = true;
  router.prefetch(href);
  const arriving = prepareArrival(picture).catch((error) => {
    console.warn("The page cut could not be made ready:", error);
    return null;
  });

  let arrival = null;
  try {
    await Promise.race([rush(), delay(PAGE_CUT.rush.duration + 1)]);
    lenis?.stop();
    arrival = await Promise.race([arriving, delay(PAGE_CUT.wait).then(() => null)]);
    if (arrival) await playCut(arrival, drift);
    // Too late, or not to be had: the page simply goes
    else arriving.then((late) => late?.dispose());

    // The picture covers the screen now: the leaving page back in place under it, and the next one in
    main.style.transform = "";
    router.push(href);
    went();
    if (arrival) await landed(href, picture);
  } finally {
    arrival?.dispose();
  }
}

/**
 * Leaves for `href` through the cut — `picture`: the image its page opens on, across the screen
 * (ProjectHero's, marked data-cut-picture there); `router`: next/navigation's; `rush`: the page's own
 * rush, a promise for its end (the page's scroll, by default); `drift`: how the page drifts off as
 * the cut goes ("scroll", or "transform" for a page of one screen). False, doing nothing, with
 * reduced motion: the link should then go as it would. While a cut's under way, another is ignored
 */
export function cutToPage(href, { picture, router, rush = rushPage, drift = "scroll" }) {
  if (prefersReducedMotion()) return false;
  if (busy) return true;
  busy = true;
  let gone = false;
  run(href, { picture, router, rush, drift }, () => (gone = true))
    .catch((error) => {
      console.warn("The page cut failed:", error);
      if (!gone) router.push(href);
    })
    .finally(() => {
      busy = false;
      const main = document.getElementById("main");
      if (main) {
        main.inert = false;
        main.style.transform = "";
      }
      window.lenis?.start();
    });
  return true;
}

/** Whether a click on a link is a plain one, for the cut — not one for a new tab or window, or a download */
export function plainClick(event) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}
