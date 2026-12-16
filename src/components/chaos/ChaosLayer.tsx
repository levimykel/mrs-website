"use client";

import { useEffect, useState, useSyncExternalStore, type Dispatch, type SetStateAction } from "react";
import { createPortal } from "react-dom";
import { eggMessages, findEgg, playEggSound, registerEggText, sayEgg, toast, TOAST_EVENT, type EggText } from "./eggs";
import { useEmojiCursors } from "./cursors";
import { Lighter } from "./Lighter";
import {
  expectSound,
  playBassDrop,
  playBurp,
  playDrumFill,
  playClip,
  playFeedbackScreech,
  playPowerChord,
  playSiteSound,
  playYeaaap,
  registerSiteSounds,
  type ClipSound,
  type SiteSounds,
} from "./sounds";

const DRUNK_PINTS = 4;
const DRUNK_MS = 45_000;
const DRUNK_EVENT = "mrs:drunk";

type Toast = { id: number; message: string };

export type ChaosLabels = {
  mosh: string;
  moshMessage: string;
  drunk: string;
  sober: string;
  soberOn: string;
  soberOff: string;
};

export function ChaosLayer({ labels, eggs, sounds }: { labels: ChaosLabels; eggs: EggText[]; sounds: SiteSounds }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [drunk, setDrunk] = useState(false);
  const [sober, setSober] = useState(false);

  useEffect(() => registerEggText(eggs), [eggs]);
  useEffect(() => registerSiteSounds(sounds), [sounds]);
  useEffect(() => {
    moshMessage = labels.moshMessage;
  }, [labels.moshMessage]);
  useToasts(setToasts);
  useCountIn();
  useDrunkAfterPints(setDrunk);
  useWhileYouWereAway();
  useScrollTilt();
  useTapJolt();
  usePrintSetlist();
  useEmojiCursors();

  useEffect(() => {
    document.documentElement.classList.toggle("drunk", drunk && !sober);
  }, [drunk, sober]);

  useEffect(() => {
    document.documentElement.classList.toggle("sober", sober);
  }, [sober]);

  const setlist = eggs.find((egg) => egg.egg === "print")?.messages ?? [];

  return (
    <>
      {setlist.length > 0 ? <PrintSetlist lines={setlist} /> : null}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            {t.message}
          </div>
        ))}
      </div>
      <Lighter />
      {labels.mosh ? (
        <button type="button" className="mosh-button" onClick={moshPit}>
          {labels.mosh}
        </button>
      ) : null}
      <button
        type="button"
        role="switch"
        aria-checked={sober}
        className="sober-toggle"
        onClick={() => {
          setSober((s) => !s);
          toast(sober ? labels.soberOff : labels.soberOn);
          if (sober && !playEggSound("beer")) playBurp();
        }}
      >
        <span className={sober ? "mode" : "mode active"}>{labels.drunk}</span>
        <span className={sober ? "mode active" : "mode"}>{labels.sober}</span>
      </button>
    </>
  );
}

function useToasts(setToasts: Dispatch<SetStateAction<Toast[]>>) {
  useEffect(() => {
    let nextId = 0;
    const onToast = (event: Event) => {
      if (!(event instanceof CustomEvent) || typeof event.detail !== "string") return;
      const id = nextId++;
      const message = event.detail;
      setToasts((ts) => [...ts.slice(-3), { id, message }]);
      window.setTimeout(() => setToasts((ts) => ts.filter((t) => t.id !== id)), 4500);
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => window.removeEventListener(TOAST_EVENT, onToast);
  }, [setToasts]);
}

function useCountIn() {
  useEffect(() => {
    let source = "";
    let taps: number[] = [];
    const tap = (from: string) => {
      if (from !== source) {
        source = from;
        taps = [];
      }
      taps = [...taps, performance.now()].slice(-4);
      if (taps.length < 4) return;
      const gaps = taps.slice(1).map((t, i) => t - taps[i]);
      const shortest = Math.min(...gaps);
      const longest = Math.max(...gaps);
      if (shortest < 250 || longest > 800 || longest / shortest > 1.25) return;
      taps = [];
      const beat = gaps.reduce((a, b) => a + b, 0) / gaps.length;
      window.setTimeout(gravityFails, beat);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat) return;
      const target = event.target;
      if (target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable]")) return;
      tap(`key:${event.key}`);
    };
    const onPointer = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest("a, button, input, textarea, select, label, [role=button]"))
        return;
      tap("pointer");
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, []);
}

