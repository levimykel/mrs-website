"use client";

import { useSyncExternalStore } from "react";
import { isMuted, playYeaaap, setMuted, subscribeMuted } from "./sounds";

export function SoundToggle({ onLabel, offLabel }: { onLabel: string; offLabel: string }) {
  const muted = useSyncExternalStore(subscribeMuted, isMuted, () => false);

  function toggle() {
    setMuted(!muted);
    if (muted) playYeaaap();
  }

  return (
    <button type="button" className="sound-toggle" aria-pressed={!muted} onClick={toggle}>
      {muted ? offLabel || "🔇 Sound effects: off" : onLabel || "🔊 Sound effects: on"}
    </button>
  );
}
