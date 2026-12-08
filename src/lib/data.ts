import { asDate } from "@prismicio/client";
import { cacheLife, cacheTag } from "next/cache";
import { notFound } from "next/navigation";
import { createClient } from "@/prismicio";

export const PRISMIC_CACHE_TAG = "prismic";

export async function getSettings(ref?: string) {
  "use cache";
  cacheLife("max");
  cacheTag(PRISMIC_CACHE_TAG);
  return createClient()
    .getSingle("settings", { ref })
    .catch(() => null);
}

export async function getEasterEggs(ref?: string) {
  "use cache";
  cacheLife("max");
  cacheTag(PRISMIC_CACHE_TAG);
  return createClient()
    .getSingle("easter_eggs", { ref })
    .catch(() => null);
}

export async function getHomepage(ref?: string) {
  "use cache";
  cacheLife("max");
  cacheTag(PRISMIC_CACHE_TAG);
  return createClient()
    .getSingle("homepage", { ref })
    .catch(() => notFound());
}

export async function getGigs(ref?: string) {
  "use cache";
  cacheLife("max");
  cacheTag(PRISMIC_CACHE_TAG);
  return createClient().getAllByType("gig", {
    ref,
    orderings: [{ field: "my.gig.date", direction: "desc" }],
  });
}

export async function getGig(uid: string, ref?: string) {
  "use cache";
  cacheLife("max");
  cacheTag(PRISMIC_CACHE_TAG);
  return createClient()
    .getByUID("gig", uid, { ref })
    .catch(() => notFound());
}

const SHOW_LENGTH_MS = 6 * 60 * 60 * 1000;
const parisDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" });

function daysBetween(from: Date, to: Date) {
  const day = (date: Date) => Date.parse(parisDay.format(date));
  return Math.round((day(to) - day(from)) / 86_400_000);
}

export async function getNextGig(ref?: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(PRISMIC_CACHE_TAG);
  const now = new Date();
  const [next] = (await getGigs(ref))
    .flatMap((gig) => {
      const date = asDate(gig.data.date);
      const isOn = gig.data.status !== "cancelled (hangover)";
      return date && isOn && date.getTime() + SHOW_LENGTH_MS > now.getTime() ? [{ gig, date }] : [];
    })
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  if (!next) return null;
  return { ...next, daysUntil: Math.max(0, daysBetween(now, next.date)) };
}
