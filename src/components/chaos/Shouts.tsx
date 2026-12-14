"use client";

import { useEffect, useRef, useState } from "react";
import { isFilled, type ImageField } from "@prismicio/client";
import { PrismicNextImage } from "@prismicio/next";
import { SHOUT_EVENT } from "./ChaosLayer";
import { withCool } from "../CoolAndGood";

export type Shout = {
  name: string;
  text: string;
  image: ImageField;
  slopImage?: ImageField;
  headX: number;
  headY: number;
};

type Showing = Shout & { id: number; side: "left" | "right" };

const FIRST_SHOUT_MS = 30_000;
const SHOUT_MS = 5_500;

function pickOne<T>(items: T[]) {
  return items[Math.floor(Math.random() * items.length)];
}

export function Shouts({ shouts }: { shouts: Shout[] }) {
  const [showing, setShowing] = useState<Showing | null>(null);
  const nextId = useRef(0);

  useEffect(() => {
    if (shouts.length === 0) return;
    let hideTimer = 0;
    let nextTimer = 0;

    const show = (name?: string) => {
      const named = name ? shouts.filter((s) => s.name.toLowerCase() === name.toLowerCase()) : [];
      const pool = named.length > 0 ? named : shouts;
      const person = pickOne([...new Set(pool.map((s) => s.name))]);
      const theirs = pool.filter((s) => s.name === person);
      const photo = pickOne([...new Set(theirs.map((s) => s.image.url))]);
      const picked = pickOne(theirs.filter((s) => s.image.url === photo));
      if (!picked) return;
      const slop = document.documentElement.classList.contains("slop") && isFilled.image(picked.slopImage);
      const image = slop && picked.slopImage ? picked.slopImage : picked.image;
      window.clearTimeout(hideTimer);
      setShowing({ ...picked, image, id: nextId.current++, side: Math.random() > 0.5 ? "left" : "right" });
      hideTimer = window.setTimeout(() => setShowing(null), SHOUT_MS);
    };

    const schedule = (ms: number) => {
      nextTimer = window.setTimeout(() => {
        show();
        schedule(75_000 + Math.random() * 45_000);
      }, ms);
    };

    const onShout = (event: Event) =>
      show(event instanceof CustomEvent && typeof event.detail === "string" ? event.detail : undefined);

    window.addEventListener(SHOUT_EVENT, onShout);
    schedule(FIRST_SHOUT_MS);
    return () => {
      window.removeEventListener(SHOUT_EVENT, onShout);
      window.clearTimeout(hideTimer);
      window.clearTimeout(nextTimer);
    };
  }, [shouts]);

  if (!showing) return null;
  const { width = 1, height = 1 } = showing.image.dimensions ?? {};

  return (
    <div
      key={showing.id}
      className={`shout shout-${showing.side}`}
      role="status"
      style={{ "--ratio": width / height, "--hx": showing.headX / 100, "--hy": showing.headY / 100 }}
    >
      <PrismicNextImage field={showing.image} className="shout-cutout" fallbackAlt="" />
      <p className="shout-bubble">
        <span className="shout-name">{showing.name}</span>
        {withCool(showing.text)}
      </p>
    </div>
  );
}
