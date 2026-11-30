"use client";

import { useEffect, useState } from "react";
import { eggMessages, findEgg, toast } from "./eggs";

const HOLD_MS = 1500;
const STEADY_PX = 12;
const CROWD = [6, 14, 23, 31, 42, 55, 63, 71, 80, 88, 95];

type Point = { x: number; y: number };

export function Lighter() {
  const [flame, setFlame] = useState<Point | null>(null);

  useEffect(() => {
    let start: Point | null = null;
    let timer = 0;
    let lit = false;
    let lightings = 0;

    const putOut = () => {
      window.clearTimeout(timer);
      start = null;
      lit = false;
      setFlame(null);
    };

    const light = (at: Point) => {
      lit = true;
      setFlame(at);
      findEgg("lighter");
      const lines = eggMessages("lighter");
      const line = lightings === 0 ? lines[0] : lines[1 + (lightings % Math.max(1, lines.length - 1))];
      if (line) toast(line);
      lightings += 1;
    };

    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const target = event.target;
      if (target instanceof Element && target.closest("a, button, input, textarea, select, label, [contenteditable]"))
        return;
      const at = { x: event.clientX, y: event.clientY };
      start = at;
      timer = window.setTimeout(() => light(at), HOLD_MS);
    };

    const onMove = (event: PointerEvent) => {
      if (!start) return;
      const at = { x: event.clientX, y: event.clientY };
      if (lit) setFlame(at);
      else if (Math.hypot(at.x - start.x, at.y - start.y) > STEADY_PX) putOut();
    };

    const onContextMenu = (event: Event) => {
      if (start) event.preventDefault();
    };

    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", putOut);
    window.addEventListener("pointercancel", putOut);
    window.addEventListener("blur", putOut);
    window.addEventListener("contextmenu", onContextMenu);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", putOut);
      window.removeEventListener("pointercancel", putOut);
      window.removeEventListener("blur", putOut);
      window.removeEventListener("contextmenu", onContextMenu);
    };
  }, []);

  if (!flame) return null;

  return (
    <div className="lighters" aria-hidden="true">
      {CROWD.map((left, i) => (
        <span
          key={left}
          className="lighter lighter-crowd"
          style={{ left: `${left}%`, animationDelay: `${i * -0.37}s` }}
        >
          <span className="lighter-flame" />
        </span>
      ))}
      <span className="lighter" style={{ left: flame.x, top: flame.y }}>
        <span className="lighter-flame" />
      </span>
    </div>
  );
}
