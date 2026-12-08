// Plan-to-university timeline: templates and helpers. A template is a starting point; every mark can be changed.
import type { TlEvent, TlKind, Timeline, TlView } from "./store";
import { newId } from "./week";

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const KIND: Record<TlKind, { name: string; c: string }> = {
  school: { name: "School year", c: "var(--ink)" },
  exam: { name: "Exam", c: "var(--c4)" },
  apply: { name: "Application", c: "var(--c1)" },
  test: { name: "English / admissions test", c: "var(--c5)" },
  activity: { name: "Summer · course · competition", c: "var(--c2)" },
  reading: { name: "Reading", c: "var(--c3)" },
  other: { name: "Other", c: "var(--soft)" },
};

/** [years after the calendar year Year 9 starts, month, title, kind, months long] */
type Row = [number, number, string, TlKind, number?];
type Tpl = { name: string; title: string; rows: Row[]; goals: Record<number, string> };
const school = (k: number, label = `Year ${k}`): Row => [k - 9, 8, label, "school"];
const summers = (from: number, to: number): Row[] => Array.from({ length: to - from + 1 }, (_, i) => [from + i, 6, "Summer", "activity", 2]);

export const TEMPLATES: Record<string, Tpl> = {
  "igcse-alevel": {
    name: "IGCSE → A-Level → UK", title: "Planning – IGCSE",
    rows: [
      school(9), school(10), school(11), school(12), school(13), ...summers(0, 4),
      [0, 9, "Short course", "activity"],
      [1, 0, "Confirm IGCSE subjects", "other"], [1, 0, "Competition", "activity"], [1, 9, "Short course", "activity"], [1, 11, "Past papers", "exam"],
      [2, 4, "Early exams: Maths, Biology", "exam"], [2, 10, "Early exams: Chemistry, Physics", "exam"], [2, 11, "Short course", "activity"],
      [3, 0, "Confirm A-Level subjects", "other"], [3, 4, "IGCSE exams (all subjects)", "exam", 2], [3, 11, "IELTS", "test"],
      [4, 0, "Admissions & interview preparation", "apply", 3], [4, 9, "Submit UCAS", "apply"], [4, 11, "Interview", "apply"],
      [5, 0, "Get offers", "apply"], [5, 2, "Mock exams", "exam"], [5, 4, "A-Level exams", "exam", 2], [5, 6, "Get ready to go", "other", 2], [5, 8, "University starts", "apply"],
    ],
    goals: { 0: "Reading 1 · Short course", 1: "Reading 2 · Short course", 2: "Reading 3 · Short course", 3: "Subject-specific short course" },
  },
  "ib": {
    name: "IGCSE or MYP → IB Diploma", title: "Planning – IB Diploma",
    rows: [
      school(9), school(10), school(11), school(12, "IB Year 1"), school(13, "IB Year 2"), ...summers(0, 4),
      [0, 9, "Short course", "activity"], [1, 0, "Competition", "activity"], [1, 9, "Short course", "activity"],
      [2, 10, "Mock exams", "exam"], [3, 0, "Choose IB subjects (3 HL, 3 SL)", "other"], [3, 4, "IGCSE / MYP exams", "exam"], [3, 11, "IELTS", "test"],
      [4, 0, "Extended Essay topic", "other", 2], [4, 3, "Internal assessments", "exam", 2], [4, 9, "Submit UCAS", "apply"], [4, 11, "Interview", "apply"],
      [5, 0, "Get offers", "apply"], [5, 2, "Mock exams", "exam"], [5, 4, "IB exams", "exam", 2], [5, 6, "IB results", "exam"], [5, 8, "University starts", "apply"],
    ],
    goals: { 0: "Reading 1 · Short course", 1: "Reading 2 · Short course", 2: "Reading 3", 3: "Subject-specific short course" },
  },
  "us": {
    name: "AP / US universities", title: "Planning – US",
    rows: [
      school(9, "Grade 8 / Y9"), school(10, "Grade 9 / Y10"), school(11, "Grade 10 / Y11"), school(12, "Grade 11 / Y12"), school(13, "Grade 12 / Y13"), ...summers(0, 4),
      [1, 9, "Short course", "activity"], [2, 4, "First AP exam", "exam"], [3, 9, "PSAT / SAT practice", "test"], [3, 11, "IELTS or TOEFL", "test"],
      [4, 2, "SAT", "test"], [4, 4, "AP exams", "exam", 1], [4, 7, "Common App opens", "apply"], [4, 10, "Early Decision / Early Action", "apply", 1],
      [5, 0, "Regular Decision deadlines", "apply"], [5, 3, "Decisions arrive", "apply"], [5, 4, "Choose a university · AP exams", "apply"], [5, 7, "University starts", "apply"],
    ],
    goals: { 0: "Reading · Activities", 1: "Reading · Competitions", 2: "Reading · Leadership", 3: "Summer programme" },
  },
  blank: { name: "Blank", title: "My plan", rows: [], goals: {} },
};

