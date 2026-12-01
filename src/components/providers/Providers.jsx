"use client";

import { ViewTransitions } from "next-view-transitions";
import GlobalAnimations from "@/components/animation/GlobalAnimations";
import LenisScroll from "@/components/providers/LenisScroll";
import { MenuProvider } from "@/components/providers/MenuProvider";

/** Client-side wiring for every page: page transitions, smooth scroll, scroll animations and the header menu */
export default function Providers({ children }) {
  return (
    <ViewTransitions>
      <LenisScroll />
      <MenuProvider>{children}</MenuProvider>
      <GlobalAnimations />
    </ViewTransitions>
  );
}
