"use client";
import { useState } from "react";
import { daysBetween, daysLeft, fmtParts } from "@/lib/dates";
import { activeProfile, updateTool, useToday, useUserState } from "@/lib/store";
import { officialDates, toBlock, withBlocks } from "@/lib/official";
import { CalButton } from "./CalButton";
import { DeadlineRing } from "./DeadlineRing";
import { MonthGrid, monthOf } from "./week/MonthGrid";
import type { CalEvent } from "@/lib/types";

/** Share of the application window already gone (brief §12, events with `opens`). */
function windowGone(e: CalEvent, today: string) {
  if (!e.opens) return null;
  const total = daysBetween(e.opens, e.date), gone = daysBetween(e.opens, today);
  return Math.max(0, Math.min(100, Math.round((gone / total) * 100)));
}

export function Calendar({ events, filters, serverToday }: { events: CalEvent[]; filters: Record<string, string>; serverToday: string }) {
  const [f, setF] = useState("all");
  const { state, toggleFollow } = useUserState();
  const today = useToday(serverToday);
  const xs = events.filter((e) => daysBetween(today, e.date) >= 0 && (f === "all" || (f === "mine" ? state.follows.includes(e.id) : e.tag === f)));
  const chips: [string, string][] = [...Object.entries(filters), ["mine", `Following (${state.follows.length})`]];
  const [view, setView] = useState<"list" | "month">("list");
  const [month, setMonth] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const m = month ?? monthOf(today);
  const inFilter = events.filter((e) => f === "all" || (f === "mine" ? state.follows.includes(e.id) : e.tag === f));
  const dots = inFilter.reduce<Record<string, number>>((o, e) => ({ ...o, [e.date]: (o[e.date] ?? 0) + 1 }), {});
  const titles = inFilter.reduce<Record<string, string[]>>((o, e) => ({ ...o, [e.date]: [...(o[e.date] ?? []), e.title] }), {});
  const monthXs = inFilter.filter((e) => (picked ? e.date === picked : e.date.startsWith(m))).sort((a, b) => a.date.localeCompare(b.date));
  const inTl = (id: number) => (state.tools.timeline?.events ?? []).some((x) => x.ref === `ev:${id}`);
  const addTl = (id: number) => {
    const d = officialDates().find((x) => x.ref === `ev:${id}`); if (!d) return;
    const kid = activeProfile(state);
    updateTool("timeline", (t) => withBlocks(t, [toBlock(d)], { kid, today }).timeline);
  };
  const row = (e: CalEvent, i: number) => {
    const [d, mo, y] = fmtParts(e.date), on = state.follows.includes(e.id), pc = windowGone(e, today), n = daysBetween(today, e.date);
    return (
      <div className="ev rin" style={{ "--i": Math.min(i, 10) } as React.CSSProperties} key={`${f}-${view}-${e.id}`}>
        <div className="d">{d} {mo}<small>{y}</small></div>
        <div>
          <h3>{e.title}</h3>{e.note && <p>{e.note}</p>}
          {pc != null && n >= 0 && <><div className="win" role="progressbar" aria-valuenow={pc} aria-valuemin={0} aria-valuemax={100} aria-label="Application window used"><i style={{ width: `${pc}%` }} /></div><p>Application window {pc}% gone</p></>}
        </div>
        <div className="act">
          <span className="row" style={{ gap: 8, flexWrap: "nowrap" }}><DeadlineRing days={n} size={44} /><span className="left">{n < 0 ? "Passed" : daysLeft(n)}</span></span>
          <button className="follow" aria-pressed={on} onClick={() => toggleFollow(e.id)}>{on ? "Following" : "Follow"}</button>
          {n >= 0 && <button className="follow tladd" aria-pressed={inTl(e.id)} disabled={inTl(e.id)} onClick={() => addTl(e.id)} aria-label={inTl(e.id) ? `${e.title} is on your timeline` : `Add ${e.title} to my timeline`}>{inTl(e.id) ? "📌 On timeline" : "+ Timeline"}</button>}
        </div>
      </div>
    );
  };
  return (
    <section className="band alt" id="calendar"><div className="wrap">
      <div className="sec">
        <h2>Exam and deadline calendar</h2>
        <div className="row">{chips.map(([k, v]) => <button key={k} className="chip" aria-pressed={f === k} onClick={() => { setF(k); setPicked(null); }}>{v}</button>)}</div>
      </div>
      <div className="seg" role="group" aria-label="View">
        <button aria-pressed={view === "list"} onClick={() => setView("list")}>List</button>
        <button aria-pressed={view === "month"} onClick={() => setView("month")}>Month</button>
      </div>
      {view === "month" ? (
        <div className="calmonth">
          <div className="panel"><MonthGrid month={m} onMonth={(x) => { setMonth(x); setPicked(null); }} today={today} dots={dots} titles={titles} picked={picked ?? undefined} onPick={(d) => setPicked(picked === d ? null : d)} label="Exam and deadline dates" /></div>
          <div>
            <div className="mwch" style={{ marginBottom: 4 }}>
              <h3>{picked ? fmtParts(picked).slice(0, 2).join(" ") : "This month’s highlights"}</h3>
              {picked && <button className="mini" onClick={() => setPicked(null)}>Whole month</button>}
            </div>
            {monthXs.length ? monthXs.map(row) : <div className="empty">{picked ? "No dates on this day." : "No dates this month for this filter."}</div>}
          </div>
        </div>
      ) : <>
      {xs.length ? xs.map(row) : <div className="empty" style={{ marginTop: 12 }}>{f === "mine" ? "You aren’t following any dates yet. Tap “Follow” on a date to keep it here." : "No upcoming dates for this filter."}</div>}
      </>}
      {state.follows.length > 0 && <div style={{ marginTop: 14 }}><CalButton items={events.filter((e) => state.follows.includes(e.id) && daysBetween(today, e.date) >= 0).map((e) => ({ uid: `event-${e.id}`, date: e.date, title: e.title, desc: e.note }))} name="InterPass: dates I follow" label="Add followed dates to my calendar" /></div>}
      <p className="note" style={{ marginTop: 14 }}>Times in brackets are Thailand time. Always double-check with the official website or your school counsellor before applying.</p>
    </div></section>
  );
}
