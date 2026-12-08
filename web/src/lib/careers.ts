// Career explorer: data access, pay in baht, combined subject plan and timeline marks.
import data from "../../../data/careers.json";
import camps from "../../../data/camps.json";
import costs from "../../../data/cost-presets.json";
import quiz from "../../../data/career-quiz.json";
import type { TlEvent, TlKind, Timeline } from "./store";
import { buildTimeline, monthKey } from "./timeline";
import { newId } from "./week";

export type Career = (typeof data.careers)[number];
export type Act = Career["activities"][number] & { url?: string };
export type PayKey = "uk" | "us" | "au";
export const CAREERS = data.careers;
export const careerById = (id: string) => CAREERS.find((c) => c.id === id);
export const CLUSTERS = data.clusters;
export const ACT_NAMES = data.acts as Record<string, string>;
export const PAY = data.pay as Record<PayKey, { name: string; cur: string; sym: string; what: string; src: string; url: string }>;

const RATE: Record<string, number> = Object.fromEntries(Object.entries(costs.countries).map(([k, c]) => [k, c.rate]));
export const RATE_NOTE = `${costs.rateSource.name}, as used in our cost calculator`;

export type PayRow = { k: PayKey; text: string; lo: number; hi: number; label: string; url: string; plus?: boolean } | { k: PayKey; text: string; none: true };
const n0 = (v: number) => Math.round(v).toLocaleString("en-GB");
/** Each country's figure in its own currency, plus a baht-a-month range (lo = hi for a median). */
export function payRows(c: Career): PayRow[] {
  const p = c.pay as Record<PayKey, { lo?: number; hi?: number; mid?: number; wk?: number; plus?: boolean; label: string; url: string } | null>;
  return (["uk", "us", "au"] as PayKey[]).map((k) => {
    const v = p[k], sym = PAY[k].sym, r = RATE[k];
    if (!v) return { k, text: "No official figure yet", none: true as const };
    if (v.lo != null && v.hi != null) return { k, text: `${sym}${n0(v.lo)}–${sym}${n0(v.hi)} a year`, lo: (v.lo * r) / 12, hi: (v.hi * r) / 12, label: v.label, url: v.url };
    if (v.mid != null) return { k, text: `${v.plus ? "" : "median "}${sym}${n0(v.mid)}${v.plus ? " or more" : ""} a year`, lo: (v.mid * r) / 12, hi: (v.mid * r) / 12, label: v.label, url: v.url, plus: v.plus };
    const yr = (v.wk ?? 0) * 52;
    return { k, text: `median ${sym}${n0(v.wk ?? 0)} a week (about ${sym}${n0(yr)} a year)`, lo: (yr * r) / 12, hi: (yr * r) / 12, label: v.label, url: v.url };
  });
}
/** "฿292k" */
export const baht = (v: number) => (v >= 1e6 ? `฿${(v / 1e6).toFixed(1)}m` : `฿${Math.round(v / 1000)}k`);
/** Shared axis for every pay chart, so careers compare fairly page to page. */
export const PAY_MAX = Math.ceil((Math.max(...CAREERS.flatMap((c) => payRows(c).map((r) => ("hi" in r ? r.hi : 0)))) * 1.08) / 200000) * 200000;

type CampRow = (typeof camps)[number];
export const campsFor = (c: Career) => c.camps.map((n) => camps.find((x) => x.n === n)).filter(Boolean) as CampRow[];

/** One subject across all the careers a student picked. */
export interface SubjectNeed { name: string; must: string[]; pick: string[]; good: string[] }
export function subjectPlan(list: Career[]) {
  const m = new Map<string, SubjectNeed>();
  const get = (name: string) => m.get(name) ?? (m.set(name, { name, must: [], pick: [], good: [] }), m.get(name)!);
  for (const c of list) {
    c.subjects.must.forEach((s) => get(s).must.push(c.name));
    c.subjects.pick.forEach((s) => get(s).pick.push(c.name));
    c.subjects.good.forEach((s) => { const x = get(s); if (!x.must.includes(c.name) && !x.pick.includes(c.name)) x.good.push(c.name); });
  }
  const score = (x: SubjectNeed) => x.must.length * 3 + x.pick.length * 1.5 + x.good.length;
  const all = [...m.values()].sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
  const igcse = [...new Set(list.flatMap((c) => c.subjects.igcse))];
  return { all, igcse };
}
/** True when a profile subject (free text) is the same subject. */
export const hasSubject = (mine: string[], s: string) => mine.some((x) => x.toLowerCase().replace(/&/g, "and").includes(s.toLowerCase().replace(/&/g, "and").replace(/^an? /, "")));

