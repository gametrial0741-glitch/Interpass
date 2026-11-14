"use client";
import { useState } from "react";
import { daysBetween, fmtDate } from "@/lib/dates";
import { UI } from "@/lib/i18n";
import { useToday, useUserState } from "@/lib/store";
import type { CalEvent, Lang } from "@/lib/types";

export function Calendar({ events, filters, lang, serverToday }: { events: CalEvent[]; filters: Record<string, string>; lang: Lang; serverToday: string }) {
  const [f, setF] = useState("all");
  const { state, toggleFollow } = useUserState();
  const today = useToday(serverToday), t = UI[lang];
  const xs = events.filter((e) => daysBetween(today, e.date) >= 0 && (f === "all" || (f === "mine" ? state.follows.includes(e.id) : e.tag === f)));
  const chips: [string, string][] = [...Object.entries(filters), ["mine", t.followed(state.follows.length)]];
  return (
    <section className="band alt" id="calendar"><div className="wrap">
      <div className="sec">
        <h2>{t.calendar}</h2>
        <div className="row">{chips.map(([k, v]) => (
          <button key={k} className="chip" aria-pressed={f === k} onClick={() => setF(k)}>{k === "all" && lang === "en" ? "All" : v}</button>
        ))}</div>
      </div>
      {xs.length ? xs.map((e) => {
        const [d, m, y] = fmtDate(e.date, lang), on = state.follows.includes(e.id);
        return (
          <div className="ev" key={e.id}>
            <div className="d">{d} {m}<small>{y}</small></div>
            <div><h3>{e.title}</h3>{e.note && <p>{e.note}</p>}</div>
            <div className="act">
              <span className="left">{t.inDays(daysBetween(today, e.date))}</span>
              <button className="follow" aria-pressed={on} onClick={() => toggleFollow(e.id)}>{on ? t.following : t.follow}</button>
            </div>
          </div>
        );
      }) : <div className="empty" style={{ marginTop: 12 }}>{t.noFollow}</div>}
      <p className="note" style={{ marginTop: 14 }}>{t.calNote}</p>
    </div></section>
  );
}
