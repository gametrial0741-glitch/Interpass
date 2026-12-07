"use client";
import { useState } from "react";
import { fmtDate, weekStart } from "@/lib/dates";
import Link from "next/link";
import { activeProfile, useToday, useUserState } from "@/lib/store";
import { planToTasks, weekDays } from "@/lib/week";

const DEF = { subs: [] as string[], date: "2027-04-23", hrs: 9 };
const PRESETS: [string, string][] = [["2027-04-23", "IB May 2027 (exams begin 23 Apr)"]];

/** Weeks from this Monday to exam day. Last 3 weeks: past papers in every subject; before that, rotate subjects. */
export function buildPlan(today: string, date: string, subs: string[], hrs: number) {
  const end = Date.parse(date + "T00:00:00Z");
  const weeks: { start: string; items: string[]; past: boolean }[] = [];
  const d = new Date(weekStart(today) + "T00:00:00Z");
  for (let w = 0; d.getTime() < end && weeks.length < 60; d.setUTCDate(d.getUTCDate() + 7), w++) {
    const left = Math.ceil((end - d.getTime()) / (7 * 864e5));
    const past = left <= 3;
    const per = Math.max(1, Math.min(subs.length, Math.round(hrs / 3)));
    const items = !subs.length ? [] : past ? subs.map((s) => `${s} · past papers`) : Array.from({ length: per }, (_, j) => subs[(w * per + j) % subs.length]);
    weeks.push({ start: d.toISOString().slice(0, 10), items, past });
  }
  return weeks;
}

export function Planner({ subjects, serverToday }: { subjects: string[]; serverToday: string }) {
  const today = useToday(serverToday);
  const { state, setTool } = useUserState();
  const prof = activeProfile(state);
  const plan = { ...DEF, subs: (prof?.subjects ?? []).filter((s) => subjects.includes(s)), ...state.tools.plan };
  const set = (p: Partial<typeof DEF>) => setTool("plan", { ...plan, ...p });
  const [all, setAll] = useState(false);
  const weeks = buildPlan(today, plan.date, plan.subs, plan.hrs);
  const shown = all ? weeks : weeks.slice(0, 6);
  const tasks = state.tools.tasks ?? [];
  const toAdd = weeks[0] ? planToTasks(weeks[0].items, weekDays(today), today, tasks) : [];
  const [added, setAdded] = useState(0);
  return (
    <div className="panel" id="planner">
      <div className="sec" style={{ margin: 0 }}>
        <h2>Revision planner</h2>
        <span className="note">Pick your exam subjects. The plan works back from exam day; the last 3 weeks are past papers in every subject.</span>
      </div>
      <div className="row"><span className="l">Subjects</span>
        {subjects.map((s) => <button key={s} className="chip" aria-pressed={plan.subs.includes(s)}
          onClick={() => set({ subs: plan.subs.includes(s) ? plan.subs.filter((x) => x !== s) : [...plan.subs, s] })}>{s}</button>)}
      </div>
      <div className="form">
        <label>Exams start<input type="date" value={plan.date} onChange={(e) => e.target.value && set({ date: e.target.value })} /></label>
        <label>Revision hours per week<input type="number" min={1} max={40} value={plan.hrs} onChange={(e) => set({ hrs: Math.max(1, Math.min(40, +e.target.value || 1)) })} /></label>
        <label>Preset<select value="" onChange={(e) => e.target.value && set({ date: e.target.value })}>
          <option value="">Choose…</option>{PRESETS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
        </select></label>
      </div>
      <p style={{ margin: 0 }}><b>{weeks.length} weeks</b> to exams · {plan.subs.length === 1 ? "1 subject" : `${plan.subs.length} subjects`}{plan.subs.length > 0 && ` · ${Math.max(1, Math.min(plan.subs.length, Math.round(plan.hrs / 3)))} a week`}</p>
      <div>
        {weeks.length ? shown.map((w) => (
          <div className="week" key={w.start}>
            <b>Week of {fmtDate(w.start).replace(/ \d{4}$/, "")}</b>
            <div>{w.items.length ? w.items.map((x, i) => <span className="pill" key={i}>{x}</span>) : <span className="note">Pick subjects first</span>}
              {w.past && <span className="note"> Past-paper week</span>}</div>
          </div>
        )) : <div className="empty">The exam date must be after today.</div>}
      </div>
      {weeks[0]?.items.length > 0 && <div className="row">
        {toAdd.length > 0 ? <button className="ghost" onClick={() => { setTool("tasks", [...tasks, ...toAdd]); setAdded(toAdd.length); }}>Add this week’s {toAdd.length} session{toAdd.length > 1 ? "s" : ""} to My week</button>
          : <span className="note">{added ? `Added ${added} to My week.` : "This week’s sessions are in My week."}</span>}
        <Link className="mini" href="/tools/my-week">Open My week →</Link>
      </div>}
      {weeks.length > 6 && <div><button className="ghost" onClick={() => setAll(!all)}>{all ? "Show less" : `Show all ${weeks.length} weeks`}</button></div>}
    </div>
  );
}
