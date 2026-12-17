/*
 * Import GSAP from here — never from "gsap" directly — so every plugin is registered once
 * and every file shares the same ScrollTrigger:
 *
 *   import { gsap, CustomEase, ScrollTrigger, SplitText, useGSAP } from "@/lib/gsap";
 */
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(CustomEase, ScrollTrigger, SplitText, useGSAP);

// A phone's address bar showing or hiding as the page scrolls isn't a resize: re-measuring every
// pinned section then stalled the scroll and jolted what's on screen
ScrollTrigger.config({ ignoreMobileResize: true });

export { gsap, CustomEase, ScrollTrigger, SplitText, useGSAP };
