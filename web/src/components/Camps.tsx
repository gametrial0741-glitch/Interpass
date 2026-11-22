"use client";
import { useState } from "react";
import type { Camp, Country } from "@/lib/types";

const AGES: [number, string][] = [[0, "All ages"], [12, "10–12"], [15, "13–15"], [18, "16–18"]];
const BUDGETS: [number, string][] = [[0, "Any budget"], [100000, "Up to ฿100,000"], [150000, "Up to ฿150,000"]];
const baht = (n: number) => "฿" + Math.round(n).toLocaleString("en-US");
const ageText = (c: Camp) => c.ag || (c.a ? (c.a[0] ? `${c.a[0]}–${c.a[1]}` : `Up to ${c.a[1]}`) : "–");

/** Summer camps from institutions' official pages (brief §13.3). Filters match the prototype. */
export function Camps({ camps, countries }: { camps: Camp[]; countries: Record<Country, string> }) {
  const [k, setK] = useState<Country | "all">("all");
  const [age, setAge] = useState(0);
  const [bud, setBud] = useState(0);
  const xs = camps.filter((c) => (k === "all" || c.k === k) && (!age || !c.a || (c.a[0] <= age && c.a[1] >= age - 2)) && (!bud || (c.p != null && c.p <= bud)));
  const chip = <T,>(cur: T, v: T, label: string, set: (v: T) => void) => <button key={String(v)} className="chip" aria-pressed={cur === v} onClick={() => set(v)}>{label}</button>;
  return (
    <>
      <div className="filters">
        <div className="row"><span className="l">Country</span>{chip(k, "all" as Country | "all", "All", setK)}
          {(Object.keys(countries) as Country[]).filter((x) => x !== "glo").map((x) => chip(k, x as Country | "all", countries[x], setK))}</div>
        <div className="row"><span className="l">Age</span>{AGES.map(([v, l]) => chip(age, v, l, setAge))}</div>
        <div className="row"><span className="l">Budget</span>{BUDGETS.map(([v, l]) => chip(bud, v, l, setBud))}</div>
      </div>
      <div className="grid">
        {xs.length ? xs.map((c) => (
          <div className="card" key={c.url + c.n}>
            <span className="tags"><span className="tag">{c.th}</span><span className="ctry">{countries[c.k]}{c.city !== c.fmt ? " · " + c.city : ""} · {c.fmt}</span></span>
            <h3>{c.n}</h3><p style={{ marginTop: -6 }}>{c.org}</p>
            <dl className="cdl">
              <dt>Age</dt><dd>{ageText(c)}</dd><dt>Dates</dt><dd>{c.when}</dd><dt>Length</dt><dd>{c.len}</dd>
              <dt>Cost</dt><dd>{c.fee}{c.p ? <> <span className="note">≈ {baht(c.p)}</span></> : null}</dd>
            </dl>
            <p className="note">{c.st}{c.note ? " · " + c.note : ""}</p>
            <span className="meta"><a className="lnk" href={c.url} target="_blank" rel="noopener">Official page ↗</a></span>
          </div>
        )) : <div className="empty">No programmes match these filters. Try a wider budget or age range (programmes without a listed price are hidden when filtering by budget).</div>}
      </div>
    </>
  );
}
