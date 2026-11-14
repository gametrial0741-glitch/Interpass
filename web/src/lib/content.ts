// Content access layer. Today this reads the JSON files in ../data;
// swap these functions for CMS / Supabase queries without touching the UI.
import postsJson from "../../../data/posts.json";
import eventsJson from "../../../data/events.json";
import glossaryJson from "../../../data/glossary.json";
import taxonomy from "../../../data/taxonomy.json";
import newsQuizJson from "../../../data/quiz-news-week46.json";
import type { CalEvent, Category, Country, GlossaryEntry, Grade, NewsQuizItem, Post } from "./types";

export const CTRY = taxonomy.countries as Record<Country, string>;
export const CATS = taxonomy.categories as Record<Category, { th: string; color: string }>;
export const CAT_EN: Record<Category, string> = { visa: "Visas", apply: "Applications", exam: "Exams", school: "Schools", fund: "Scholarships", guide: "Guides" };
export const GRADES = taxonomy.grades as Record<Grade, string>;
export const EVENT_FILTERS = taxonomy.eventFilters as Record<string, string>;
export const STAMPS = taxonomy.stamps as { label: string; color: string }[];
export const COUNTRY_KEYS: Country[] = (Object.keys(CTRY) as Country[]).filter((k) => k !== "glo");

const posts = (postsJson as Post[]).filter((p) => p.status === "published");

export const getPosts = (): Post[] => posts;
export const getPost = (slug: string) => posts.find((p) => p.slug === slug);
export const getPostById = (id: number) => posts.find((p) => p.id === id);
export const getEvents = (): CalEvent[] => [...(eventsJson as CalEvent[])].sort((a, b) => a.date.localeCompare(b.date));
export const getGlossary = (): GlossaryEntry[] => glossaryJson as GlossaryEntry[];
export const getNewsQuiz = (): { id: string; items: NewsQuizItem[] } => ({ id: "2026-w46", items: newsQuizJson as NewsQuizItem[] });

/** Editor's picks for "เรื่องเด่นสัปดาห์นี้". Must NOT be labelled "most read" until real analytics exist (brief §3.1). */
export const EDITOR_PICKS = [1, 10, 3, 9, 5];

/** Ordering rule from brief §3.1: featured first, then country-specific before global, then newest. */
export function sortPosts(xs: Post[]): Post[] {
  return [...xs].sort((a, b) => (b.f ?? 0) - (a.f ?? 0) || Number(b.k !== "glo") - Number(a.k !== "glo") || b.d.localeCompare(a.d));
}
