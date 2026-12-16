"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { toast } from "./eggs";

export type SlopText = {
  headings: { original: string; rewrite: string }[];
  helpful: string;
  thumbsUp: string[];
  thumbsDown: string[];
  regenerate: string;
  regenerateMessages: string[];
};

const TYPE_MS = 90;
const REGENERATE_MS = 700;

type Written = { original: string; last: string };

const written = new Map<Text, Written>();
const slopTargets = new Map<Text, string>();
type ImageSource = { src: string; srcset: string };

const swappedImages = new Map<HTMLImageElement, ImageSource>();
const slopImages = new Map<HTMLImageElement, ImageSource>();

function showSlopImages() {
  for (const img of document.querySelectorAll<HTMLImageElement>("img[data-slop-src]")) {
    const src = img.dataset.slopSrc;
    if (!src) continue;
    slopImages.set(img, { src: img.src, srcset: img.srcset });
    img.srcset = img.dataset.slopSrcset ?? "";
    img.src = src;
  }
}

function hideSlopImages() {
  for (const [img, { src, srcset }] of slopImages) {
    img.srcset = srcset;
    img.src = src;
  }
  slopImages.clear();
}

function write(node: Text, value: string) {
  const entry = written.get(node);
  if (entry) entry.last = value;
  else written.set(node, { original: node.data, last: value });
  node.data = value;
}

function restoreText() {
  for (const [node, { original, last }] of written) {
    if (node.data === last) node.data = original;
  }
  written.clear();
  slopTargets.clear();
}

function textNodes(root: Node) {
  const nodes: Text[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node instanceof Text && node.data.trim()) nodes.push(node);
  }
  return nodes;
}

function replaceText(element: Element, value: string) {
  textNodes(element).forEach((node, i) => write(node, i === 0 ? value : ""));
}

const normalize = (text: string) => text.replace(/\s+/g, " ").trim().toLowerCase();

function rewriteHeadings(headings: SlopText["headings"]) {
  const rewrites = new Map(headings.map(({ original, rewrite }) => [normalize(original), rewrite]));
  for (const heading of document.querySelectorAll("main h1, main h2, main h3")) {
    const rewrite = rewrites.get(normalize(heading.textContent ?? ""));
    if (rewrite) replaceText(heading, rewrite);
  }
  for (const element of document.querySelectorAll("main [data-slop]")) {
    const value = element.getAttribute("data-slop");
    if (value) replaceText(element, value);
  }
}

function emDashes(text: string) {
  return text.replace(/, /g, (comma) => (Math.random() < 0.6 ? " — " : comma));
}

const PARAGRAPHS = "main p:not(.yeaaap-count):not(.weird-fact)";

function slopParagraphs() {
  return Array.from(document.querySelectorAll<HTMLElement>(PARAGRAPHS)).filter(
    (p) => !p.closest(".slop-feedback, [aria-live]") && (p.textContent ?? "").trim().length > 20,
  );
}

type Timers = Map<HTMLElement, number[]>;

function typeOut(paragraph: HTMLElement, timers: Timers) {
  timers.get(paragraph)?.forEach((timer) => window.clearTimeout(timer));
  const nodes = textNodes(paragraph);
  const targets = nodes.map((node) => slopTargets.get(node) ?? node.data);
  nodes.forEach((node) => write(node, ""));
  paragraph.classList.add("slop-typing");
  const words = targets.flatMap((target, n) => target.split(/(?<=\s)/).map((word) => ({ n, word })));
  let typed = targets.map(() => "");
  const pending = words.map(({ n, word }, i) =>
    window.setTimeout(() => {
      typed = typed.map((value, j) => (j === n ? value + word : value));
      write(nodes[n], typed[n]);
      if (i === words.length - 1) paragraph.classList.remove("slop-typing");
    }, i * TYPE_MS),
  );
  timers.set(paragraph, pending);
  if (words.length === 0) paragraph.classList.remove("slop-typing");
}

