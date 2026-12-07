"use client";
import Link from "next/link";
import { useState } from "react";
import { daysBetween, fmtDate } from "@/lib/dates";
import { googleCalUrl } from "@/lib/ics";
import { activeProfile, burst, useToday, useUserState } from "@/lib/store";
import { CalButton } from "../CalButton";
import { DeadlineRing } from "../DeadlineRing";

type Templates = Record<string, { name: string; steps: string[] }>;

export function Tracker({ templates, serverToday }: { templates: Templates; serverToday: string }) {
  const today = useToday(serverToday);
  const { state, setTool } = useUserState();
  const apps = state.tools.apps ?? [];
  const who = activeProfile(state)?.name;
  const cal = (a: { id: string; name: string; due: string; tpl: string }) => ({ uid: `app-${a.id}`, date: a.due, title: `${who ? who + ": " : ""}${a.name} deadline`, desc: `${templates[a.tpl]?.name ?? ""} application. Check the exact time on the official site.` });
  const [tpl, setTpl] = useState(Object.keys(templates)[0]);
  const [name, setName] = useState("");
  const [due, setDue] = useState("2027-01-13");
  const [err, setErr] = useState("");

  const add = () => {
    if (!name.trim()) return setErr("Add the university or course name.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) return setErr("Pick a deadline.");
    setErr("");
    setTool("apps", [...apps, { id: Date.now().toString(36), tpl, name: name.trim().slice(0, 80), due, done: [] }]);
    setName("");
  };
  const toggle = (id: string, i: number, el: HTMLElement) => {
    setTool("apps", apps.map((a) => {
      if (a.id !== id) return a;
      const done = a.done.includes(i) ? a.done.filter((x) => x !== i) : [...a.done, i];
      if (done.length === templates[a.tpl]?.steps.length && !a.done.includes(i)) burst(el, 14);
      return { ...a, done };
    }));
  };
  const remove = (id: string) => setTool("apps", apps.filter((a) => a.id !== id));

  return (
    <div className="panel" id="tracker">
      <h2>Application tracker</h2>
      <p className="note">A checklist for each application system, with a deadline countdown. Saved on this device.</p>
      {apps.length === 0 && <div className="empty">No applications yet. Add one below.</div>}
      {[...apps].sort((a, b) => a.due.localeCompare(b.due)).map((a) => {
        const t = templates[a.tpl] ?? { name: a.tpl, steps: [] };
        const pct = t.steps.length ? Math.round((a.done.length / t.steps.length) * 100) : 0;
        const n = daysBetween(today, a.due);
        return (
          <div className="app" key={a.id} style={{ position: "relative" }}>
            <div className="apphead">
              <span className="row" style={{ gap: 12, flexWrap: "nowrap" }}><DeadlineRing days={n} /><h3>{a.name}</h3></span>
              <span className="left">{n < 0 ? "Deadline passed" : n === 0 ? "Today" : n === 1 ? "1 day left" : `${n} days left`} · {fmtDate(a.due)}</span>
            </div>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <span className="note">{t.name} · {a.done.length}/{t.steps.length} done</span><span className="note">{pct}%</span>
            </div>
            <div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${a.name} progress`}><i style={{ width: `${pct}%` }} /></div>
            {t.steps.map((s, i) => (
              <label key={i} className={`check${a.done.includes(i) ? " done" : ""}`}>
                <input type="checkbox" checked={a.done.includes(i)} onChange={(e) => toggle(a.id, i, e.currentTarget.closest(".app") as HTMLElement)} />
                <span>{s}</span>
              </label>
            ))}
            <div className="row" style={{ justifyContent: "space-between" }}>
              <span className="row" style={{ gap: 4 }}>
                <Link className="mini" style={{ display: "inline-flex", alignItems: "center" }} href="/book">Ask a counsellor to review</Link>
                <a className="mini" style={{ display: "inline-flex", alignItems: "center" }} href={googleCalUrl(cal(a))} target="_blank" rel="noopener noreferrer">Google Calendar</a>
              </span>
              <button className="mini" onClick={() => remove(a.id)} aria-label={`Delete ${a.name}`}>Delete</button>
            </div>
          </div>
        );
      })}
      {apps.length > 0 && <p className="note" style={{ margin: 0 }}>Tip: <Link href="/tools/my-week">My week</Link> can put each application’s next step on today’s list. Ticking it there ticks it here too.</p>}
      {apps.length > 0 && <div><CalButton items={apps.map(cal)} name={`InterPass deadlines${who ? " · " + who : ""}`} label="Add all deadlines to my calendar" /></div>}
      <div className="form">
        <label>Application system
          <select value={tpl} onChange={(e) => setTpl(e.target.value)}>
            {Object.entries(templates).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}
          </select>
        </label>
        <label>University or course<input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. UCL Economics" maxLength={80} onKeyDown={(e) => e.key === "Enter" && add()} /></label>
        <label>Deadline<input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></label>
      </div>
      {err && <p className="no" role="alert" style={{ margin: 0 }}>{err}</p>}
      <div><button className="pri" onClick={add}>Add application</button></div>
    </div>
  );
}
