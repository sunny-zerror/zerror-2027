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

export { gsap, CustomEase, ScrollTrigger, SplitText, useGSAP };