export function cookieJar() {
  const [message, ...cookies] = eggMessages("cookiejar");
  for (const line of cookies) {
    const at = line.indexOf("=");
    if (at < 1) continue;
    const name = line
      .slice(0, at)
      .trim()
      .replace(/[^\w-]/g, "_");
    const value = line
      .slice(at + 1)
      .trim()
      .replace(/;/g, ",");
    document.cookie = `${name}=${value}; path=/; max-age=31536000; SameSite=Lax`;
  }
  findEgg("cookiejar");
  if (message) toast(message);
}

let moshMessage = "";

export function moshPit() {
  const root = document.documentElement;
  if (root.classList.contains("moshing")) return;
  root.classList.add("moshing");
  toast(moshMessage);
  playSiteSound("mosh");

  const elements = Array.from(
    document.querySelectorAll<HTMLElement>(
      "main h1, main h2, main h3, main p, main img, main button, main li, main a, main figure, main article, header a, header img, footer > *",
    ),
  ).slice(0, 400);
  const centerX = window.innerWidth / 2;

  const animations = elements.map((el) => {
    const rect = el.getBoundingClientRect();
    const reach = rect.width > 500 ? 0.5 : 1;
    const away = Math.sign(rect.left + rect.width / 2 - centerX) || 1;
    const keyframes: Keyframe[] = [{ transform: "none" }];
    for (let i = 0; i < 16; i++) {
      const shove = (Math.random() < 0.3 ? -away : away) * (60 + Math.random() * 200) * reach;
      const lift = -(40 + Math.random() * 180) * reach;
      const r = (Math.random() - 0.5) * 90 * reach;
      const spin = Math.random() < 0.08 ? 360 * away : 0;
      const squash = 0.8 + Math.random() * 0.5;
      keyframes.push({
        transform: `translate(${shove}px, ${lift}px) rotate(${r + spin}deg) scale(${squash})`,
        easing: "cubic-bezier(.2,.9,.3,1.4)",
      });
      keyframes.push({
        transform: `translate(${-shove * 0.6}px, ${Math.random() * 30}px) rotate(${-r}deg) scale(${2 - squash}, ${squash})`,
        easing: "ease-in",
      });
    }
    keyframes.push({ transform: "none" });
    return el.animate(keyframes, {
      duration: 5200 + Math.random() * 800,
      delay: Math.random() * 150,
      composite: "add",
    });
  });

  const main = document.querySelector("main");
  if (main) {
    const shake: Keyframe[] = [];
    for (let i = 0; i < 60; i++) {
      shake.push({ transform: `translate(${(Math.random() - 0.5) * 24}px, ${(Math.random() - 0.5) * 18}px)` });
    }
    shake.push({ transform: "none" });
    animations.push(main.animate(shake, { duration: 5600, composite: "add" }));
  }

  const surfer = crowdSurf();
  if (surfer) animations.push(surfer);

  Promise.allSettled(animations.map((a) => a.finished)).then(() => root.classList.remove("moshing"));
}

