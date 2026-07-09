"use client";

import { useEffect, useRef } from "react";

// A soft glow that follows the cursor across the whole app, like a flashlight in the dark.
// Purely a DOM style mutation on mousemove (no React state) to stay cheap at 60fps.
export default function CursorGlow() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const handleMove = (e: MouseEvent) => {
      el.style.setProperty("--cursor-x", `${e.clientX}px`);
      el.style.setProperty("--cursor-y", `${e.clientY}px`);
    };
    window.addEventListener("mousemove", handleMove);
    return () => window.removeEventListener("mousemove", handleMove);
  }, []);

  return <div ref={ref} className="cursor-glow" aria-hidden="true" />;
}
