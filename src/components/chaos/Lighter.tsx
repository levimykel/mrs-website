"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { eggMessages, findEgg, playEggSound, toast } from "./eggs";
import type { ClipSound } from "./sounds";

const HOLD_MS = 1500;
const STEADY_PX = 12;
const BUILD_MS = 1500;
const MAX_STAGE = 12;
const MESSAGE_STAGES = [4, 8, 12];
const CROWD_START_VOLUME = 0.25;
const CROWD_FADE_SECONDS = 0.8;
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
  const [order, setOrder] = useState<number[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    let start: Point | null = null;
    let holdTimer = 0;
    let buildTimer = 0;
    let lit = false;
    let crowdNoise: ClipSound | null = null;

    const putOut = () => {
      window.clearTimeout(holdTimer);
      window.clearInterval(buildTimer);
      crowdNoise?.stop(CROWD_FADE_SECONDS);
      crowdNoise = null;
      start = null;
      lit = false;
      root.classList.remove("lit", "holding", "touch");
      setFlame(null);
      setStage(0);
    };

    const light = (at: Point) => {
      lit = true;
      root.classList.add("lit");
      setOrder(shuffled(CROWD.length));
      window.getSelection()?.removeAllRanges();
      setFlame(at);
      crowdNoise = playEggSound("lighter", { loop: true, volume: CROWD_START_VOLUME });
      findEgg("lighter");
      const lines = eggMessages("lighter");
      if (lines[0]) toast(lines[0]);
      let current = 0;
      buildTimer = window.setInterval(() => {
        current = Math.min(MAX_STAGE, current + 1);
        setStage(current);
        crowdNoise?.setVolume(CROWD_START_VOLUME + ((1 - CROWD_START_VOLUME) * current) / MAX_STAGE, BUILD_MS / 1000);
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
      root.classList.add("holding");
      root.classList.toggle("touch", event.pointerType !== "mouse");
      holdTimer = window.setTimeout(() => light(at), HOLD_MS);
    };

    const onMove = (event: PointerEvent) => {
      if (!start) return;
      const at = { x: event.clientX, y: event.clientY };
      if (lit) setFlame(at);
      else if (Math.hypot(at.x - start.x, at.y - start.y) > STEADY_PX) putOut();
    };

    const blockWhileHolding = (event: Event) => {
      if (start) event.preventDefault();
    };

    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", putOut);
    window.addEventListener("pointercancel", putOut);
    window.addEventListener("blur", putOut);
    window.addEventListener("contextmenu", blockWhileHolding);
    window.addEventListener("dragstart", blockWhileHolding);
    return () => {
      putOut();
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", putOut);
      window.removeEventListener("pointercancel", putOut);
      window.removeEventListener("blur", putOut);
      window.removeEventListener("contextmenu", blockWhileHolding);
      window.removeEventListener("dragstart", blockWhileHolding);
    };
  }, []);

  if (!flame) return null;

  const crowd = order.slice(0, 5 + stage).flatMap((i) => CROWD[i] ?? []);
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
          <Hand crowd />
        </span>
      ))}
      <span className="lighter-hand lighter-you" style={{ left: flame.x, top: flame.y }}>
        <span className="lighter-flame" />
        <Hand />
      </span>
    </div>
  );
}

function Hand({ crowd = false }: { crowd?: boolean }) {
  return (
    <>
      <span className="hand-lighter" />
      {crowd ? <span className="hand-arm" /> : null}
      <span className="hand-fist">✊</span>
    </>
  );
}

function shuffled(length: number) {
  const order = Array.from({ length }, (_, i) => i);
  for (let i = length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
