"use client";

import { useState } from "react";
import DecodeSwap from "@/components/ui/DecodeSwap";
import { cn } from "@/utils/cn";
import RunWindow from "./run-windows/RunWindow";

/**
 * A step in How it usually runs' planner: its cell, its words across the whole cell and — when it
 * opens as a window — a click anywhere on it opens it, its plus in the room kept at the foot (bottom
 * right). Hovered or focused, the words decode in again, silently (no sound cue here, unlike Other
 * services' and More work's cards — the user's call, 2026-12-18), and the cell's edge turns the brand blue.
 */
export default function RunEvent({ event, as: Tag = "td", className }) {
  const [replay, setReplay] = useState(0);
  const decode = () => setReplay((count) => count + 1);

  return (
    <Tag
      onMouseEnter={decode}
      onFocus={decode}
      className={cn(
        "relative rounded-sm border border-paper/15 bg-paper/5 p-3 align-top transition-colors duration-300 focus-within:border-brand hover:border-brand",
        Tag === "td" ? "h-24" : "min-h-12",
        event.window && (Tag === "td" ? "pb-10 md:pb-11" : "pr-12"),
        className,
      )}
    >
      <DecodeSwap text={event.text} replay={replay} speed={30} className="text-caption leading-snug" />
      {event.window && <RunWindow app={event.window} label={event.text} />}
    </Tag>
  );
}