function crowdSurf() {
  const photos = Array.from(document.querySelectorAll<HTMLImageElement>("main img")).filter(
    (img) => img.complete && img.naturalWidth > 0,
  );
  const inView = photos.filter((img) => {
    const rect = img.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < window.innerHeight && rect.width > 40;
  });
  const pool = inView.length > 0 ? inView : photos;
  const photo = pool[Math.floor(Math.random() * pool.length)];
  if (!photo) return null;

  const size = Math.min(260, window.innerWidth * 0.4);
  const surfer = document.createElement("img");
  surfer.src = photo.currentSrc || photo.src;
  surfer.alt = "";
  surfer.className = "crowd-surfer";
  surfer.style.width = `${size}px`;
  surfer.style.aspectRatio = `${photo.naturalWidth} / ${photo.naturalHeight}`;
  document.body.append(surfer);

  const from = -size - 40;
  const to = window.innerWidth + 40;
  const crowd = window.innerHeight * 0.55;
  const keyframes: Keyframe[] = [];
  for (let i = 0; i <= 10; i++) {
    const x = from + ((to - from) * i) / 10;
    const y = crowd - (i % 2 === 0 ? 0 : 60 + Math.random() * 80);
    const spin = i === 5 ? 540 : (Math.random() - 0.5) * 70;
    keyframes.push({ transform: `translate(${x}px, ${y}px) rotate(${spin}deg)` });
  }
  const ride = surfer.animate(keyframes, { duration: 5000, delay: 300, easing: "ease-in-out", fill: "backwards" });
  const land = () => surfer.remove();
  ride.finished.then(land, land);
  return ride;
}

const COLLAPSE_DELAY_MS = 3000;

export function gravityFails() {
  const root = document.documentElement;
  if (root.classList.contains("moshing")) return;
  root.classList.add("moshing");
  const sound = playEggSound("countin");
  if (!sound) playPowerChord();
  findEgg("countin");
  sayEgg("countin");

  const elements = Array.from(
    document.querySelectorAll<HTMLElement>(
      "main h1, main h2, main p, main img, main button, main li, header a, footer > *",
    ),
  ).slice(0, 220);

  const animations = elements.map((el) => {
    const rect = el.getBoundingClientRect();
    const fall = window.innerHeight - rect.top - rect.height + Math.random() * 40;
    const x = (Math.random() - 0.5) * 400;
    const r = (Math.random() - 0.5) * 540;
    return el.animate(
      [
        { transform: "none" },
        {
          transform: `translate(${x * 0.3}px, -60px) rotate(${r * 0.2}deg)`,
          offset: 0.2,
        },
        { transform: `translate(${x}px, ${fall}px) rotate(${r}deg)` },
      ],
      {
        duration: 900 + Math.random() * 900,
        delay: COLLAPSE_DELAY_MS,
        easing: "cubic-bezier(.5,0,.9,.6)",
        fill: "forwards",
      },
    );
  });

  void clipMs(sound, 6200)
    .then((ms) => Math.max(ms, COLLAPSE_DELAY_MS + 3000))
    .then((ms) =>
      window.setTimeout(() => {
        for (const animation of animations) {
          animation.playbackRate = 2;
          animation.reverse();
        }
        window.setTimeout(() => {
          for (const animation of animations) animation.cancel();
          root.classList.remove("moshing");
        }, 1200);
      }, ms - 1200),
    );
}

const FLASH_MS = 1400;

function flash(ms: number) {
  const el = document.createElement("div");
  el.className = "feedback-flash";
  el.textContent = "MRS";
  const flickers = Math.max(1, Math.round(ms / FLASH_MS));
  el.style.animationIterationCount = String(flickers);
  document.body.appendChild(el);
  window.setTimeout(() => el.remove(), flickers * FLASH_MS);
}

export function setSlop(on: boolean) {
  if (document.documentElement.classList.contains("slop") === on) return;
  document.documentElement.classList.toggle("slop", on);
  if (on) findEgg("slop");
}

export function toggleSlop() {
  const on = document.documentElement.classList.toggle("slop");
  sayEgg("slop", on ? 0 : 1);
  findEgg("slop");
}

