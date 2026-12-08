"use client";

import { useEffect } from "react";

const SHRINK_AT = 160;
const GROW_AT = 60;
// Shrinking shortens the page, so on short pages it could pull the scroll position back under GROW_AT and flicker.
const MIN_SCROLL_RANGE = 400;

export function HeaderShrink() {
  useEffect(() => {
    const root = document.documentElement;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const compact = root.classList.contains("header-compact");
      const canScrollFar = root.scrollHeight - window.innerHeight > MIN_SCROLL_RANGE;
      if (!compact && y > SHRINK_AT && canScrollFar) root.classList.add("header-compact");
      if (compact && y < GROW_AT) root.classList.remove("header-compact");
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      root.classList.remove("header-compact");
    };
  }, []);

  return null;
}
