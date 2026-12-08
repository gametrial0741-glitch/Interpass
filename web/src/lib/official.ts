// Official dates that can be added to a student's timeline: admissions test sittings and the dates calendar.
// Each has a stable ref so a block added from it can be checked later against the latest data.
import adm from "../../../data/admissions-tests.json";
import events from "../../../data/events.json";
import { CAREERS } from "./careers";
import type { ChildProfile, TlEvent, TlKind, Timeline } from "./store";
import { buildTimeline, yearFromProfile } from "./timeline";
import { newId } from "./week";

export interface OffDate {
  ref: string; date: string; end?: string; title: string; kind: TlKind; note: string;
  src: string; url?: string; tags: string[]; cycle: boolean; // cycle = only for students applying in this admissions round
}
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const fmtDay = (iso: string) => `${Number(iso.slice(8, 10))} ${MON[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
/** University entry year these dates are for ("2027 entry (applying now)" → 2027). */
export const CYCLE = Number(adm.entry.match(/\d{4}/)?.[0]) || 0;

const kindOf = (t: string): TlKind => (/exam|results/i.test(t) ? "exam" : /SAT|test day/i.test(t) ? "test" : /UCAS|deadline|closes|opens|Extra|apply/i.test(t) ? "apply" : "other");

export function officialDates(): OffDate[] {
  const out: OffDate[] = [];
  for (const t of adm.tests) {
    const src = t.src[0];
    t.sittings.forEach((s, i) => {
      if (s.booking) out.push({ ref: `adm:${t.id}:${i}:book`, date: s.booking.slice(0, 10), title: `Book ${t.name}${t.sittings.length > 1 ? ` (${s.label})` : ""}`, kind: "test", note: `Booking closes ${fmtDay(s.booking.slice(0, 10))}${s.booking.includes("T") ? ` at ${s.booking.slice(11, 16)} UK time` : ""}.${s.note ? ` ${s.note}.` : ""}`, src: src.name, url: src.url, tags: [`test:${t.id}`, "uk"], cycle: true });
      if (s.window) out.push({ ref: `adm:${t.id}:${i}:sit`, date: s.window[0], end: s.window[1], title: `${t.name}: ${s.label}`, kind: "test", note: `Test window ${fmtDay(s.window[0])} to ${fmtDay(s.window[1])}.${s.note ? ` ${s.note}.` : ""}`, src: src.name, url: src.url, tags: [`test:${t.id}`, "uk"], cycle: true });
      if (s.results) out.push({ ref: `adm:${t.id}:${i}:res`, date: s.results, title: `${t.name} results (${s.label})`, kind: "test", note: `Results on ${fmtDay(s.results)}.`, src: src.name, url: src.url, tags: [`test:${t.id}`, "uk"], cycle: true });
    });
  }
  for (const e of events) {
    out.push({ ref: `ev:${e.id}`, date: e.date, title: e.title, kind: kindOf(e.title), note: `${fmtDay(e.date)}.${e.note ? ` ${e.note}.` : ""}`, src: "InterPass dates calendar", tags: [e.tag], cycle: !/^SAT/.test(e.title) });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** University entry year for a student in Year `yearNow` on `today`. */
export function entryYear(yearNow: number, today: string) {
  const cy = Number(today.slice(0, 4)), cm = Number(today.slice(5, 7)) - 1;
  return (cm >= 8 ? cy + 1 : cy) + (13 - yearNow);
}

const COURSE_TESTS: [RegExp, string[]][] = [[/medic|dent/i, ["ucat"]], [/law/i, ["lnat"]], [/engineer|physics|natural sci|vet/i, ["esat"]], [/comput|math|econ/i, ["tmua"]]];
/** Which dates suit this student, and why. */
export function relevance(d: OffDate, o: { kid: ChildProfile | null; careers: string[]; ib: boolean; yearNow: number; today: string }) {
  const tests = new Set<string>([...o.careers.flatMap((id) => CAREERS.find((c) => c.id === id)?.tests ?? []), ...COURSE_TESTS.filter(([re]) => re.test(o.kid?.course ?? "")).flatMap(([, t]) => t)]);
  const countries = o.kid?.countries ?? [];
  const entry = Number(o.kid?.entry) || (o.yearNow ? entryYear(o.yearNow, o.today) : 0);
  const testId = d.tags.find((t) => t.startsWith("test:"))?.slice(5);
  const alevel = /A Level|A-Level/i.test(d.title), alevelKid = /A.?Level|IGCSE|Cambridge/i.test(o.kid?.curriculum ?? "") && !o.ib;
  const fits = testId ? tests.has(testId) : d.tags.includes("ib") ? o.ib : alevel ? alevelKid && countries.includes("uk") : d.tags.some((t) => countries.includes(t));
  const inCycle = !d.cycle || entry === CYCLE;
  const why = testId ? (tests.has(testId) ? "for your careers or course" : "") : d.tags.includes("ib") ? (o.ib ? "IB" : "") : d.tags.filter((t) => countries.includes(t)).map((t) => t.toUpperCase()).join(", ");
  return { fits, inCycle, suggest: fits && inCycle, why, entry };
}

/** A timeline block for an official date. Blocks keep the ref so changes can be spotted later. */
export function toBlock(d: OffDate): TlEvent {
  const m = Number(d.date.slice(5, 7)) - 1, y = Number(d.date.slice(0, 4));
  const len = d.end ? Math.min(12 - m, (Number(d.end.slice(0, 4)) - y) * 12 + Number(d.end.slice(5, 7)) - 1 - m + 1) : 1;
  return { id: newId(), y, m, day: Number(d.date.slice(8, 10)), title: d.title, kind: d.kind, note: `${d.note} Source: ${d.src}.`, ref: d.ref, ...(len > 1 ? { len } : {}) };
}
/** Saved blocks whose official date has moved since they were added. */
export function changed(t: Timeline | undefined, all: OffDate[]) {
  return (t?.events ?? []).flatMap((e) => {
    if (!e.ref) return [];
    const d = all.find((x) => x.ref === e.ref); if (!d) return [];
    const b = toBlock(d);
    return b.y !== e.y || b.m !== e.m || b.day !== e.day ? [{ e, d }] : [];
  });
}
export const studentYear = (kid: ChildProfile | null, t?: Timeline) => yearFromProfile(kid?.year) || t?.yearNow || 0;

/** Adds blocks to a timeline (making one from the profile's route when there is none), skipping refs already there. */
export function withBlocks(t: Timeline | undefined, blocks: TlEvent[], o: { kid: ChildProfile | null; today: string }) {
  const route = /IB/.test(o.kid?.curriculum ?? "") ? "ib" : /AP/.test(o.kid?.curriculum ?? "") ? "us" : "igcse-alevel";
  const base = t ?? buildTimeline(route, studentYear(o.kid) || 12, o.today);
  const have = new Set(base.events.map((e) => e.ref).filter(Boolean));
  const add = blocks.filter((b) => !b.ref || !have.has(b.ref));
  const events = [...base.events, ...add], ys = events.map((e) => e.y);
  return { timeline: { ...base, events, start: Math.min(base.start, ...ys), end: Math.max(base.end, ...ys) }, added: add.length };
}