export function desertRockRegion() {
  const root = document.documentElement;
  if (root.classList.contains("desert")) return;
  root.classList.add("desert");
  sayEgg("desert");
  shout("Nick");
  findEgg("desert");
  const length = clipMs(playEggSound("desert"), 6500);
  for (let i = 0; i < 3; i++) {
    const weed = document.createElement("span");
    weed.className = "tumbleweed";
    weed.style.bottom = `${4 + Math.random() * 30}vh`;
    document.body.appendChild(weed);
    weed
      .animate(
        [
          { transform: "translateX(-20vw) rotate(0deg)" },
          {
            transform: "translateX(40vw) translateY(-40px) rotate(400deg)",
            offset: 0.45,
          },
          { transform: "translateX(120vw) rotate(1080deg)" },
        ],
        {
          duration: 4200 + i * 900,
          delay: i * 700,
          easing: "linear",
          fill: "both",
        },
      )
      .finished.then(
        () => weed.remove(),
        () => weed.remove(),
      );
  }
  void length.then((ms) => window.setTimeout(() => root.classList.remove("desert"), Math.max(6500, ms)));
}

export function frescoYBueno() {
  const root = document.documentElement;
  findEgg("fresco");
  eggMessages("fresco").forEach((line, i) => window.setTimeout(() => toast(line), i * 700));
  void clipMs(playEggSound("fresco"), 7000).then((ms) => {
    root.classList.add("cool");
    window.setTimeout(() => root.classList.remove("cool"), ms);
    dropIce(ms);
  });
}

const ICE_FALL_MS = 3000;

function dropIce(ms: number) {
  for (let i = 0; i < 40; i++) {
    const cube = document.createElement("span");
    cube.className = "beer-drop";
    cube.textContent = Math.random() > 0.2 ? "🧊" : "❄️";
    cube.style.left = `${Math.random() * 100}vw`;
    cube.style.fontSize = `${1 + Math.random() * 2}rem`;
    document.body.appendChild(cube);
    cube
      .animate(
        [
          { transform: "translateY(0) rotate(0)" },
          {
            transform: `translateY(110vh) rotate(${(Math.random() - 0.5) * 720}deg)`,
          },
        ],
        {
          duration: ICE_FALL_MS * (0.85 + Math.random() * 0.45),
          delay: Math.random() * Math.max(0, ms - ICE_FALL_MS * 1.3),
          easing: "ease-in",
          fill: "both",
        },
      )
      .finished.then(
        () => cube.remove(),
        () => cube.remove(),
      );
  }
}

export function falling() {
  findEgg("falling");
  sayEgg("falling");
  void clipMs(playEggSound("falling"), 6000).then((ms) =>
    document
      .querySelector("main")
      ?.animate(
        [
          { transform: "none" },
          { transform: "translateY(35vh) rotate(4deg)", offset: 0.4 },
          { transform: "translateY(80vh) rotate(-8deg)", offset: 0.75 },
          { transform: "translateY(120vh) rotate(12deg)", opacity: 0.2 },
        ],
        { duration: ms, easing: "ease-in" },
      ),
  );
}

function clipMs(sound: ClipSound | null, silentMs: number) {
  return (sound?.started ?? Promise.resolve(0)).then((seconds) => (seconds > 0 ? seconds * 1000 : silentMs));
}

export function feedback() {
  const sound = playEggSound("mrs");
  if (!sound) playFeedbackScreech();
  void clipMs(sound, 1400).then(flash);
  findEgg("mrs");
}

export function toeRack() {
  findEgg("toerack");
  sayEgg("toerack");
  playEggSound("toerack");
  for (let i = 0; i < 24; i++) {
    const foot = document.createElement("span");
    foot.className = "beer-drop";
    foot.textContent = "🦶";
    foot.style.top = `${70 + Math.random() * 25}vh`;
    foot.style.fontSize = `${1.5 + Math.random() * 2}rem`;
    document.body.appendChild(foot);
    foot
      .animate(
        [
          { transform: "translateX(-10vw) translateY(0)" },
          { transform: "translateX(50vw) translateY(-30px)", offset: 0.5 },
          { transform: "translateX(115vw) translateY(0)" },
        ],
        {
          duration: 2200 + Math.random() * 1200,
          delay: i * 90,
          easing: "steps(18)",
          fill: "both",
        },
      )
      .finished.then(
        () => foot.remove(),
        () => foot.remove(),
      );
  }
}

export const SHOUT_EVENT = "mrs:shout";

