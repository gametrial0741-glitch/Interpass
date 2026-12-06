"use client";
import { useState } from "react";
import { daysBetween, fmtDate } from "@/lib/dates";
import { useToday } from "@/lib/store";
import { toThai } from "./ThaiTime";

export interface AdmTest {
  id: string; name: string; full: string; areas: string[]; what: string;
  sittings: { label: string; window: [string, string] | null; booking: string | null; results: string | null; note: string }[];
  unis: { uni: string; courses: string; sitting: string }[];
  src: { name: string; url: string }[];
}
const AREAS: [string, string][] = [["all", "All subjects"], ["maths", "Maths"], ["cs", "Computer Science"], ["econ", "Economics"], ["eng", "Engineering"], ["sci", "Sciences"], ["law", "Law"], ["med", "Medicine"]];

export function TestFinder({ tests, checked, entry, serverToday }: { tests: AdmTest[]; checked: string; entry: string; serverToday: string }) {
  const today = useToday(serverToday);
  const [area, setArea] = useState("all");
  const unis = [...new Set(tests.flatMap((t) => t.unis.flatMap((u) => u.uni.split(/, /))))].filter((u) => !/^Most /.test(u)).sort();
  const [uni, setUni] = useState("");
  const shown = tests.filter((t) => (area === "all" || t.areas.includes(area)) && (!uni || t.unis.some((u) => u.uni.split(/, /).includes(uni))));
  return (
    <div className="panel" id="tests">
      <div className="sec" style={{ margin: 0 }}>
        <h2>Admissions test finder</h2>
        <span className="note">UK admissions tests for {entry}. Checked against official sites on {fmtDate(checked)}.</span>
      </div>
      <div className="row" role="group" aria-label="Subject">{AREAS.map(([k, v]) => <button key={k} className="chip" aria-pressed={area === k} onClick={() => setArea(k)}>{v}</button>)}</div>
      <div className="form"><label>University<select value={uni} onChange={(e) => setUni(e.target.value)}><option value="">Any university</option>{unis.map((u) => <option key={u}>{u}</option>)}</select></label></div>
      {shown.length === 0 && <div className="empty">No test in this list matches. Your course may not need one: check the course page.</div>}
      <div className="tgrid">{shown.map((t) => (
        <div className="tcard" key={t.id}>
          <h3>{t.name}<small>{t.full}</small></h3>
          <p style={{ margin: 0 }}>{t.what}</p>
          {t.sittings.map((s) => {
            const b = s.booking ? daysBetween(today, s.booking.slice(0, 10)) : null;
            const th = s.booking ? toThai(s.booking, "Europe/London") : null;
            const over = s.window ? s.window[1] < today : false;
            if (over) return <div className="tsit" key={s.label}><span><b>{s.label}</b><span className="note"> · finished {fmtDate(s.window![1])}{s.results && s.results >= today ? `, results ${fmtDate(s.results)}` : ""}</span></span></div>;
            return (
              <div className="tsit" key={s.label}>
                <b>{s.label}</b>
                {s.window && <span>Test dates: {fmtDate(s.window[0])} – {fmtDate(s.window[1])}</span>}
                {s.booking && th && <span>Book by: {fmtDate(s.booking.slice(0, 10))}{s.booking.endsWith("18:00") ? `, 18:00 UK (${th.time} on ${fmtDate(th.date)} in Thailand)` : ""}
                  {b != null && b >= 0 && <span className="left"> · {b === 0 ? "today" : `${b} days left`}</span>}
                  {b != null && b < 0 && <span className="note"> · closed</span>}</span>}
                {s.results && <span>Results: {fmtDate(s.results)}</span>}
                {s.note && <span className="note">{s.note}</span>}
              </div>
            );
          })}
          <b style={{ fontSize: 15 }}>Who asks for it</b>
          <ul className="tunis">{t.unis.map((u) => <li key={u.uni}><b>{u.uni}:</b> {u.courses} <span className="note">({u.sitting})</span></li>)}</ul>
          <p className="srcs">Sources: {t.src.map((s, i) => <span key={s.url}>{i > 0 && " · "}<a href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a></span>)}</p>
        </div>
      ))}</div>
      <p className="note" style={{ margin: 0 }}>Requirements change each year. Always confirm on the course page before you book.</p>
    </div>
  );
}