const KIND: Record<string, TlKind> = { test: "test", read: "reading", comp: "activity", course: "activity", shadow: "activity", volunteer: "activity", project: "activity" };
/** Calendar year and month for "Year yr, month m", for a student in Year `yearNow` today. Past dates move to the next time that month comes round. */
export function actDate(a: Pick<Act, "yr" | "m">, yearNow: number, today: string) {
  const [cy, cm] = [Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1];
  const startOfThisYear = cm >= 8 ? cy : cy - 1; // calendar year the current school year began
  let y = startOfThisYear + (a.yr - yearNow) + (a.m < 8 ? 1 : 0);
  if (y * 12 + a.m < cy * 12 + cm) y = cm <= a.m ? cy : cy + 1;
  return { y, m: a.m };
}
/** Adds activity marks to a timeline (making one from the right template when there is none). Skips marks already there. */
export function addToTimeline(t: Timeline | undefined, acts: { title: string; k: string; yr: number; m: number; note?: string }[], opts: { yearNow: number; route: string; today: string }) {
  const base = t ?? buildTimeline(opts.route, opts.yearNow, opts.today);
  const yearNow = opts.yearNow || base.yearNow || 9;
  const have = new Set(base.events.map((e) => e.title));
  const add: TlEvent[] = acts.filter((a) => !have.has(a.title)).map((a) => ({ id: newId(), ...actDate(a, yearNow, opts.today), title: a.title, kind: KIND[a.k] ?? "other", note: a.note }));
  const events = [...base.events, ...add];
  const ys = events.map((e) => e.y);
  return { timeline: { ...base, events, start: Math.min(base.start, ...ys), end: Math.max(base.end, ...ys) }, added: add.length };
}
export const sortActs = <T extends { yr: number; m: number }>(a: T[]) => [...a].sort((x, y) => x.yr * 12 + (x.m + 4) % 12 - (y.yr * 12 + (y.m + 4) % 12));
export { monthKey };
export const CHECKED = data.checked;
export const NOTE = data.note;
/** True when "Year yr, month m" is already behind a student in Year `yearNow` today (so it is a "start now" item). */
export function actPassed(a: { yr: number; m: number }, yearNow: number, today: string) {
  if (!yearNow) return false;
  const [cy, cm] = [Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1];
  const y = (cm >= 8 ? cy : cy - 1) + (a.yr - yearNow) + (a.m < 8 ? 1 : 0);
  return y * 12 + a.m < cy * 12 + cm;
}

// ---- Career quiz: answers 0–4 per question → a score per interest → a match per career.
export const QUIZ = quiz;
type Dim = keyof typeof quiz.dims;
/** Average answer for each interest, from −2 (dislike) to 2 (love). Interests with no answer are left out. */
export function quizDims(a: (number | null)[]) {
  const sum: Record<string, number[]> = {};
  quiz.questions.forEach((q, i) => { const v = a[i]; if (v == null) return; q.d.forEach((d) => (sum[d] ??= []).push(v - 2)); });
  return Object.fromEntries(Object.entries(sum).map(([d, v]) => [d, v.reduce((x, y) => x + y, 0) / v.length])) as Partial<Record<Dim, number>>;
}
/** Every career with a 0–100 match and the interests that pushed it up most. */
export function quizMatches(a: (number | null)[]) {
  const s = quizDims(a);
  return CAREERS.map((c) => {
    const w = quiz.weights[c.id as keyof typeof quiz.weights] as Partial<Record<Dim, number>>;
    const parts = (Object.entries(w) as [Dim, number][]).map(([d, k]) => ({ d, k, v: k * (s[d] ?? 0) }));
    const total = parts.reduce((x, p) => x + p.k, 0);
    const pct = Math.round(50 + (50 * parts.reduce((x, p) => x + p.v, 0)) / (2 * total));
    const why = parts.filter((p) => (s[p.d] ?? 0) > 0.4).sort((x, y) => y.v - x.v).slice(0, 2).map((p) => quiz.dims[p.d]);
    return { c, pct, why };
  }).sort((x, y) => y.pct - x.pct);
}
export const quizStrengths = (a: (number | null)[]) => (Object.entries(quizDims(a)) as [Dim, number][]).filter(([, v]) => v >= 1).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([d]) => quiz.dims[d]);
