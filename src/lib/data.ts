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
