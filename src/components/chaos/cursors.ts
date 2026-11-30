import { useEffect } from "react";

const LINGER_MS = 450;
const SIZE = 40;

function emojiCursor(emoji: string) {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  context.font = "30px 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(emoji, SIZE / 2, SIZE / 2 + 2);

  const pixels = context.getImageData(0, 0, SIZE, SIZE).data;
  const top = pixels.findIndex((value, i) => i % 4 === 3 && value > 128);
  if (top < 0) return null;
  const x = Math.floor(top / 4) % SIZE;
  const y = Math.floor(top / 4 / SIZE);
  return `url("${canvas.toDataURL()}") ${x} ${y}, pointer`;
}

export function useEmojiCursors() {
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const root = document.documentElement;
    const point = emojiCursor("👆");
    const horns = emojiCursor("🤘");
    if (!point || !horns) return;
    root.style.setProperty("--point", point);
    root.style.setProperty("--horns", horns);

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
      root.style.removeProperty("--point");
      root.style.removeProperty("--horns");
    };
  }, []);
}
