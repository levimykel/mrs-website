"use client";

import type { ImageField } from "@prismicio/client";
import { PrismicNextImage } from "@prismicio/next";
import Link from "next/link";
import { useRef, type PointerEvent } from "react";
import { eggMessages, findEgg, toast } from "./chaos/eggs";
import { toeRack } from "./chaos/ChaosLayer";

const SCRUBS_TO_TICKLE = 6;
const SCRUB_WINDOW_MS = 1200;
const COOLDOWN_MS = 2500;

type Scrub = { x: number; direction: number; turns: number[]; tickles: number; lastTickle: number };

export function Logo({ title, image }: { title: string; image: ImageField | undefined }) {
  const scrub = useRef<Scrub>({ x: 0, direction: 0, turns: [], tickles: 0, lastTickle: 0 });

  const onPointerMove = (event: PointerEvent<HTMLAnchorElement>) => {
    const state = scrub.current;
    const dx = event.clientX - state.x;
    if (Math.abs(dx) < 6) return;
    state.x = event.clientX;
    const direction = Math.sign(dx);
    if (direction === state.direction) return;
    state.direction = direction;

    const now = performance.now();
    state.turns = [...state.turns, now].filter((t) => now - t < SCRUB_WINDOW_MS);
    if (state.turns.length < SCRUBS_TO_TICKLE || now - state.lastTickle < COOLDOWN_MS) return;
    state.turns = [];
    state.lastTickle = now;

    event.currentTarget.animate(
      [{ rotate: "0deg" }, { rotate: "-8deg" }, { rotate: "7deg" }, { rotate: "-5deg" }, { rotate: "0deg" }],
      { duration: 500 },
    );
    const giggles = eggMessages("logo");
    if (giggles.length > 0) toast(giggles[Math.min(state.tickles, giggles.length - 1)]);
    if (state.tickles === 0) {
      findEgg("logo");
      toeRack();
    }
    state.tickles += 1;
  };

  return (
    <Link href="/" className="logo" aria-label={title} onPointerMove={onPointerMove}>
      <PrismicNextImage field={image} preload fallback={<span>{title}</span>} />
    </Link>
  );
}
