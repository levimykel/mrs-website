import { useEffect } from "react";

const LINGER_MS = 450;

function drawHorns() {
  const canvas = document.createElement("canvas");
  canvas.width = 40;
  canvas.height = 40;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.font = "32px 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif";
  context.textBaseline = "top";
  context.fillText("🤘", 2, 4);
  return canvas.toDataURL();
}

export function useHornsCursor() {
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const root = document.documentElement;
    const horns = drawHorns();
    if (!horns) return;
    root.style.setProperty("--horns", `url("${horns}") 10 6, pointer`);

    let timer = 0;
    const down = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      window.clearTimeout(timer);
      root.classList.add("horns");
    };
    const up = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => root.classList.remove("horns"), LINGER_MS);
    };

    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      root.classList.remove("horns");
      root.style.removeProperty("--horns");
    };
  }, []);
}
