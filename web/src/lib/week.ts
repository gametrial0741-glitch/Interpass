// Pure helpers for the My week board (client-safe).
import type { Task, ToolsState } from "./store";
import { weekStart } from "./dates";

export const addDays = (iso: string, n: number) => { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/** Monday..Sunday of the week containing `iso`. */
export const weekDays = (iso: string) => { const m = weekStart(iso); return Array.from({ length: 7 }, (_, i) => addDays(m, i)); };
/** Days in a row ending today (or yesterday, so a streak isn't "lost" before today's turn). */
export function streak(has: (d: string) => boolean, today: string) {
  let d = has(today) ? today : addDays(today, -1), n = 0;
  while (has(d)) { n++; d = addDays(d, -1); }
  return n;
}
export const PRI: Record<Task["pri"], string> = { h: "High", m: "Medium", l: "Low", n: "None" };
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const ord = (t: Task) => (t.time || "99:99") + "hmln".indexOf(t.pri);
export const byTime = (a: Task, b: Task) => ord(a).localeCompare(ord(b));

/** Spread a week's revision items over the days left in that week (today onwards), skipping ones already added. */
export function planToTasks(items: string[], days: string[], today: string, existing: Task[]): Task[] {
  const left = days.filter((d) => d >= today);
  if (!left.length) return [];
  const have = new Set(existing.filter((t) => t.kind === "rev" && days.includes(t.date)).map((t) => t.title));
  const todo = items.filter((x) => !have.has(x));
  return todo.map((title, i) => ({ id: newId() + i, title, date: left[Math.floor((i * left.length) / todo.length)], pri: "m", done: false, kind: "rev", ref: title.replace(/ · past papers$/, "") }));
}

/** This week's numbers for one child. */
export function weekStats(tools: ToolsState, today: string) {
  const days = weekDays(today), tasks = (tools.tasks ?? []).filter((t) => days.includes(t.date));
  const other = tasks.filter((t) => t.kind !== "rev"), rev = tasks.filter((t) => t.kind === "rev" && t.done).length;
  const goal = tools.goal ?? 5, daily = tools.daily ?? {};
  const soFar = days.filter((d) => d <= today);
  const q = soFar.filter((d) => daily[d] != null).length;
  const rows = [
    { name: "Tasks", done: other.filter((t) => t.done).length, of: other.length },
    { name: "Revision", done: Math.min(rev, goal), of: goal },
    { name: "Question of the day", done: q, of: soFar.length },
  ];
  const done = rows.reduce((s, r) => s + r.done, 0), of = rows.reduce((s, r) => s + r.of, 0);
  return { days, tasks, rows, done, of, pct: of ? Math.round((done / of) * 100) : 0, rev, goal };
}