/** "G8 / Y9" → 9 */
export const yearFromProfile = (s?: string) => Number(s?.match(/Y(\d+)/)?.[1]) || 0;

/** Builds a timeline for a student in Year `yearNow` today. */
export function buildTimeline(route: string, yearNow: number, today: string): Timeline {
  const t = TEMPLATES[route] ?? TEMPLATES.blank;
  const [cy, cm] = [Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1];
  const y9 = (cm >= 8 ? cy : cy - 1) - (yearNow - 9); // calendar year Year 9 starts
  const start = cy, end = Math.max(cy + 1, y9 + 5);
  const events: TlEvent[] = t.rows.map(([o, m, title, kind, len]) => ({ id: newId(), y: y9 + o, m, title, kind, ...(len && len > 1 ? { len } : {}) }))
    .filter((e) => e.y >= start && e.y <= end);
  const goals: Record<string, string> = {};
  for (const [o, g] of Object.entries(t.goals)) if (y9 + Number(o) >= start) goals[y9 + Number(o)] = g;
  return { title: t.title, route, yearNow, start, end, events, goals };
}

export const monthKey = (e: { y: number; m: number }) => e.y * 12 + e.m;
export const isPast = (e: { y: number; m: number }, today: string) => monthKey(e) < Number(today.slice(0, 4)) * 12 + Number(today.slice(5, 7)) - 1;
/** Marks coming up in the next `months` months (this month included), soonest first. */
export function upcoming(t: Timeline | undefined, today: string, months = 2) {
  const now = Number(today.slice(0, 4)) * 12 + Number(today.slice(5, 7)) - 1;
  return (t?.events ?? []).filter((e) => e.kind !== "school" && !e.done && monthKey(e) >= now && monthKey(e) < now + months).sort((a, b) => monthKey(a) - monthKey(b));
}

/** Block colours. Text on blocks always uses the ink colour, so every choice stays readable in light and dark. */
export const PALETTE: Record<string, { name: string; c: string }> = {
  blue: { name: "Blue", c: "var(--c1)" }, amber: { name: "Amber", c: "var(--c2)" }, teal: { name: "Teal", c: "var(--c3)" },
  coral: { name: "Coral", c: "var(--c4)" }, violet: { name: "Violet", c: "var(--c5)" }, pink: { name: "Pink", c: "var(--c6)" },
  green: { name: "Green", c: "var(--ok)" }, slate: { name: "Slate", c: "var(--soft)" },
};
export const ICONS = ["📝", "🎓", "📚", "🏆", "🧪", "💡", "🎯", "✈️", "🌍", "🎨", "💻", "🩺", "⚽", "🎵", "⭐", "🗓️"];
/** A type's name and colour after the student's own changes. */
export function kindLook(v: TlView | undefined, k: TlKind) {
  const o = v?.kinds?.[k];
  return { name: o?.name || KIND[k].name, c: o?.color ? PALETTE[o.color]?.c ?? KIND[k].c : KIND[k].c };
}
export const blockColor = (v: TlView | undefined, e: TlEvent) => (e.color && PALETTE[e.color] ? PALETTE[e.color].c : kindLook(v, e.kind).c);
export const evLen = (e: { m: number; len?: number }) => Math.max(1, Math.min(12 - e.m, e.len ?? 1));
/** Stacks blocks into lanes so none overlap. School-year marks are left out (they sit on their own strip). */
export function lanes(evs: TlEvent[]) {
  const ends: number[] = [], lv: Record<string, number> = {};
  for (const e of [...evs].sort((a, b) => a.m - b.m || evLen(b) - evLen(a))) {
    let l = 0; while (ends[l] !== undefined && ends[l] > e.m) l++;
    ends[l] = e.m + evLen(e); lv[e.id] = l;
  }
  return { lv, n: Math.max(1, ends.length) };
}
