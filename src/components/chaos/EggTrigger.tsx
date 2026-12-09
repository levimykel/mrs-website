"use client";

import type { ReactNode } from "react";
import type { TriggerName } from "./triggers";
import {
  bassDrop,
  desertRockRegion,
  drumFill,
  falling,
  feedback,
  frescoYBueno,
  guitarSolo,
  introduce,
  toeRack,
  yeaaapStretch,
} from "./ChaosLayer";

const ACTIONS: Record<TriggerName, () => void> = {
  mrs: feedback,
  martin: bassDrop,
  vincent: drumFill,
  nick: yeaaapStretch,
  levi: guitarSolo,
  desert: desertRockRegion,
  fresco: frescoYBueno,
  falling,
  toerack: toeRack,
};

export function EggTrigger({ egg, children }: { egg: TriggerName; children: ReactNode }) {
  return (
    <span role="button" tabIndex={-1} className="egg-trigger" onClick={() => ACTIONS[egg]()}>
      {children}
    </span>
  );
}

export function ShoutTrigger({ name, sound, children }: { name: string; sound: string; children: ReactNode }) {
  return (
    <span role="button" tabIndex={-1} className="egg-trigger" onClick={() => introduce(name, sound)}>
      {children}
    </span>
  );
}
