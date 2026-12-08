"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import ProjectForm from "@/components/layout/ProjectForm";
import { useMenu } from "@/components/providers/MenuProvider";
import NavLink from "@/components/ui/NavLink";
import Button from "@/components/ui/Button";
import PixelIcon from "@/components/ui/PixelIcon";
import { navigation, siteConfig } from "@/config/site";
import { loadCal, openCal as openCalPopup } from "@/lib/cal";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { chromeHeld, onChromeIn } from "@/utils/chrome";
import { cn } from "@/utils/cn";
import { prefersReducedMotion } from "@/utils/motion";
import { isActivePath } from "@/utils/url";

/** Menu links wait this long (ms) for the menu to fold away before the page changes */
const CLOSE_DELAY = 500;

/**
 * The bar dropping in: from `from` above the screen, `delay` s after the page opens — or, where a
 * page's intro holds the chrome back (waiting meanwhile at `held` opacity: unseen, but drawn),
 * `afterSound` s after it lets it in, as the sound toggle shows (SoundToggle) — over `duration` s
 */
const DROP = { from: "-6rem", delay: 1, held: 0.01, afterSound: 0.4, duration: 0.5, ease: "power2.inOut" };

/** The pixel icon that slides in beside a link on hover, and stays beside the current page's */
const LINK_ICON =
  "w-0 opacity-0 transition-all duration-300 group-hover:mr-2 group-hover:w-2.5 group-hover:opacity-100 group-aria-[current=page]:mr-2 group-aria-[current=page]:w-2.5 group-aria-[current=page]:opacity-100";

/** A label inside its mask, so it can rise into view as the menu opens */
function MenuLabel({ children }) {
  return (
    <span className="block overflow-hidden">
      <span data-menu-label className="block">
        {children}
      </span>
    </span>
  );
}

/** Five pixels: a plus that folds into a minus while its group is open */
function PlusMinus({ open }) {
  return (
    <span aria-hidden="true" className="flex items-center gap-0.75">
      <span className="size-0.75 bg-paper" />
      <span className="flex flex-col gap-0.75">
        <span className={cn("size-0.75 bg-paper transition-transform duration-300", open && "translate-y-1.5")} />
        <span className="size-0.75 bg-paper" />
        <span className={cn("size-0.75 bg-paper transition-transform duration-300", open && "-translate-y-1.5")} />
      </span>
      <span className="size-0.75 bg-paper" />
    </span>
  );
}

