// Content access layer. Today this reads the JSON files in ../data;
// swap these functions for CMS / Supabase queries without touching the UI.
import postsJson from "../../../data/posts.json";
import eventsJson from "../../../data/events.json";
import glossaryJson from "../../../data/glossary.json";
import taxonomy from "../../../data/taxonomy.json";
import newsQuizJson from "../../../data/quiz-news-week46.json";
import hubJson from "../../../data/hub.json";
import editorial from "../../../data/editorial.json";
import campsJson from "../../../data/camps.json";
import type { CalEvent, Camp, Category, Country, Grade, HubRow, NewsQuizItem, Post } from "./types";

export const CTRY = taxonomy.countries as Record<Country, string>;
export const CATS = taxonomy.categories as Record<Category, { label: string; color: string }>;
export const GRADES = taxonomy.grades as Record<Grade, string>;
export const EVENT_FILTERS = taxonomy.eventFilters as Record<string, string>;
export const STAMPS = taxonomy.stamps as { label: string; color: string }[];
export const COUNTRY_KEYS: Country[] = (Object.keys(CTRY) as Country[]).filter((k) => k !== "glo");

const posts = (postsJson as Post[]).filter((p) => p.status === "published");

export const getPosts = (): Post[] => posts;
export const getPost = (slug: string) => posts.find((p) => p.slug === slug);
export const getPostById = (id: number) => posts.find((p) => p.id === id);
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
export function sourceStats() {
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
