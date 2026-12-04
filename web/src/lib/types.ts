// Data model from PROJECT_BRIEF.md §5. Kept in sync with ../data/*.json.
export type Country = "uk" | "us" | "sg" | "nz" | "au" | "cn" | "glo";
export type Category = "visa" | "apply" | "exam" | "school" | "fund" | "guide";
export type Grade = "low" | "mid" | "up"; // G6–8 | G9–10 | G11–12

export interface PostBody { t: string; s: string; pts: string[]; body: string[]; why: string; todo: string[]; q: string[] }
export interface Post {
  id: number; slug: string; status: "draft" | "review" | "published";
  c: Category; k: Country; g: Grade[]; d: string; f?: 1;
  src: { name: string; url: string }[];
  img?: string; imgAlt?: string; imgCredit?: string; imgLicense?: string; // real photo; falls back to the SVG illustration
  checked?: string;                                  // per-story fact-check date; falls back to editorial.json
  en: PostBody;
  th: PostBody; // kept for a possible Thai edition, never shown (brief §15)
}
export type EventTag = "uk" | "us" | "sg" | "ib";
export interface CalEvent { id: number; date: string; title: string; note: string; tag: EventTag; opens?: string }
export interface NewsQuizItem { q: string; options: string[]; answer: number; postId: number }
export interface HubRow { label: string; text: string }
export interface Camp {
  n: string; org: string; k: Country; city: string; a: [number, number] | null; ag?: string;
  when: string; len: string; fee: string; p: number | null; th: string; fmt: string; st: string; note?: string; url: string;
}
