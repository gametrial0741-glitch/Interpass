"use client";
import { useState } from "react";
import { daysBetween, daysLeft, fmtParts } from "@/lib/dates";
import { useToday, useUserState } from "@/lib/store";
import { CalButton } from "./CalButton";
import { DeadlineRing } from "./DeadlineRing";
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
  return (
    <section className="band alt" id="calendar"><div className="wrap">
      <div className="sec">
        <h2>Exam and deadline calendar</h2>
        <div className="row">{chips.map(([k, v]) => <button key={k} className="chip" aria-pressed={f === k} onClick={() => setF(k)}>{v}</button>)}</div>
      </div>
      {xs.length ? xs.map((e, i) => {
        const [d, m, y] = fmtParts(e.date), on = state.follows.includes(e.id), pc = windowGone(e, today);
        return (
          <div className="ev rin" style={{ "--i": Math.min(i, 10) } as React.CSSProperties} key={`${f}-${e.id}`}>
            <div className="d">{d} {m}<small>{y}</small></div>
            <div>
              <h3>{e.title}</h3>{e.note && <p>{e.note}</p>}
              {pc != null && <><div className="win" role="progressbar" aria-valuenow={pc} aria-valuemin={0} aria-valuemax={100} aria-label="Application window used"><i style={{ width: `${pc}%` }} /></div><p>Application window {pc}% gone</p></>}
            </div>
            <div className="act">
              <span className="row" style={{ gap: 8, flexWrap: "nowrap" }}><DeadlineRing days={daysBetween(today, e.date)} size={44} /><span className="left">{daysLeft(daysBetween(today, e.date))}</span></span>
              <button className="follow" aria-pressed={on} onClick={() => toggleFollow(e.id)}>{on ? "Following" : "Follow"}</button>
            </div>
          </div>
        );
      }) : <div className="empty" style={{ marginTop: 12 }}>You aren’t following any dates yet. Tap “Follow” on a date to keep it here.</div>}
      {state.follows.length > 0 && <div style={{ marginTop: 14 }}><CalButton items={events.filter((e) => state.follows.includes(e.id) && daysBetween(today, e.date) >= 0).map((e) => ({ uid: `event-${e.id}`, date: e.date, title: e.title, desc: e.note }))} name="InterPass: dates I follow" label="Add followed dates to my calendar" /></div>}
      <p className="note" style={{ marginTop: 14 }}>Times in brackets are Thailand time. Always double-check with the official website or your school counsellor before applying.</p>
    </div></section>
  );
}