/** A nav group ("What we do"): a row that folds its pages open underneath */
function MenuGroup({ id, item, open, onToggle, pathname, onNavigate }) {
  return (
    <>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={id}
        className="group flex h-14 w-full items-center justify-between px-6 transition-colors hover:bg-paper/10"
      >
        <span className="flex items-center">
          <PixelIcon
            className={cn(
              LINK_ICON,
              "group-aria-expanded:mr-2 group-aria-expanded:w-2.5 group-aria-expanded:opacity-100",
            )}
          />
          <MenuLabel>{item.label}</MenuLabel>
        </span>
        <MenuLabel>
          <PlusMinus open={open} />
        </MenuLabel>
      </button>

      {/* Folds open on its grid row, to the height of whatever is inside */}
      <div
        id={id}
        inert={!open}
        className={cn(
          "grid transition-[grid-template-rows] duration-500 ease-in-out",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <ul className="overflow-hidden">
          {item.children.map((link) => (
            <li key={link.href}>
              <NavLink
                href={link.href}
                delay={CLOSE_DELAY}
                onClick={onNavigate}
                aria-current={isActivePath(pathname, link.href) ? "page" : undefined}
                className="group flex items-center gap-1 py-3 pl-6 transition-colors hover:bg-paper/10"
              >
                <span className="relative flex size-4 items-center">
                  <span className="size-1 bg-paper transition-opacity duration-300 group-hover:opacity-0 group-aria-[current=page]:opacity-0" />
                  <PixelIcon className="absolute opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-aria-[current=page]:opacity-100" />
                </span>
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

/**
 * A frosted bar floating at the top of every page: the logo, "Menu" and a two-line burger. Any
 * click on it unfolds the menu under it — the links (navigation.main, groups fold open), then
 * Pitch deck, Schedule a call and Start a project (siteConfig.menuActions), which swaps the links
 * for the project form. The page behind dims and holds still while it's open.
 */
export default function Header() {
  const pathname = usePathname();
  const { open, panel, openMenu, closeMenu, showPanel } = useMenu();
  const [openGroup, setOpenGroup] = useState(null);
  const headerRef = useRef(null);
  const barRef = useRef(null);
  const toggleRef = useRef(null);
  const dropRef = useRef(null);
  const calRef = useRef(null);
  const started = useRef(false);
  const switching = useRef(false);
  const lastPath = useRef(pathname);
  const { pitchDeck, calLink } = siteConfig.menuActions;

  // The bar drops in a moment after the page opens — or, on a page with an intro of its own (the
  // Home hero), once that lets the site's chrome in, just after the sound toggle shows
  // (src/utils/chrome.js). globals.css keeps it out of sight till its script takes over; with
  // reduced motion it simply appears
  useGSAP(
    (context, contextSafe) => {
      const bar = barRef.current;
      const calm = prefersReducedMotion();
      const held = chromeHeld();
      // Held for the page's intro: in its place but unseen and out of reach — yet still drawn, so its
      // frosted glass is made now, under the hero's black, rather than as it drops in over the moving
      // 3D (making it costs whole frames)
      if (held) {
        gsap.set(bar, { opacity: DROP.held, pointerEvents: "none" });
        bar.inert = true;
      } else if (!calm) {
        gsap.set(bar, { y: DROP.from });
      }
      bar.setAttribute("data-animated", "");
      return onChromeIn(
        contextSafe(() => {
          bar.inert = false;
          if (held && calm) gsap.set(bar, { opacity: 1, pointerEvents: "" });
          else if (held)
            gsap.fromTo(
              bar,
              { y: DROP.from, opacity: 1, pointerEvents: "" },
              { y: 0, delay: DROP.afterSound, duration: DROP.duration, ease: DROP.ease },
            );
          else if (!calm) gsap.to(bar, { y: 0, delay: DROP.delay, duration: DROP.duration, ease: DROP.ease });
        }),
      );
    },
    { scope: headerRef },
  );

  // Open: the menu unfolds and its labels rise out of their masks. Close: the reverse
  useGSAP(
    () => {
      const drop = dropRef.current;
      const instant = !started.current || prefersReducedMotion();
      const time = (seconds) => (instant ? 0 : seconds);
      started.current = true;

      if (open) {
        gsap
          .timeline()
          .to(drop, {
            height: "auto",
            autoAlpha: 1,
            duration: time(0.5),
            ease: "expo.out",
            onComplete: () => gsap.set(drop, { height: "auto" }),
          })
          .to("[data-menu-label]", { yPercent: 0, duration: time(1), ease: "expo.out", stagger: time(0.05) }, "<");
      } else {
        gsap
          .timeline()
          .to("[data-menu-label]", { yPercent: 115, duration: time(0.5), ease: "expo.out" })
          .to(drop, { height: 0, autoAlpha: 0, duration: time(0.5), ease: "expo.out" }, "<");
      }
    },
    { scope: headerRef, dependencies: [open] },
  );

  // Links ↔ project form: hold the menu's height, swap the panel, then ease to the new one's
  function switchPanel(next) {
    const drop = dropRef.current;
    gsap.set(drop, { height: drop.offsetHeight });
    switching.current = true;
    showPanel(next);
  }

  useGSAP(
    () => {
      if (!switching.current) return;
      switching.current = false;
      const drop = dropRef.current;
      gsap.to(drop, {
        height: "auto",
        duration: prefersReducedMotion() ? 0 : 0.5,
        ease: "power2.inOut",
        onComplete: () => gsap.set(drop, { height: "auto" }),
      });
    },
    { scope: headerRef, dependencies: [panel] },
  );

  // Sections marked data-hide-header tuck the header away while they pass under it
  useGSAP(
    () => {
      const header = headerRef.current;
      const move = (y) =>
        gsap.to(header, { y, duration: prefersReducedMotion() ? 0 : 0.4, ease: "power2.inOut", overwrite: true });

      document.querySelectorAll("[data-hide-header]").forEach((section) => {
        ScrollTrigger.create({
          trigger: section,
          start: "top top",
          end: "bottom center",
          onToggle: ({ isActive }) => move(isActive ? "-6rem" : 0),
        });
      });
    },
    { dependencies: [pathname], revertOnUpdate: true },
  );

  // While open: the page holds still, and Escape closes the menu
  useEffect(() => {
    if (!open) return;
    window.lenis?.stop();
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      closeMenu();
      toggleRef.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.lenis?.start();
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, closeMenu]);

  // Once it has folded away, it opens on the links again, groups closed
  useEffect(() => {
    if (open) return;
    const reset = window.setTimeout(() => {
      setOpenGroup(null);
      showPanel("menu");
    }, CLOSE_DELAY);
    return () => window.clearTimeout(reset);
  }, [open, showPanel]);

  // A page change some other way (back / forward) closes it too
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    closeMenu();
  }, [pathname, closeMenu]);

  // "Schedule a call" opens Cal.com's popup (src/lib/cal.js), whose script loads the first time the menu opens
  useEffect(() => {
    if (!open || !calLink || calRef.current) return;
    let cancelled = false;
    loadCal()
      .then((cal) => {
        if (!cancelled) calRef.current = cal;
      })
      // Blocked or offline: the button stays a plain link to the booking page
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open, calLink]);

  const openCal = (event) => {
    if (!calRef.current) return; // not loaded yet: the link opens the booking page in a new tab
    event.preventDefault();
    openCalPopup(calRef.current);
  };

  return (
    <>
      {/* Dims the page while the menu is open, and closes it on a click. A sibling of the header, whose transforms would trap it */}
      <div
        aria-hidden="true"
        onClick={closeMenu}
        className={cn(
          "fixed inset-0 z-40 bg-ink/20 backdrop-blur-xs transition-opacity duration-500",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />

      <header
        ref={headerRef}
        className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-gutter pt-header-gap"
      >
        <div
          ref={barRef}
          data-header-intro
          className={cn(
            "pointer-events-auto w-full rounded-xl text-paper backdrop-blur-sm transition-[background-color,box-shadow] duration-300 md:w-menu",
            open ? "bg-ink/25 shadow-xl shadow-ink/10" : "bg-ink/20 shadow-lg shadow-ink/5",
          )}
        >
          <button
            ref={toggleRef}
            type="button"
            onClick={() => (open ? closeMenu() : openMenu())}
            aria-expanded={open}
            aria-controls="site-menu"
            className="group flex h-header-bar w-full items-center justify-between px-6"
          >
            <span className="flex w-25">
              <Image
                src={siteConfig.logoLight}
                alt=""
                width={215}
                height={44}
                loading="eager"
                unoptimized
                className="h-auto w-20"
              />
            </span>
            <span className="relative h-3.5 flex-1 overflow-hidden text-center">
              <span
                className={cn(
                  "absolute inset-x-0 top-0 text-cta transition-transform duration-300",
                  open && "-translate-y-full",
                )}
              >
                Menu
              </span>
            </span>
            <span
              aria-hidden="true"
              className={cn(
                "flex w-25 flex-col items-end transition-[gap] duration-150",
                open ? "gap-0" : "gap-1.5 group-hover:gap-2",
              )}
            >
              <span className="h-px w-6 bg-paper" />
              <span className="h-px w-6 bg-paper" />
            </span>
          </button>

          <div
            id="site-menu"
            ref={dropRef}
            inert={!open}
            data-lenis-prevent
            className="invisible relative no-scrollbar h-0 max-h-[calc(100svh_-_var(--spacing-header)_-_var(--spacing-header-gap))] overflow-y-auto opacity-0"
          >
            <div
              inert={panel !== "menu"}
              className={cn(
                panel !== "menu" && "pointer-events-none absolute inset-x-0 top-0 h-0 overflow-hidden opacity-0",
              )}
            >
              <nav aria-label="Main">
                <ul>
                  {navigation.main.map((item, index) => (
                    <li key={item.label} className="border-b border-paper/20 first:border-t">
                      {item.children ? (
                        <MenuGroup
                          id={`menu-group-${index}`}
                          item={item}
                          open={openGroup === item.label}
                          onToggle={() => setOpenGroup(openGroup === item.label ? null : item.label)}
                          pathname={pathname}
                          onNavigate={closeMenu}
                        />
                      ) : (
                        <NavLink
                          href={item.href}
                          delay={CLOSE_DELAY}
                          onClick={closeMenu}
                          aria-current={isActivePath(pathname, item.href) ? "page" : undefined}
                          className="group flex h-14 items-center px-6 transition-colors hover:bg-paper/10"
                        >
                          <PixelIcon className={LINK_ICON} />
                          <MenuLabel>{item.label}</MenuLabel>
                        </NavLink>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>

              <div className="flex flex-col gap-2 px-6 pt-2 pb-6">
                {pitchDeck && (
                  <Button href={pitchDeck} delay={CLOSE_DELAY} onClick={closeMenu}>
                    Pitch deck
                  </Button>
                )}
                <div className="flex gap-1 *:flex-1">
                  {calLink && (
                    <Button href={`https://cal.com/${calLink}`} onClick={openCal}>
                      Schedule a call
                    </Button>
                  )}
                  <Button onClick={() => switchPanel("project")}>Start a project</Button>
                </div>
              </div>
            </div>

            {panel === "project" && <ProjectForm onCancel={() => switchPanel("menu")} onDone={closeMenu} />}
          </div>
        </div>
      </header>
    </>
  );
}