export function shout(name?: string) {
  window.dispatchEvent(new CustomEvent(SHOUT_EVENT, { detail: name }));
}

let introduction: ClipSound | null = null;

export function introduce(name: string, sound: string) {
  shout(name);
  introduction?.stop(0.2);
  introduction = sound ? playClip(sound) : null;
}

let pints = 0;

export function pourPint() {
  const sound = playEggSound("beer");
  if (!sound) expectSound(4200);
  findEgg("beer");
  pints += 1;
  if (pints === DRUNK_PINTS) window.dispatchEvent(new Event(DRUNK_EVENT));
  void clipMs(sound, 4200).then((ms) => {
    const beer = document.createElement("div");
    beer.className = "pint-pour";
    document.body.appendChild(beer);
    const pour = beer.animate(
      [
        { transform: "translateY(100%)" },
        { transform: "translateY(30%)", offset: 0.4 },
        { transform: "translateY(32%)", offset: 0.7 },
        { transform: "translateY(100%)" },
      ],
      { duration: ms, easing: "ease-in-out" },
    );
    const done = () => beer.remove();
    pour.finished.then(() => {
      done();
      if (!sound) playBurp();
    }, done);
  });
}

export function bassDrop() {
  findEgg("martin");
  const sound = playEggSound("martin");
  if (!sound) playBassDrop();
  sayEgg("martin");
  void clipMs(sound, 2200).then((ms) =>
    document.body.animate(
      [
        { transform: "none" },
        { transform: "translateY(18px) scaleY(0.97)", offset: 0.15 },
        { transform: "translateY(-6px)", offset: 0.3 },
        { transform: "translateY(10px) scaleY(0.98)", offset: 0.5 },
        { transform: "none" },
      ],
      { duration: ms, easing: "ease-out" },
    ),
  );
}

const DRUM_FILL = [0, 0.15, 0.3, 0.4, 0.5, 0.6, 0.68, 0.76, 0.84, 0.92, 1.0, 1.08];

export function drumFill() {
  findEgg("vincent");
  if (!playEggSound("vincent")) playDrumFill(DRUM_FILL);
  sayEgg("vincent");
  const headings = Array.from(document.querySelectorAll<HTMLElement>("main h1, main h2, main h3"));
  for (const [i, at] of DRUM_FILL.entries()) {
    window.setTimeout(() => {
      const target = headings[i % Math.max(1, headings.length)];
      target?.animate(
        [{ transform: "none" }, { transform: `scale(1.25) rotate(${i % 2 === 0 ? -4 : 4}deg)` }, { transform: "none" }],
        { duration: 120 },
      );
      document.documentElement.animate(
        [{ transform: "none" }, { transform: `translateX(${i % 2 === 0 ? -6 : 6}px)` }, { transform: "none" }],
        { duration: 80 },
      );
    }, at * 1000);
  }
}

export function yeaaapStretch() {
  findEgg("nick");
  sayEgg("nick");
  const sound = playEggSound("nick");
  if (!sound) playYeaaap();
  void clipMs(sound, 7400).then((ms) =>
    document
      .querySelector("main")
      ?.animate(
        [
          { transform: "none" },
          { transform: "scaleX(1.12) scaleY(0.94)", offset: 0.15 },
          { transform: "scaleX(1.2) scaleY(0.9)", offset: 0.85 },
          { transform: "none" },
        ],
        { duration: ms, easing: "ease-in-out" },
      ),
  );
}

export function guitarSolo() {
  findEgg("levi");
  sayEgg("levi");
  const sound = playEggSound("levi");
  if (!sound) playPowerChord();
  void clipMs(sound, 2500).then((ms) => {
    for (const [i, heading] of document.querySelectorAll<HTMLElement>("main h1, main h2, main h3").entries()) {
      heading.animate(
        [
          { transform: "none", filter: "none" },
          {
            transform: `rotate(${i % 2 === 0 ? -6 : 6}deg) scale(1.08)`,
            filter: "hue-rotate(180deg) saturate(2)",
          },
          { transform: "none", filter: "hue-rotate(360deg)" },
        ],
        {
          duration: 400,
          iterations: Math.max(1, Math.round(ms / 400)),
          delay: (i % 4) * 100,
        },
      );
    }
  });
}

