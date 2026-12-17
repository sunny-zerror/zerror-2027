"use client";

import { RiArrowLeftLine, RiArrowRightLine } from "@remixicon/react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import ContactCall from "@/components/sections/contact/ContactCall";
import ContactForm from "@/components/sections/contact/ContactForm";
import { contactPaths } from "@/data/contactBrief";
import { gsap, useGSAP } from "@/lib/gsap";
import { prefersReducedMotion } from "@/utils/motion";
import ScrambleReveal from "@/components/ui/ScrambleReveal";

const FORMS = { project: ContactForm, call: ContactCall };
const QUESTION = "How can we help?";

/** A path into the address (?type=project | ?type=call), or none for the question: links can open either */
function choose(key) {
  const url = new URL(window.location.href);
  if (key) url.searchParams.set("type", key);
  else url.searchParams.delete("type");
  window.history.pushState(null, "", url);
}

function Paths({ path }) {
  const panelRef = useRef(null);
  const backRef = useRef(null);
  const last = useRef(path);
  const chosen = useRef(false);
  const leaving = useRef(false);
  const Form = FORMS[path];

  // Each new panel rises in — picked here, Back, or a link — but not the first, which the page's reveal brings in
  useGSAP(
    () => {
      if (last.current === path) return;
      last.current = path;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          panelRef.current,
          { opacity: 0, y: 16 },
          { opacity: 1, y: 0, duration: 0.6, ease: "power3.out", clearProps: "opacity,transform" },
        );
      });
    },
    { scope: panelRef, dependencies: [path] },
  );

  // Leaving the page mid-fade: no path chosen after all
  useEffect(() => {
    const panel = panelRef.current;
    return () => gsap.killTweensOf(panel);
  }, []);

  // Picked here (not opened from a link): the focus goes to Back, just above the form — or, back
  // at the question, to the card that was open
  useEffect(() => {
    if (!chosen.current) return;
    const target = Form ? backRef.current : panelRef.current?.querySelector(`[data-path="${chosen.current}"]`);
    chosen.current = false;
    target?.focus({ preventScroll: true });
  }, [path, Form]);

  // The panel shown fades away first, then the next one takes its place
  function pick(key) {
    if (key === path || leaving.current) return;
    chosen.current = key || path;
    if (prefersReducedMotion()) return choose(key);
    leaving.current = true;
    gsap.to(panelRef.current, {
      opacity: 0,
      y: -12,
      duration: 0.25,
      ease: "power2.in",
      onComplete: () => {
        leaving.current = false;
        choose(key);
      },
    });
  }

  return (
    <div ref={panelRef} className="flex grow flex-col">
      {Form ? (
        <Form
          lead={
            // The way back to the two cards
            <button
              ref={backRef}
              type="button"
              onClick={() => pick(null)}
              className="group flex items-center gap-2 text-label text-paper/70 transition-colors duration-300 hover:text-paper"
            >
              <RiArrowLeftLine
                aria-hidden="true"
                className="size-4 transition-transform duration-300 group-hover:-translate-x-1"
              />
              Back<span className="sr-only"> to {QUESTION}</span>
            </button>
          }
        />
      ) : (
        // The question: two cards, in the middle of the screen
        <>
          <h2 className="text-title text-center">
            <ScrambleReveal lines={[QUESTION]} />
          </h2>
          <ul className="mt-8 grid gap-3">
            {contactPaths.map((item) => (
              <li key={item.key}>
                <button
                  type="button"
                  data-path={item.key}
                  onClick={() => pick(item.key)}
                  className="group flex w-full items-center gap-5 rounded-xl border border-paper/15 p-5 text-left transition-colors duration-300 hover:border-paper/50 hover:bg-paper/5 md:p-6"
                >
                  <span className="grow">
                    <span className="block text-subtitle">{item.label}</span>
                    <span className="mt-2 block text-body text-mist">{item.description}</span>
                  </span>
                  <RiArrowRightLine
                    aria-hidden="true"
                    className="size-5 shrink-0 transition-transform duration-300 group-hover:translate-x-1"
                  />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function PathFromAddress() {
  return <Paths path={useSearchParams().get("type")} />;
}

/**
 * The contact page's middle: first the question — start a project, or schedule a call — then the
 * one picked: the brief (ContactForm) or the booking (ContactCall), with Back to the question at
 * the start of their step row. Each panel fades out and the next rises in. The choice is the
 * address's ?type=, so the header's "Schedule a call" opens the booking straight away. The page is
 * built ahead of time, so before the address is read it shows the question.
 */
export default function ContactPaths() {
  return (
    <Suspense fallback={<Paths />}>
      <PathFromAddress />
    </Suspense>
  );
}
