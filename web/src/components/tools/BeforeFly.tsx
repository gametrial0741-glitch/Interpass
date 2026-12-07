"use client";
import { useState } from "react";
import { daysBetween, fmtDate } from "@/lib/dates";
import { CountUp } from "@/lib/motion";
import { activeProfile, burst, useToday, useUserState } from "@/lib/store";
import { CTRY } from "@/lib/taxonomy";
import { addDays } from "@/lib/week";
import { CalButton } from "../CalButton";
import { DeadlineRing } from "../DeadlineRing";

export interface FlyData {
  checked: string; note: string;
  phases: { id: string; label: string; weeks: number }[];
  items: { id: string; phase: string; text: string; buy?: boolean; only?: string[]; src?: { name: string; url: string } }[];
}
const KS = ["uk", "us", "au", "nz", "sg", "cn"];

/** Pre-departure checklist, grouped by how long before the flight, for the active child. */
export function BeforeFly({ data, serverToday }: { data: FlyData; serverToday: string }) {
  const today = useToday(serverToday);
  const { state, setTool } = useUserState();
  const prof = activeProfile(state);
  const v = state.tools.fly ?? { k: prof?.countries.find((k) => KS.includes(k)) ?? "uk", date: "", done: [] };
  const set = (p: Partial<typeof v>) => setTool("fly", { ...v, ...p });
  const [buyOnly, setBuyOnly] = useState(false);
  const items = data.items.filter((x) => !x.only || x.only.includes(v.k));
  const shown = items.filter((x) => !buyOnly || x.buy);
  const done = items.filter((x) => v.done.includes(x.id)).length;
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;
  const by = (weeks: number) => (v.date ? addDays(v.date, -weeks * 7) : "");
  const tick = (id: string, el: HTMLElement | null) => {
    const on = v.done.includes(id);
    const next = on ? v.done.filter((x) => x !== id) : [...v.done, id];
    set({ done: next });
    if (!on && items.every((x) => next.includes(x.id))) burst(el, 24);
  };
  const cal = v.date ? data.phases.filter((p) => by(p.weeks) >= today).map((p) => ({
    uid: `fly-${p.id}`, date: by(p.weeks), title: `${prof?.name ? prof.name + ": " : ""}Before you fly · ${p.label}`,
    desc: items.filter((x) => x.phase === p.id).map((x) => "- " + x.text).join("\n"),
  })) : [];
  return (
    <div className="panel" id="fly" style={{ position: "relative" }}>
      <h2>Before you fly</h2>
      <p className="note">{data.note}</p>
      <div className="row" role="group" aria-label="Country">{KS.map((k) => <button key={k} className="chip" aria-pressed={v.k === k} onClick={() => set({ k })}>{CTRY[k as keyof typeof CTRY] ?? k}</button>)}</div>
      <div className="form">
        <label>Flight date<input type="date" value={v.date} onChange={(e) => set({ date: e.target.value })} /></label>
        <label>Show<select value={buyOnly ? "buy" : "all"} onChange={(e) => setBuyOnly(e.target.value === "buy")}><option value="all">Everything</option><option value="buy">Things to buy</option></select></label>
      </div>
      <div className="row" style={{ alignItems: "baseline", gap: 14 }} role="status">
        <span className="big"><CountUp value={pct} format={(n) => `${Math.round(n)}%`} /></span>
        <span className="note">{done} of {items.length} done{v.date ? ` · flight ${fmtDate(v.date)} (${Math.max(0, daysBetween(today, v.date))} days)` : " · add the flight date to see when each step is due"}</span>
      </div>
      <div className="bar"><i style={{ width: `${pct}%` }} /></div>
      {cal.length > 0 && <div><CalButton items={cal} name="InterPass: before you fly" label="Add the checklist dates to my calendar" /></div>}
      {data.phases.map((p) => {
        const xs = shown.filter((x) => x.phase === p.id);
        if (!xs.length) return null;
        const d = p.weeks ? by(p.weeks) : v.date;
        return (
          <div className="flyphase" key={p.id}>
            <div className="mwch">
              <span className="row" style={{ gap: 10, flexWrap: "nowrap" }}>
                {d && p.weeks > 0 && <DeadlineRing days={daysBetween(today, d)} size={40} span={30} />}
                <span><h3>{p.label}</h3>{d && <span className="note">{p.weeks ? `By ${fmtDate(d)}` : `From ${fmtDate(d)}`}</span>}</span>
              </span>
              <span className="note">{xs.filter((x) => v.done.includes(x.id)).length}/{xs.length}</span>
            </div>
            {xs.map((x) => {
              const on = v.done.includes(x.id);
              return (
                <div className={`task${on ? " done" : ""}`} key={x.id}>
                  <button className="tick" aria-pressed={on} aria-label={`${on ? "Untick" : "Tick"}: ${x.text}`} onClick={(e) => tick(x.id, e.currentTarget.closest("#fly"))}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" /></svg>
                  </button>
                  <span className="ttitle">{x.text}
                    {(x.buy || x.src) && <small>{x.buy && <span className="tobuy">To buy</span>}{x.src && <a href={x.src.url} target="_blank" rel="noopener noreferrer">{x.src.name}</a>}</small>}
                  </span>
                </div>
              );
            })}
          </div>
        );
      })}
      <p className="srcs">Checklist written {data.checked}. Official links are the pages to follow; rules and fees can change.</p>
    </div>
  );
}
