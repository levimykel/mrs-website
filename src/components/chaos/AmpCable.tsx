"use client";

import { useEffect, useRef, useState } from "react";
import { findEgg, sayEgg } from "./eggs";
import { playFeedbackScreech, playPowerChord } from "./sounds";

const MAX_VOLUME = 11;
const LOUD_MS = 8000;
const YANK_DISTANCE = 800;
const YANK_WINDOW_MS = 200;

type Point = { x: number; y: number };

export function AmpCable() {
  const [volume, setVolume] = useState(1);
  const [unplugged, setUnplugged] = useState(false);
  const jackRef = useRef<HTMLSpanElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const plugRef = useRef<SVGCircleElement>(null);
  const unpluggedRef = useRef(false);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const pointer: Point = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const end: Point = { ...pointer };
    let fallSpeed = 0;
    let strokes: { t: number; length: number }[] = [];
    let frame = 0;

    const yank = () => {
      unpluggedRef.current = true;
      setUnplugged(true);
      fallSpeed = 0;
      strokes = [];
      playFeedbackScreech(0.8);
      findEgg("unplug");
      sayEgg("unplug");
    };

    const onMove = (event: PointerEvent) => {
      const now = performance.now();
      const length = Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y);
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      strokes = [...strokes, { t: now, length }].filter((stroke) => now - stroke.t < YANK_WINDOW_MS);
      const travelled = strokes.reduce((sum, stroke) => sum + stroke.length, 0);
      if (travelled > YANK_DISTANCE && !unpluggedRef.current) yank();
    };

    const loop = () => {
      if (unpluggedRef.current) {
        fallSpeed += 0.6;
        end.y = Math.min(window.innerHeight - 4, end.y + fallSpeed);
      } else {
        end.x += (pointer.x - end.x) * 0.35;
        end.y += (pointer.y - end.y) * 0.35;
      }

      const jack = jackRef.current?.getBoundingClientRect();
      if (jack && pathRef.current && plugRef.current) {
        const start: Point = { x: jack.left + jack.width / 2, y: jack.top + jack.height / 2 };
        const sag = 60 + Math.hypot(end.x - start.x, end.y - start.y) * 0.35;
        pathRef.current.setAttribute(
          "d",
          `M ${start.x} ${start.y} C ${start.x - 80} ${start.y + sag}, ${end.x} ${end.y + sag}, ${end.x} ${end.y}`,
        );
        plugRef.current.setAttribute("cx", String(end.x));
        plugRef.current.setAttribute("cy", String(end.y));
      }
      frame = requestAnimationFrame(loop);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  useEffect(() => {
    if (volume !== MAX_VOLUME) return;
    const root = document.documentElement;
    root.classList.add("eleven");
    const timer = window.setTimeout(() => root.classList.remove("eleven"), LOUD_MS);
    return () => {
      window.clearTimeout(timer);
      root.classList.remove("eleven");
    };
  }, [volume]);

  const turnUp = () => {
    const next = volume >= MAX_VOLUME ? 1 : volume + 1;
    setVolume(next);
    if (next === MAX_VOLUME) {
      playPowerChord(2.4);
      findEgg("eleven");
      sayEgg("eleven");
    }
  };

  const plugIn = () => {
    if (!unpluggedRef.current) {
      playPowerChord(0.6);
      return;
    }
    unpluggedRef.current = false;
    setUnplugged(false);
    playPowerChord(0.6);
    sayEgg("unplug", 1);
  };

  return (
    <>
      <svg className="amp-cable" aria-hidden="true">
        <path ref={pathRef} />
        <circle ref={plugRef} r="5" />
      </svg>
      <div className={`amp${unplugged ? " amp-unplugged" : ""}`}>
        <button type="button" className="amp-knob" aria-label={`Volume ${volume}`} onClick={turnUp}>
          <span style={{ rotate: `${(volume - 1) * 27 - 135}deg` }} />
        </button>
        <span className="amp-volume" aria-hidden="true">
          {volume}
        </span>
        <button type="button" className="amp-body" aria-label="Amp" onClick={plugIn}>
          MRS
        </button>
        <span ref={jackRef} className="amp-jack" aria-hidden="true" />
      </div>
    </>
  );
}
