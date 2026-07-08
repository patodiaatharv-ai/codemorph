"use client";

import { useEffect, useRef } from "react";

const SWIPE_THRESHOLD = 60;
const COOLDOWN_MS = 500;

// Two-finger trackpad swipes surface as `wheel` events with a horizontal deltaX component;
// touchscreens get real touch events. Both switch tabs; normal vertical scrolling inside the
// editor/output panels is left alone since it isn't horizontally dominant.
export function useSwipeTabs<T extends string>(
  tabs: readonly T[],
  activeTab: T,
  onChange: (tab: T) => void
) {
  const containerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let wheelAccum = 0;
    let lastSwitch = 0;
    let touchStartX: number | null = null;
    let touchStartY: number | null = null;

    const goToOffset = (offset: number) => {
      const now = Date.now();
      if (now - lastSwitch < COOLDOWN_MS) return;
      const currentIndex = tabs.indexOf(activeTab);
      const nextIndex = currentIndex + offset;
      if (nextIndex < 0 || nextIndex >= tabs.length) return;
      lastSwitch = now;
      onChange(tabs[nextIndex]);
    };

    const handleWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      wheelAccum += e.deltaX;
      if (Math.abs(wheelAccum) > SWIPE_THRESHOLD) {
        goToOffset(wheelAccum > 0 ? 1 : -1);
        wheelAccum = 0;
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      touchStartX = e.touches[0]?.clientX ?? null;
      touchStartY = e.touches[0]?.clientY ?? null;
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (touchStartX === null || touchStartY === null) return;
      const endX = e.changedTouches[0]?.clientX ?? touchStartX;
      const endY = e.changedTouches[0]?.clientY ?? touchStartY;
      const dx = endX - touchStartX;
      const dy = endY - touchStartY;
      touchStartX = null;
      touchStartY = null;
      if (Math.abs(dx) <= Math.abs(dy) || Math.abs(dx) < SWIPE_THRESHOLD) return;
      goToOffset(dx < 0 ? 1 : -1);
    };

    el.addEventListener("wheel", handleWheel, { passive: true });
    el.addEventListener("touchstart", handleTouchStart, { passive: true });
    el.addEventListener("touchend", handleTouchEnd, { passive: true });

    return () => {
      el.removeEventListener("wheel", handleWheel);
      el.removeEventListener("touchstart", handleTouchStart);
      el.removeEventListener("touchend", handleTouchEnd);
    };
  }, [activeTab, tabs, onChange]);

  return containerRef;
}
