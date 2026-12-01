"use client";

import { Link, useTransitionRouter } from "next-view-transitions";
import { usePathname } from "next/navigation";

/** Clicks the browser should handle itself: new tab, new window, download */
const isModifiedClick = (event) =>
  event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;

/**
 * Menu link. Other pages open with a page transition; "#section" or "/#section" links to the
 * current page glide there with Lenis instead of jumping — so a one-page site only needs
 * anchors in navigation.main and matching ids on its sections. `delay` (ms) holds the page
 * change back, e.g. while the header menu folds away.
 */
export default function NavLink({ href, onClick, delay = 0, ...props }) {
  const pathname = usePathname();
  const router = useTransitionRouter();
  const [path, hash] = href.split("#");
  const samePage = hash !== undefined && (path === "" || path === pathname);

  if (!samePage) {
    if (!delay) return <Link href={href} onClick={onClick} {...props} />;

    const handleDelayedClick = (event) => {
      onClick?.(event);
      if (event.defaultPrevented || isModifiedClick(event)) return;
      event.preventDefault();
      window.setTimeout(() => router.push(href), delay);
    };
    return <Link href={href} onClick={handleDelayedClick} {...props} />;
  }

  const handleClick = (event) => {
    onClick?.(event);
    const target = document.getElementById(hash);
    if (!target) return;

    event.preventDefault();
    // force: also runs while the menu has Lenis stopped
    if (window.lenis) window.lenis.scrollTo(target, { force: true });
    else target.scrollIntoView({ behavior: "smooth" });
    window.history.replaceState(null, "", `#${hash}`);
  };

  return <a href={href} onClick={handleClick} {...props} />;
}
