// Data model from PROJECT_BRIEF.md §5. Kept in sync with ../data/*.json.
export type Country = "uk" | "us" | "sg" | "nz" | "au" | "cn" | "glo";
export type Category = "visa" | "apply" | "exam" | "school" | "fund" | "guide";
export type Grade = "low" | "mid" | "up"; // G6–8 | G9–10 | G11–12
export type Lang = "th" | "en";

export interface PostBody { t: string; s: string; pts: string[]; body: string[]; why: string; todo: string[]; q: string[] }
export interface Post {
  id: number; slug: string; status: "draft" | "review" | "published";
  c: Category; k: Country; g: Grade[]; d: string; f?: 1;
  src: { name: string; url: string }[];
  th: PostBody; en: PostBody;
}
export type EventTag = "uk" | "us" | "sg" | "ib";
export interface CalEvent { id: number; date: string; title: string; note: string; tag: EventTag }
export interface GlossaryEntry { term: string; def: string }
export interface NewsQuizItem { q: string; options: string[]; answer: number; postId: number }
