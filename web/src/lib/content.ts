import "server-only";
// Content access layer. Today this reads the JSON files in ../data;
// swap these functions for CMS / Supabase queries without touching the UI.
import { unstable_cache } from "next/cache";
import eventsJson from "../../../data/events.json";
import glossaryJson from "../../../data/glossary.json";
import newsQuizJson from "../../../data/quiz-news-week46.json";
import hubJson from "../../../data/hub.json";
import editorial from "../../../data/editorial.json";
import campsJson from "../../../data/camps.json";
import { loadAllPosts } from "./posts-store";
import type { CalEvent, Camp, Country, HubRow, NewsQuizItem, Post } from "./types";

export { CATS, COUNTRY_KEYS, CTRY, EVENT_FILTERS, GRADES, STAMPS } from "./taxonomy";

/** Cache tag cleared by the admin when a post is saved. */
export const POSTS_TAG = "posts";
const published = unstable_cache(async () => (await loadAllPosts()).filter((p) => p.status === "published"), ["published-posts"], { tags: [POSTS_TAG], revalidate: 3600 });

export const getPosts = (): Promise<Post[]> => published();
export const getPost = async (slug: string) => (await published()).find((p) => p.slug === slug);
export const getPostById = async (id: number) => (await published()).find((p) => p.id === id);
export const getEvents = (): CalEvent[] => [...(eventsJson as CalEvent[])].sort((a, b) => a.date.localeCompare(b.date));
export const getGlossary = (): Record<string, string> => glossaryJson;
export const getNewsQuiz = (): { id: string; items: NewsQuizItem[] } => ({ id: "2026-w46", items: newsQuizJson as NewsQuizItem[] });
export const getHub = (k: Country): HubRow[] | undefined => (hubJson as Partial<Record<Country, HubRow[]>>)[k];
export const getCamps = (): Camp[] => campsJson as Camp[];

/** Date the editorial team last fact-checked a story (brief §12 `CHECKED`). */
export const checkedDate = (p: Post) => p.checked ?? editorial.checked;
/** Published correction for a story, if any (brief §12 `FIXES`). */
export const correctionFor = (id: number): string | undefined => (editorial.corrections as Record<string, string>)[String(id)];
export const LAST_CHECKED = editorial.checked;

/** "12 stories from N sources" — distinct outlets, counting "A / B" as A. */
export function sourceStats(posts: Post[]) {
  const outlets = new Set(posts.flatMap((p) => p.src.filter((s) => s.url).map((s) => s.name.split(" / ")[0])));
  const updated = posts.map((p) => p.d).sort().at(-1)!;
  return { stories: posts.length, sources: outlets.size, updated };
}

/** Editor's picks for "Top stories this week". Must NOT be called "most read" until real analytics exist (brief §3.1). */
export const EDITOR_PICKS = [1, 10, 3, 9, 5];

/** Ordering rule from brief §3.1: featured first, then country-specific before global, then newest. */
export function sortPosts(xs: Post[]): Post[] {
  return [...xs].sort((a, b) => (b.f ?? 0) - (a.f ?? 0) || Number(b.k !== "glo") - Number(a.k !== "glo") || b.d.localeCompare(a.d));
}
