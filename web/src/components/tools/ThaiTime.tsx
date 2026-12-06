"use client";
import { useState } from "react";
import { daysBetween, fmtDate, inBangkok, weekday, zonedToUtc } from "@/lib/dates";
import { useToday } from "@/lib/store";

export const ZONES: [string, string][] = [
  ["Europe/London", "UK (London)"], ["America/New_York", "US East (New York)"], ["America/Los_Angeles", "US West (Los Angeles)"],
  ["Asia/Singapore", "Singapore"], ["Asia/Shanghai", "China"], ["Asia/Tokyo", "Japan"], ["Australia/Sydney", "Australia (Sydney)"],
  ["Pacific/Auckland", "New Zealand"], ["Etc/UTC", "GMT / UTC"],
];
export interface Preset { title: string; local: string; tz: string; src: string }

export function toThai(local: string, tz: string) {
  const t = inBangkok(zonedToUtc(local, tz));
  return { ...t, shift: daysBetween(local.slice(0, 10), t.date) };
}

export function ThaiTime({ presets, serverToday }: { presets: Preset[]; serverToday: string }) {
  const today = useToday(serverToday);
  const [date, setDate] = useState("2027-01-13");
  const [time, setTime] = useState("18:00");
  const [tz, setTz] = useState("Europe/London");
  const ok = /^\d{4}-\d{2}-\d{2}$/.test(date) && /^\d{2}:\d{2}$/.test(time);
  const r = ok ? toThai(`${date}T${time}`, tz) : null;
  const zoneName = ZONES.find(([z]) => z === tz)?.[1] ?? tz;
  const upcoming = presets.filter((p) => p.local.slice(0, 10) >= today).sort((a, b) => a.local.localeCompare(b.local));

  return (
    <div className="panel" id="thai-time">
      <h2>Deadline in Thai time</h2>
      <p className="note">Most deadlines are set in the university’s own time zone. 18:00 in London is already the next morning in Bangkok.</p>
      <div className="form">
        <label>Deadline date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label>Time there<input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></label>
        <label>Time zone<select value={tz} onChange={(e) => setTz(e.target.value)}>{ZONES.map(([z, n]) => <option key={z} value={z}>{n}</option>)}</select></label>
      </div>
      {r && (
        <div className="tz" role="status">
          <div><span className="note">{zoneName}</span><br /><b>{weekday(date)} {fmtDate(date)}, {time}</b></div>
          <span className="arrow" aria-hidden="true">→</span>
          <div><span className="note">Thailand</span><br /><span className="big">{r.time}</span><br />
            <b>{weekday(r.date)} {fmtDate(r.date)}</b>{r.shift !== 0 && <span className="no"> · {r.shift > 0 ? "next day" : "day before"}</span>}</div>
        </div>
      )}
      {upcoming.length > 0 && <div>
        <p style={{ margin: "6px 0 0", fontWeight: 600 }}>Upcoming deadlines</p>
        {upcoming.map((p) => {
          const t = toThai(p.local, p.tz);
          const zn = ZONES.find(([z]) => z === p.tz)?.[1] ?? p.tz;
          return (
            <div className="tzrow" key={p.title}>
              <span>{p.title}</span>
              <span className="note">{zn}: {weekday(p.local.slice(0, 10))} {fmtDate(p.local.slice(0, 10))}, {p.local.slice(11)}</span>
              <span>Thailand: <b>{t.time}</b> {weekday(t.date)} {fmtDate(t.date)}</span>
              <span className="row" style={{ gap: 4 }}>
                <button className="mini" style={{ minHeight: 36, paddingLeft: 0 }} onClick={() => { setDate(p.local.slice(0, 10)); setTime(p.local.slice(11)); setTz(p.tz); }}>Use this</button>
                <a className="mini" style={{ minHeight: 36, display: "inline-flex", alignItems: "center" }} href={p.src} target="_blank" rel="noopener noreferrer">Source</a>
              </span>
            </div>
          );
        })}
      </div>}
      <p className="note" style={{ margin: 0 }}>Aim to submit a day early: portals get slow on deadline day.</p>
    </div>
  );
}