function streamParagraphs() {
  const timers: Timers = new Map();
  const paragraphs = slopParagraphs();
  for (const paragraph of paragraphs) {
    for (const node of textNodes(paragraph)) {
      const slop = emDashes(node.data);
      slopTargets.set(node, slop);
      write(node, slop);
    }
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting || !(entry.target instanceof HTMLElement)) continue;
        observer.unobserve(entry.target);
        typeOut(entry.target, timers);
      }
    },
    { threshold: 0.5 },
  );
  paragraphs.forEach((paragraph) => observer.observe(paragraph));
  return {
    retypeVisible: () => {
      for (const paragraph of paragraphs) {
        const rect = paragraph.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight) typeOut(paragraph, timers);
      }
    },
    stop: () => {
      observer.disconnect();
      timers.forEach((pending) => pending.forEach((timer) => window.clearTimeout(timer)));
      document.querySelectorAll(".slop-typing").forEach((p) => p.classList.remove("slop-typing"));
    },
  };
}

function pick(lines: string[]) {
  return lines[Math.floor(Math.random() * lines.length)];
}

function addFeedbackRows(text: SlopText) {
  if (!text.helpful) return [];
  return Array.from(document.querySelectorAll("main > section")).map((section) => {
    const row = document.createElement("div");
    row.className = "slop-feedback";
    const label = document.createElement("span");
    label.textContent = text.helpful;
    row.append(label);
    const choices: [string, string[]][] = [
      ["👍", text.thumbsUp],
      ["👎", text.thumbsDown],
    ];
    for (const [emoji, lines] of choices) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = emoji;
      button.addEventListener("click", () => {
        row.querySelectorAll("button").forEach((b) => b.classList.toggle("picked", b === button));
        if (lines.length > 0) toast(pick(lines));
      });
      row.append(button);
    }
    section.append(row);
    return row;
  });
}

function shuffled<T>(items: T[]) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function regeneratePage() {
  const sections = Array.from(document.querySelectorAll<HTMLElement>("main > section"));
  shuffled(sections.map((_, i) => i)).forEach((order, i) => (sections[i].style.order = String(order)));
  document.documentElement.classList.add("slop-shuffled");

  const images = Array.from(document.querySelectorAll<HTMLImageElement>("main img")).filter(
    (img) => img.complete && img.naturalWidth > 0 && img.width > 40,
  );
  for (const group of [images.filter((img) => img.dataset.slopSrc), images.filter((img) => !img.dataset.slopSrc)]) {
    const sources = group.map((img) => ({ src: img.currentSrc || img.src, srcset: img.srcset }));
    shuffled(sources).forEach((source, i) => {
      const img = group[i];
      if (!swappedImages.has(img)) swappedImages.set(img, { src: img.src, srcset: img.srcset });
      img.srcset = source.srcset;
      img.src = source.src;
    });
  }
}

function unregeneratePage() {
  document.documentElement.classList.remove("slop-shuffled", "slop-regenerating");
  document.querySelectorAll<HTMLElement>("main > section").forEach((section) => (section.style.order = ""));
  for (const [img, { src, srcset }] of swappedImages) {
    img.srcset = srcset;
    img.src = src;
  }
  swappedImages.clear();
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

let retypeVisible = () => {};

export function SlopMode({ text }: { text: SlopText }) {
  const on = useSyncExternalStore(
    subscribe,
    () => document.documentElement.classList.contains("slop"),
    () => false,
  );
  const pathname = usePathname();

  useEffect(() => {
    if (!on) return;
    showSlopImages();
    rewriteHeadings(text.headings);
    const stream = streamParagraphs();
    retypeVisible = stream.retypeVisible;
    const added = addFeedbackRows(text);
    return () => {
      stream.stop();
      retypeVisible = () => {};
      added.forEach((element) => element.remove());
      unregeneratePage();
      hideSlopImages();
      restoreText();
    };
  }, [on, pathname, text]);

  if (!on || !text.regenerate) return null;

  return (
    <button
      type="button"
      className="slop-regenerate"
      onClick={() => {
        const root = document.documentElement;
        if (root.classList.contains("slop-regenerating")) return;
        root.classList.add("slop-regenerating");
        if (text.regenerateMessages.length > 0) toast(pick(text.regenerateMessages));
        window.setTimeout(() => {
          regeneratePage();
          root.classList.remove("slop-regenerating");
          retypeVisible();
        }, REGENERATE_MS);
      }}
    >
      {text.regenerate}
    </button>
  );
}
