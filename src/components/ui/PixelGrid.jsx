"use client";

import { useEffect, useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { cn } from "@/utils/cn";
import { prefersReducedMotion } from "@/utils/motion";

/** Draws the squares whose moment has come at the grid's current progress */
function paint(canvas, grid, cell) {
  const context = canvas?.getContext("2d");
  if (!context) return;

  context.setTransform(grid.pixelRatio, 0, 0, grid.pixelRatio, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = grid.color;
  for (const square of grid.squares) {
    if (grid.progress > square.threshold) context.fillRect(square.x, square.y, cell + 0.5, cell + 0.5);
  }
}

/**
 * Squares that switch on (`active`) or off one by one, in a random order — the fill behind
 * PixelButton. Drawn in its text colour: give it a text-* class, and position it.
 */
export default function PixelGrid({ active = false, cell = 12, duration = 0.6, className }) {
  const canvasRef = useRef(null);
  const grid = useRef({ progress: active ? 1 : 0, squares: [], color: "", pixelRatio: 1 });

  // A fresh grid for every size, each square with its own moment to switch
  useEffect(() => {
    const canvas = canvasRef.current;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const pixelRatio = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);

      const squares = [];
      for (let y = 0; y < height; y += cell) {
        for (let x = 0; x < width; x += cell) squares.push({ x, y, threshold: Math.random() * 0.75 });
      }
      Object.assign(grid.current, { squares, pixelRatio, color: getComputedStyle(canvas).color });
      paint(canvas, grid.current, cell);
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [cell]);

  useGSAP(
    () => {
      gsap.to(grid.current, {
        progress: active ? 1 : 0,
        duration: prefersReducedMotion() ? 0 : duration,
        ease: "power2.out",
        overwrite: true,
        onUpdate: () => paint(canvasRef.current, grid.current, cell),
      });
    },
    { scope: canvasRef, dependencies: [active, duration, cell] },
  );

  return <canvas ref={canvasRef} aria-hidden="true" className={cn("pointer-events-none", className)} />;
}
