"use client";
import Link from "next/link";
import { useState } from "react";
import { useUserState } from "@/lib/store";
import { newId, streak } from "@/lib/week";

export interface AutoHabit { name: string; has: (d: string) => boolean; href: string; target: number }
const IDEAS = ["Sleep by 11 pm", "Phone away 1 hour before bed", "Exercise 30 min", "Read 20 pages"];

/** Habits with a weekly target: dots show the target, filled dots the times done this week. */
export function Habits({ days, today, auto }: { days: string[]; today: string; auto: AutoHabit[] }) {
  const { state, setTool } = useUserState();
  const mine = state.tools.habits ?? [], log = state.tools.habitLog ?? {};
  const [name, setName] = useState(""), [target, setTarget] = useState(5), [adding, setAdding] = useState(false);
  const add = (n = name) => { if (!n.trim()) return; setTool("habits", [...mine, { id: newId(), name: n.trim().slice(0, 40), target }]); setName(""); setAdding(false); };
  const tick = (id: string) => { const xs = log[id] ?? []; setTool("habitLog", { ...log, [id]: xs.includes(today) ? xs.filter((d) => d !== today) : [...xs, today] }); };
  const remove = (id: string) => { setTool("habits", mine.filter((h) => h.id !== id)); const l = { ...log }; delete l[id]; setTool("habitLog", l); };
  const dots = (n: number, of: number, label: string) => (
    <span className="dots" role="img" aria-label={`${label}: ${n} of ${of} this week`}>{Array.from({ length: of }, (_, i) => <i key={i} className={i < n ? "on" : ""} />)}</span>
  );
  return (
    <div className="panel mwcard">
      <div className="mwch"><h3>Habits</h3><button className="addbtn" onClick={() => setAdding(!adding)} aria-expanded={adding} aria-label="Add a habit">+</button></div>
      {auto.map((h) => {
        const n = days.filter(h.has).length, s = streak(h.has, today);
        return (
          <div className="habit" key={h.name}>
            <Link href={h.href}>{h.name}</Link>{dots(Math.min(n, h.target), h.target, h.name)}
            <span className="note">{n}/{h.target} this week{s > 1 ? ` · ${s}-day streak` : ""}</span>
          </div>
        );
      })}
      {mine.map((h) => {
        const xs = log[h.id] ?? [], n = days.filter((d) => xs.includes(d)).length, on = xs.includes(today);
        return (
          <div className="habit" key={h.id}>
            <span className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
              <button className="tick sm" aria-pressed={on} aria-label={`${h.name}: ${on ? "done today" : "mark done today"}`} onClick={() => tick(h.id)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" /></svg></button>
              <b>{h.name}</b>
            </span>
            {dots(Math.min(n, h.target), h.target, h.name)}
            <span className="note">{n}/{h.target} this week{n >= h.target ? " · done for the week 🎉" : ""} · <button className="linkbtn" onClick={() => remove(h.id)} aria-label={`Remove ${h.name}`}>Remove</button></span>
          </div>
        );
      })}
      {adding && (
        <div className="hadd">
          <div className="addrow">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New habit" maxLength={40} aria-label="Habit name" autoFocus onKeyDown={(e) => e.key === "Enter" && add()} />
            <select value={target} onChange={(e) => setTarget(+e.target.value)} aria-label="Times a week">{[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n} value={n}>{n}× a week</option>)}</select>
            <button className="addbtn" onClick={() => add()} disabled={!name.trim()} aria-label="Add">+</button>
          </div>
          <div className="row">{IDEAS.filter((i) => !mine.some((h) => h.name === i)).map((i) => <button key={i} className="chip sm" onClick={() => add(i)}>{i}</button>)}</div>
        </div>
      )}
      <p className="note" style={{ margin: 0 }}>The first three fill in by themselves. News reading is shared by everyone on this device.</p>
    </div>
  );
}
