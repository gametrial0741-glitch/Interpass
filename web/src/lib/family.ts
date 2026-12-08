"use client";
// Sharing a student's plan with parents, without a server: the plan travels inside the link itself
// (after the #, which browsers never send to a server). Parents' notes come back the same way.
import { useSyncExternalStore } from "react";
import type { ChildProfile, ParentNote, TlEvent, TlKind, TlView, ToolsState } from "./store";
import { KIND, PALETTE } from "./timeline";
import { careerById, QUIZ, quizMatches } from "./careers";

/** A read-only copy of one student's plan, as sent to a parent. */
export interface PlanSnap {
  v: 1; id: string; name: string; year: string; cur: string; at: string; // at = day it was shared
  tl?: { title: string; start: number; end: number; events: TlEvent[]; goals: Record<string, string>; kinds?: TlView["kinds"] };
  careers: string[];
  quiz?: [string, number][];        // top matches: career id, % match
  apps?: { name: string; due: string; done: number }[];
}
/** Notes a parent sends back. n = one per block: r = reaction emoji, t = comment. */
export interface NotesBack { v: 1; id: string; from: string; at: string; msg?: string; n: { e: string; title: string; r?: string; t?: string }[] }

export const REACTIONS = ["👍", "❤️", "💪", "❓"] as const;
const MAX_BYTES = 200_000;

// ---------- encoding ----------
const b64u = (u8: Uint8Array) => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
async function run(u8: Uint8Array, t: CompressionStream | DecompressionStream) {
  const reader = new Blob([u8 as BlobPart]).stream().pipeThrough(t).getReader();
  const parts: Uint8Array[] = []; let n = 0;
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    n += value.length; if (n > MAX_BYTES) { await reader.cancel(); throw new Error("too big"); }
    parts.push(value);
  }
  const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
/** Object → short text for a link. "z" = compressed, "j" = plain (older browsers). */
export async function pack(o: unknown) {
  const raw = new TextEncoder().encode(JSON.stringify(o));
  if (typeof CompressionStream !== "undefined") { try { return "z" + b64u(await run(raw, new CompressionStream("deflate-raw"))); } catch { /* fall through */ } }
  return "j" + b64u(raw);
}
export async function unpack(s: string): Promise<unknown> {
  const body = unb64u(s.slice(1));
  const raw = s[0] === "z" ? await run(body, new DecompressionStream("deflate-raw")) : body;
  if (raw.length > MAX_BYTES) throw new Error("too big");
  return JSON.parse(new TextDecoder().decode(raw));
}

// ---------- checking what came in a link (anyone can make a link, so trust nothing) ----------
type R = Record<string, unknown>;
const obj = (v: unknown): R => (v && typeof v === "object" && !Array.isArray(v) ? (v as R) : {});
const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
const int = (v: unknown, lo: number, hi: number) => (typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi ? v : undefined);
const day = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");
const arr = (v: unknown, n: number) => (Array.isArray(v) ? v.slice(0, n) : []);
const opt = <T,>(v: T | undefined | "") => (v === undefined || v === "" ? undefined : v);

function cleanEvent(v: unknown): TlEvent | null {
  const e = obj(v), y = int(e.y, 2000, 2100), m = int(e.m, 0, 11), kind = e.kind as TlKind, title = str(e.title, 80), id = str(e.id, 40);
  if (y === undefined || m === undefined || !title || !id || !(kind in KIND)) return null;
  return { id, y, m, title, kind, note: opt(str(e.note, 300)), done: e.done === true || undefined, len: int(e.len, 2, 12), day: int(e.day, 1, 31),
    color: typeof e.color === "string" && e.color in PALETTE ? e.color : undefined, icon: opt(str(e.icon, 8)), ref: opt(str(e.ref, 60)) };
}
export function cleanSnap(v: unknown): PlanSnap | null {
  const o = obj(v), id = str(o.id, 40), name = str(o.name, 30), at = day(o.at);
  if (o.v !== 1 || !id || !name || !at) return null;
  const t = o.tl ? obj(o.tl) : null;
  const tl = t && int(t.start, 2000, 2100) !== undefined ? (() => {
    const start = int(t.start, 2000, 2100)!, end = Math.max(start, Math.min(start + 10, int(t.end, 2000, 2100) ?? start));
    const kinds: TlView["kinds"] = {};
    for (const [k, x] of Object.entries(obj(t.kinds))) if (k in KIND) { const a = obj(x); kinds[k as TlKind] = { name: opt(str(a.name, 30)), color: typeof a.color === "string" && a.color in PALETTE ? a.color : undefined }; }
    const goals: Record<string, string> = {};
    for (const [k, g] of Object.entries(obj(t.goals))) if (/^\d{4}$/.test(k) && str(g, 60)) goals[k] = str(g, 60);
    return { title: str(t.title, 50) || "My plan", start, end, events: arr(t.events, 400).map(cleanEvent).filter((e): e is TlEvent => !!e), goals, kinds };
  })() : undefined;
  return {
    v: 1, id, name, at, year: str(o.year, 20), cur: str(o.cur, 30), tl,
    careers: arr(o.careers, 20).filter((c): c is string => typeof c === "string" && !!careerById(c)),
    quiz: arr(o.quiz, 3).map((x) => arr(x, 2)).filter((x) => typeof x[0] === "string" && careerById(x[0]) && int(x[1], 0, 100) !== undefined) as [string, number][],
    apps: arr(o.apps, 30).map(obj).map((a) => ({ name: str(a.name, 80), due: day(a.due), done: int(a.done, 0, 99) ?? 0 })).filter((a) => a.name && a.due),
  };
}
export function cleanNotes(v: unknown): NotesBack | null {
  const o = obj(v), id = str(o.id, 40), from = str(o.from, 30), at = day(o.at);
  if (o.v !== 1 || !id || !at) return null;
  const n = arr(o.n, 200).map(obj).map((x) => ({ e: str(x.e, 40), title: str(x.title, 80), r: (REACTIONS as readonly string[]).includes(x.r as string) ? (x.r as string) : undefined, t: opt(str(x.t, 300)) }))
    .filter((x) => x.e && (x.r || x.t));
  const msg = opt(str(o.msg, 500));
  return n.length || msg ? { v: 1, id, from: from || "Your parent", at, msg, n } : null;
}