function useDrunkAfterPints(setDrunk: (drunk: boolean) => void) {
  useEffect(() => {
    let timer = 0;
    const onDrunk = () => {
      setDrunk(true);
      findEgg("drunk");
      sayEgg("drunk");
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        setDrunk(false);
        pints = 0;
        sayEgg("drunk", 1);
      }, DRUNK_MS);
    };
    window.addEventListener(DRUNK_EVENT, onDrunk);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(DRUNK_EVENT, onDrunk);
    };
  }, [setDrunk]);
}

const noSubscription = () => () => {};

function PrintSetlist({ lines }: { lines: string[] }) {
  const body = useSyncExternalStore(
    noSubscription,
    () => document.body,
    () => null,
  );
  if (!body) return null;
  return createPortal(
    <ol className="print-setlist" aria-hidden="true">
      {lines.map((line, i) => (
        <li key={i}>{line}</li>
      ))}
    </ol>,
    body,
  );
}

function usePrintSetlist() {
  useEffect(() => {
    const onPrint = () => findEgg("print");
    window.addEventListener("beforeprint", onPrint);
    return () => window.removeEventListener("beforeprint", onPrint);
  }, []);
}

const SHORT_ABSENCE_MS = 5000;
const SONG_MS = 90_000;

function useWhileYouWereAway() {
  useEffect(() => {
    let leftAt = 0;
    let nextSong = 0;
    const onVisibility = () => {
      if (document.hidden) {
        leftAt = Date.now();
        return;
      }
      const away = Date.now() - leftAt;
      if (!leftAt || away < SHORT_ABSENCE_MS) return;
      const [missedTemplate, ...shortAbsences] = eggMessages("away");
      const songs = eggMessages("print").slice(1);
      const missed = Math.min(4, Math.floor(away / SONG_MS));
      if (missed > 0 && songs.length > 0 && missedTemplate) {
        const titles = Array.from({ length: missed }, (_, i) => songs[(nextSong + i) % songs.length]);
        nextSong += missed;
        toast(missedTemplate.replaceAll("{songs}", titles.join(", ")));
      } else if (shortAbsences.length > 0) {
        toast(shortAbsences[Math.floor(Math.random() * shortAbsences.length)]);
      }
      findEgg("away");
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);
}

function useTapJolt() {
  useEffect(() => {
    const touch = window.matchMedia("(hover: none)");
    const onClick = (event: MouseEvent) => {
      if (!touch.matches || !(event.target instanceof Element)) return;
      const card = event.target.closest(".polaroid, .slop-item, .beer, .member, .merch-item");
      const photo = event.target.closest(".shaky-img") ?? card?.querySelector(".shaky-img");
      if (!(photo instanceof HTMLElement)) return;
      photo.classList.remove("jolt");
      // Reading layout between remove and add restarts the animation on repeat taps.
      void photo.offsetWidth;
      photo.classList.add("jolt");
    };
    const onEnd = (event: AnimationEvent) => {
      if (event.animationName.startsWith("jolt-") && event.target instanceof Element) {
        event.target.classList.remove("jolt");
      }
    };
    window.addEventListener("click", onClick);
    window.addEventListener("animationend", onEnd);
    return () => {
      window.removeEventListener("click", onClick);
      window.removeEventListener("animationend", onEnd);
    };
  }, []);
}

function useScrollTilt() {
  useEffect(() => {
    let lastY = window.scrollY;
    let tilt = 0;
    let frame = 0;
    const loop = () => {
      const y = window.scrollY;
      const velocity = y - lastY;
      lastY = y;
      tilt = tilt * 0.9 + Math.max(-6, Math.min(6, velocity * 0.08)) * 0.1;
      document.documentElement.style.setProperty("--scroll-tilt", `${tilt.toFixed(3)}deg`);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);
}
