"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { eggMessages, findEgg, toast } from "./eggs";

const HOLD_MS = 1500;
const STEADY_PX = 12;
const BUILD_MS = 1500;
const MAX_STAGE = 12;
const MESSAGE_STAGES = [4, 8, 12];
const CROWD = [
  { left: 4, rise: 30 },
  { left: 12, rise: 70 },
  { left: 21, rise: 20 },
  { left: 29, rise: 85 },
  { left: 38, rise: 45 },
  { left: 47, rise: 10 },
  { left: 55, rise: 60 },
  { left: 63, rise: 25 },
  { left: 71, rise: 90 },
  { left: 79, rise: 35 },
  { left: 87, rise: 65 },
  { left: 95, rise: 15 },
  { left: 8, rise: 110 },
  { left: 33, rise: 120 },
  { left: 59, rise: 105 },
  { left: 83, rise: 125 },
];

type Point = { x: number; y: number };

export function Lighter() {
  const [flame, setFlame] = useState<Point | null>(null);
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const root = document.documentElement;
    let start: Point | null = null;
    let holdTimer = 0;
    let buildTimer = 0;
    let lit = false;

    const putOut = () => {
      window.clearTimeout(holdTimer);
      window.clearInterval(buildTimer);
      start = null;
      lit = false;
      root.classList.remove("lit");
      setFlame(null);
      setStage(0);
    };

    const light = (at: Point) => {
      lit = true;
      root.classList.add("lit");
      setFlame(at);
      findEgg("lighter");
      const lines = eggMessages("lighter");
      if (lines[0]) toast(lines[0]);
      let current = 0;
      buildTimer = window.setInterval(() => {
        current = Math.min(MAX_STAGE, current + 1);
        setStage(current);
        const line = lines[MESSAGE_STAGES.indexOf(current) + 1];
        if (MESSAGE_STAGES.includes(current) && line) toast(line);
        if (current === MAX_STAGE) window.clearInterval(buildTimer);
      }, BUILD_MS);
    };

    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const target = event.target;
      if (target instanceof Element && target.closest("a, button, input, textarea, select, label, [contenteditable]"))
        return;
      const at = { x: event.clientX, y: event.clientY };
      start = at;
      holdTimer = window.setTimeout(() => light(at), HOLD_MS);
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
      putOut();
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", putOut);
      window.removeEventListener("pointercancel", putOut);
      window.removeEventListener("blur", putOut);
      window.removeEventListener("contextmenu", onContextMenu);
    };
  }, []);

  if (!flame) return null;

  const crowd = CROWD.slice(0, Math.min(CROWD.length, 5 + stage));
  const style: CSSProperties = { "--glow": stage / MAX_STAGE, "--flame": 1 + stage * 0.06 };

  return (
    <div className="lighters" style={style} aria-hidden="true">
      {crowd.map(({ left, rise }, i) => (
        <span
          key={left}
          className="lighter-hand lighter-crowd"
          style={{ left: `${left}%`, "--rise": `${rise}px`, animationDelay: `0s, ${i * -0.41}s` }}
        >
          <span className="lighter-flame" />
          <Hand />
        </span>
      ))}
      <span className="lighter-hand lighter-you" style={{ left: flame.x, top: flame.y }}>
        <span className="lighter-flame" />
        <Hand />
      </span>
    </div>
  );
}

function Hand() {
  return (
    <svg viewBox="0 0 100 190" className="hand-svg">
      <path className="hand-arm" d="M30 118 C30 150 26 172 24 190 L78 190 C76 172 72 150 72 118 Z" />
      <rect className="hand-band" x="27" y="128" width="48" height="16" rx="3" />
      <circle className="hand-stud" cx="37" cy="136" r="2.6" />
      <circle className="hand-stud" cx="51" cy="136" r="2.6" />
      <circle className="hand-stud" cx="65" cy="136" r="2.6" />
      <rect className="hand-lighter" x="38" y="4" width="24" height="70" rx="4" />
      <rect className="hand-hood" x="38" y="4" width="24" height="14" rx="2" />
      <path
        className="hand-fist"
        d="M24 58 C22 46 32 42 40 46 L74 46 C82 46 84 54 82 62 L82 106 C82 120 70 126 52 126 C34 126 22 118 22 104 Z"
      />
      <path className="hand-finger" d="M74 52 C84 52 84 64 74 64 L44 64" />
      <path className="hand-finger" d="M76 66 C86 66 86 79 76 79 L44 79" />
      <path className="hand-finger" d="M76 81 C86 81 86 94 76 94 L44 94" />
      <path className="hand-finger" d="M74 96 C83 96 83 108 74 108 L46 108" />
      <path className="hand-thumb" d="M28 70 C22 52 30 30 40 20 C46 16 50 22 46 28 C40 38 38 52 40 66 Z" />
    </svg>
  );
}