// ---------- the student's side ----------
export interface ShareOpts { timeline: boolean; notes: boolean; careers: boolean; apps: boolean }
export function makeSnap(kid: ChildProfile, t: ToolsState, o: ShareOpts, today: string): PlanSnap {
  const tl = t.timeline;
  const a = t.quiz?.a, quizDone = !!a && a.filter((x) => x != null).length === QUIZ.questions.length;
  return {
    v: 1, id: kid.id, name: kid.name, year: kid.year, cur: kid.curriculum, at: today,
    tl: o.timeline && tl ? { title: tl.title, start: tl.start, end: tl.end, goals: tl.goals, kinds: tl.view?.kinds,
      events: tl.events.map((e) => ({ ...e, note: o.notes && e.note ? e.note.slice(0, 160) : undefined })) } : undefined,
    careers: o.careers ? t.careers ?? [] : [],
    quiz: o.careers && quizDone ? quizMatches(a!).slice(0, 3).map((x) => [x.c.id, x.pct] as [string, number]) : undefined,
    apps: o.apps ? (t.apps ?? []).filter((x) => x.due >= today).map((x) => ({ name: x.name, due: x.due, done: x.done.length })) : undefined,
  };
}
/** Notes from a parent → entries for the student's page. */
export const toParentNotes = (b: NotesBack): ParentNote[] => [
  ...(b.msg ? [{ id: `${b.at}:${b.from}:msg`, from: b.from, at: b.at, t: b.msg }] : []),
  ...b.n.map((x) => ({ id: `${b.at}:${b.from}:${x.e}`, from: b.from, at: b.at, ev: x.e, title: x.title, r: x.r, t: x.t })),
];

/** The site's address, also inside the preview where pages live under a sub-path. */
export function siteBase() {
  const nx = (globalThis as { __ipNx?: string }).__ipNx;
  return location.origin + (nx ? nx.replace(/nx\/$/, "") : "/");
}

// ---------- the parent's side: plans received, kept on this device ----------
export interface ParentPlanEntry { snap: PlanSnap; got: string; notes: Record<string, { r?: string; t?: string }>; msg?: string; sent?: string }
export interface ParentState { me: string; plans: Record<string, ParentPlanEntry> }
const PKEY = "ip-parent-v1";
const PEMPTY: ParentState = { me: "", plans: {} };
let pcache: ParentState | null = null;
const psubs = new Set<() => void>();
function pload(): ParentState {
  if (pcache) return pcache;
  try { pcache = { ...PEMPTY, ...JSON.parse(localStorage.getItem(PKEY) || "{}") }; } catch { pcache = PEMPTY; }
  return pcache!;
}
function psave(next: ParentState) {
  pcache = next;
  try { localStorage.setItem(PKEY, JSON.stringify(next)); } catch { /* private mode */ }
  psubs.forEach((f) => f());
}
const psub = (f: () => void) => { psubs.add(f); return () => { psubs.delete(f); }; };
export const useParentState = () => useSyncExternalStore(psub, pload, () => PEMPTY);
/** Saves a plan that just arrived. Notes already written for it are kept. */
export function receivePlan(snap: PlanSnap, today: string) {
  const s = pload(), old = s.plans[snap.id] as ParentPlanEntry | undefined;
  psave({ ...s, plans: { ...s.plans, [snap.id]: { ...(old ?? { notes: {} }), snap, got: today } } });
}
export const setParentName = (me: string) => psave({ ...pload(), me });
export function updatePlan(id: string, f: (p: ParentPlanEntry) => ParentPlanEntry) {
  const s = pload(); if (!s.plans[id]) return;
  psave({ ...s, plans: { ...s.plans, [id]: f(s.plans[id]) } });
}
export function forgetPlan(id: string) { const s = pload(); const plans = { ...s.plans }; delete plans[id]; psave({ ...s, plans }); }
