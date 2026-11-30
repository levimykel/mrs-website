"use client";

import { useEffect, useState } from "react";
import { findEgg, sayEgg } from "./eggs";
import { playPowerChord } from "./sounds";

const MAX_VOLUME = 11;
const LOUD_MS = 8000;

export function Amp() {
  const [volume, setVolume] = useState(1);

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

  return (
    <div className="amp">
      <button type="button" className="amp-knob" aria-label={`Volume ${volume}`} onClick={turnUp}>
        <span style={{ rotate: `${(volume - 1) * 27 - 135}deg` }} />
      </button>
      <span className="amp-volume" aria-hidden="true">
        {volume}
      </span>
      <button type="button" className="amp-body" aria-label="Amp" onClick={() => playPowerChord(0.6)}>
        MRS
      </button>
    </div>
  );
}
