"use client";

import { useState } from "react";
import NavLink from "@/components/ui/NavLink";
import PixelGrid from "@/components/ui/PixelGrid";
import { cn } from "@/utils/cn";
import { isExternal, isFile } from "@/utils/url";

/**
 * A button whose fill flickers on, pixel by pixel. "solid" is filled and clears on hover or
 * focus; "outline" fills then. Like Button it renders a page link (NavLink — pass `delay` to it),
 * a file or external link (new tab) or, without href, a <button>.
 */
export default function PixelButton({ href, variant = "solid", delay, className, children, ...props }) {
  const [hovered, setHovered] = useState(false);
  const filled = variant === "solid" ? !hovered : hovered;

  const shared = {
    className: cn(
      "relative isolate flex items-center justify-center overflow-hidden rounded-sm border border-paper/30 px-4 py-4 text-cta transition-colors duration-300 disabled:pointer-events-none disabled:opacity-50",
      filled ? "text-ink" : "text-paper",
      className,
    ),
    onMouseEnter: () => setHovered(true),
    onMouseLeave: () => setHovered(false),
    onFocus: () => setHovered(true),
    onBlur: () => setHovered(false),
  };

  const content = (
    <>
      <PixelGrid active={filled} className="absolute inset-0 -z-10 size-full text-paper" />
      {children}
    </>
  );

  if (!href) {
    return (
      <button type="button" {...shared} {...props}>
        {content}
      </button>
    );
  }

  if (isExternal(href) || isFile(href)) {
    const newTab = href.startsWith("http") || isFile(href);
    return (
      <a href={href} {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})} {...shared} {...props}>
        {content}
      </a>
    );
  }

  return (
    <NavLink href={href} delay={delay} {...shared} {...props}>
      {content}
    </NavLink>
  );
}
