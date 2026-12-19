"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { daysBetween, fmtDate, weekday } from "@/lib/dates";
import { CountUp } from "@/lib/motion";
import { activeProfile, burst, useBangkokHour, useToday, useUserState, type Task } from "@/lib/store";
import type { CalEvent } from "@/lib/types";
import { addDays, newId, planToTasks, PRI, weekDays, weekStats } from "@/lib/week";
import { DeadlineRing } from "../DeadlineRing";
import { buildPlan } from "../tools/Planner";
import { Agenda, dayName, KINDS } from "./Agenda";
import { CheckIn } from "./CheckIn";
import { Habits, type AutoHabit } from "./Habits";
import { MonthGrid, monthOf } from "./MonthGrid";
import { Reminders } from "./Reminders";
import { Ring } from "./Ring";

type Templates = Record<string, { name: string; steps: string[] }>;
const SEG = ["var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)", "var(--c5)", "var(--c6)"];
const short = (d: string) => `${weekday(d)} ${+d.slice(8)}`;

function BooksArt() {
  return (
    <svg className="mwart" viewBox="0 0 120 100" aria-hidden="true">
      <ellipse cx="60" cy="93" rx="48" ry="5" fill="#0a2a5c" opacity=".08" />
      <rect x="20" y="72" width="80" height="16" rx="4" fill="#1e56a0" /><rect x="26" y="78" width="68" height="3" rx="1.5" fill="#fff" opacity=".45" />
      <rect x="28" y="56" width="68" height="16" rx="4" fill="#f2b632" /><rect x="34" y="62" width="56" height="3" rx="1.5" fill="#fff" opacity=".55" />
      <rect x="15" y="40" width="76" height="16" rx="4" fill="#8fb8e8" /><rect x="21" y="46" width="64" height="3" rx="1.5" fill="#fff" opacity=".6" />
      <rect x="30" y="26" width="60" height="14" rx="4" fill="#0a2a5c" />
      <path d="M60 4 86 13 60 22 34 13Z" fill="#0a2a5c" /><rect x="49" y="15" width="22" height="9" rx="2" fill="#0a2a5c" />
      <path d="M84 13v11" stroke="#f2b632" strokeWidth="2" strokeLinecap="round" /><circle cx="84" cy="25" r="2" fill="#f2b632" />
    </svg>
  );
}

/** The My week board: greeting and week progress, a day strip, cards per area, the day's agenda and notes, and what's next. */
export function MyWeek({ serverToday, templates, subjects, events, compact }: {
  serverToday: string; templates: Templates; subjects: string[]; events: CalEvent[]; compact?: boolean;
}) {
  const today = useToday(serverToday);
  const hour = useBangkokHour();
  const { state, setTool } = useUserState();
  const t = state.tools, prof = activeProfile(state);
  const tasks = t.tasks ?? [], apps = t.apps ?? [], daily = t.daily ?? {}, labels = t.labels ?? {};
  const [sel, setSel] = useState<string | null>(null);
  const [copied, setCopied] = useState<string>("");
  const [month, setMonth] = useState<string | null>(null);
  const day = sel ?? today;
  const [view, setView] = useState<"Today" | "Week" | "Year">("Today");
  const [yearOffset, setYearOffset] = useState(0);
  const year = Number(today.slice(0, 4)) + yearOffset;
  const [goalTitle, setGoalTitle] = useState("");
  const goals = t.termGoals ?? [];
  const st = weekStats(t, today);
  const box = useRef<HTMLDivElement>(null);

  const hello = hour < 0 ? "Hello" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const head = (
    <div className="mwhead">
      <div className="mwtitle">
        <h2>{hello}{prof ? `, ${prof.name}` : ""}</h2>
        <span className="note">{dayName(today)}, {fmtDate(today)}{labels[today] ? ` · ${labels[today]}` : ""}</span>
      </div>
      {compact ? <BooksArt /> : <svg className="planner-pals" viewBox="0 0 180 108" aria-hidden="true">
        <g stroke="#152d53" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
          <path fill="#c1dcfa" d="M4 106q0-40 37-40t38 40z"/><path fill="#183657" d="M16 56Q6 12 36 13q33-6 29 45z"/>
          <ellipse fill="#fff8ee" cx="41" cy="45" rx="20" ry="24"/><path fill="#183657" d="M21 41q-2-24 20-25 20-1 22 20-14 3-20-10-4 12-22 15z"/>
          <path fill="none" stroke="#90bdf6" strokeWidth="6" d="M15 45Q12 10 39 9q29-1 29 35"/><g fill="#86b1e6"><rect x="12" y="39" width="9" height="18" rx="4"/><rect x="62" y="39" width="9" height="18" rx="4"/></g>
          <path fill="#608bd0" d="M82 106q1-33 32-37l14 1q15-4 24-32l16 8q-8 38-25 43l2 17z"/>
          <path fill="#fff8ee" d="m152 39-2-12q0-6 4-4l4 7-1-17q1-5 4-1l3 14 3-13q3-4 4 1l-2 17 6-7q5-1 3 4l-12 17z"/>
          <ellipse fill="#fff8ee" cx="114" cy="47" rx="21" ry="25"/><path fill="#183657" d="M92 43q-9-13 0-21-2-11 9-12 6-9 16-3 14-2 16 10 12 9 1 21-8-1-12-11-12 9-30 8z"/>
          <g fill="none"><circle cx="106" cy="46" r="7"/><circle cx="123" cy="46" r="7"/><path d="M113 46h3m-8 12q6 7 12-1M30 46l3-1m13 0 3 1m-14 8q6 6 12-1"/></g>
          <path fill="#edf5ff" d="m31 79 20 4 21-5-2 24-19 3-19-5z"/><path d="m51 84 0 18"/>
        </g></svg>}
      <div className="mwpct">
        <span className="big"><CountUp value={st.pct} format={(n) => `${Math.round(n)}%`} /></span>
        <span className="note">{st.done} of {st.of} done this week</span>
        <ul>{st.rows.map((r, i) => <li key={r.name}><i style={{ background: SEG[i] }} />{r.name}<b>{r.done}/{r.of}</b></li>)}</ul>
      </div>
      <span className="saved"><i aria-hidden="true" />Saved on this device</span>
    </div>
  );
  if (compact) return <div className="mw compact">{head}<div className="row" style={{ justifyContent: "flex-end" }}><Link className="mini" href="/tools/my-week">Open My week →</Link></div></div>;

  // ---- tasks
  const save = (xs: Task[]) => setTool("tasks", xs);
  const toggle = (x: Task, el: HTMLElement | null) => {
    save(tasks.map((y) => (y.id === x.id ? { ...y, done: !y.done } : y)));
    if (x.kind === "app" && x.ref) {
      const [aid, si] = x.ref.split(":"), i = +si;
      setTool("apps", apps.map((a) => (a.id !== aid ? a : { ...a, done: x.done ? a.done.filter((j) => j !== i) : [...new Set([...a.done, i])] })));
    }
    if (!x.done && x.kind === "rev" && st.days.includes(x.date) && st.rev + 1 === st.goal) burst(el ?? box.current, 18);
  };
  const move = (ids: string[], date: string) => save(tasks.map((y) => (ids.includes(y.id) ? { ...y, date } : y)));

  // ---- week strip + copy last week
  const days = weekDays(day);
  const dayItems = (d: string) => {
    const xs = tasks.filter((y) => y.date === d);
    const q = d <= today ? 1 : 0, qd = q && daily[d] != null ? 1 : 0;
    return { done: xs.filter((y) => y.done).length + qd, of: xs.length + q };
  };
  const copyLast = () => {
    const prev = new Set(days.map((d) => addDays(d, -7)));
    const add = tasks.filter((y) => prev.has(y.date)).map((y) => ({ ...y, id: newId() + y.id, date: addDays(y.date, 7), done: false }))
      .filter((y) => !tasks.some((z) => z.date === y.date && z.title === y.title));
    const lab = { ...labels }; let nl = 0;
    days.forEach((d) => { const p = labels[addDays(d, -7)]; if (p && !lab[d]) { lab[d] = p; nl++; } });
    if (add.length) save([...tasks, ...add]);
    if (nl) setTool("labels", lab);
    setCopied(add.length || nl ? `Copied ${add.length} task${add.length === 1 ? "" : "s"}${nl ? ` and ${nl} day name${nl > 1 ? "s" : ""}` : ""} from last week.` : "Nothing new to copy from last week.");
  };

  // ---- revision
  const plan = t.plan ?? { subs: (prof?.subjects ?? []).filter((s) => subjects.includes(s)), date: "2027-04-23", hrs: 9 };
  const thisWeek = plan.subs.length ? buildPlan(today, plan.date, plan.subs, plan.hrs)[0] : undefined;
  const toAdd = thisWeek ? planToTasks(thisWeek.items, st.days, today, tasks) : [];
  const revDone = st.tasks.filter((y) => y.kind === "rev" && y.done);
  const bySubj = Object.entries(revDone.reduce<Record<string, number>>((m, y) => ({ ...m, [y.ref ?? y.title]: (m[y.ref ?? y.title] ?? 0) + 1 }), {}));
  const setGoal = (n: number) => setTool("goal", Math.max(1, Math.min(30, n)));

  // ---- applications
  const upcoming = apps.filter((a) => a.due >= today).sort((a, b) => a.due.localeCompare(b.due));
  const steps = apps.reduce((s, a) => s + (templates[a.tpl]?.steps.length ?? 0), 0), stepsDone = apps.reduce((s, a) => s + a.done.length, 0);
  const appPct = steps ? Math.round((stepsDone / steps) * 100) : 0;
  const nextSteps: Task[] = upcoming.slice(0, 3).flatMap((a) => {
    const i = (templates[a.tpl]?.steps ?? []).findIndex((_, j) => !a.done.includes(j));
    if (i < 0 || tasks.some((y) => y.ref === `${a.id}:${i}` && !y.done)) return [];
    const n = daysBetween(today, a.due);
    return [{ id: newId() + a.id, title: `${a.name}: ${templates[a.tpl].steps[i]}`, date: today, pri: n <= 14 ? "h" : n <= 45 ? "m" : "l", done: false, kind: "app", ref: `${a.id}:${i}` } as Task];
  });

  // ---- habits (the first three fill in from the tools)
  const revDays = new Set(tasks.filter((y) => y.kind === "rev" && y.done).map((y) => y.date));
  const readDays = new Set(Object.values(state.readLog));
  const auto: AutoHabit[] = [
    { name: "Question of the day", has: (d) => daily[d] != null, href: "/tools/daily-question", target: 7 },
    { name: "Revision", has: (d) => revDays.has(d), href: "/tools/revision", target: Math.min(7, st.goal) },
    { name: "Read a news story", has: (d) => readDays.has(d), href: "/", target: 3 },
  ];

  // ---- carried over, next 7 days, revision days
  const carried = tasks.filter((y) => y.date < today && !y.done).sort((a, b) => a.date.localeCompare(b.date));
  const end = addDays(today, 7);
  const soon = [
    ...tasks.filter((y) => y.date > today && y.date <= end && !y.done).map((y) => ({ k: y.id, d: y.date, title: y.title, tag: KINDS.find((x) => x[0] === y.kind)![1] })),
    ...apps.filter((a) => a.due > today && a.due <= end).map((a) => ({ k: "a" + a.id, d: a.due, title: `${a.name} deadline`, tag: "Deadline" })),
    ...events.filter((e) => state.follows.includes(e.id) && e.date > today && e.date <= end).map((e) => ({ k: "e" + e.id, d: e.date, title: e.title, tag: "Followed date" })),
  ].sort((a, b) => a.d.localeCompare(b.d));
  const m = month ?? monthOf(today);
  const revThisMonth = [...revDays].filter((d) => d.startsWith(m)).length;

  return (
    <div className="mw planner-board" ref={box}>
      {head}
      <div className="row" role="group" aria-label="Planner view">{(["Today","Week","Year"] as const).map(v =>
        <button key={v} className="chip" aria-pressed={view === v} onClick={() => {setView(v); if(v === "Today") setSel(null);}}>{v}</button>)}</div>
      <section className="panel term-goals"><h3>Term goals</h3>
        <form className="row" onSubmit={e => {e.preventDefault(); if(!goalTitle.trim()) return; setTool("termGoals", [...goals, {id:newId(), title:goalTitle.trim()}]); setGoalTitle("");}}>
          <input aria-label="New term goal" placeholder="e.g. Prepare my UK applications" maxLength={90} value={goalTitle} onChange={e => setGoalTitle(e.target.value)} />
          <button className="ghost" disabled={!goalTitle.trim()}>Add goal</button>
        </form>
        {goals.map(g => {const linked = tasks.filter(x => x.goalId === g.id); const count = linked.filter(x => x.done).length; return <div key={g.id}>
          <b>{g.title}</b> <small aria-live="polite">{count}/{linked.length} tasks done</small>
          <div className="bar"><i style={{width: (linked.length ? 100*count/linked.length : 0)+"%"}} /></div></div>;})}
      </section>
      {view === "Today" && <Agenda key={state.active} day={today} today={today} onTick={toggle} />}
      {view === "Year" && <section><div className="row"><button className="mini" aria-label="Previous year" onClick={() => setYearOffset(yearOffset-1)}>‹</button><h3>{year}</h3><button className="mini" aria-label="Next year" onClick={() => setYearOffset(yearOffset+1)}>›</button></div>
        <div className="planner-year">{Array.from({length:12}, (_,i) => {
          const ym = year+"-"+String(i+1).padStart(2,"0");
          const dots: Record<string, number> = {};
          for(const task of tasks) if(task.date.startsWith(ym)) dots[task.date]=(dots[task.date]??0)+1;
          return <div className="panel" key={ym}><MonthGrid month={ym} today={today} dots={dots} label="Planned tasks" onPick={date => {setSel(date);setView("Week");}} /></div>;
        })}</div></section>}
      {view === "Week" && <>

      <div className="wstrip">
        <div className="wnav">
          <button className="mini" onClick={() => setSel(addDays(day, -7))} aria-label="Previous week">‹</button>
          <b>{fmtDate(days[0]).replace(/ \d{4}$/, "")} – {fmtDate(days[6])}</b>
          <button className="mini" onClick={() => setSel(addDays(day, 7))} aria-label="Next week">›</button>
          {day !== today && <button className="chip" onClick={() => setSel(null)}>Today</button>}
          <button className="ghost sm" style={{ marginLeft: "auto" }} onClick={copyLast}>Copy last week</button>
        </div>
        {copied && <p className="note" role="status" style={{ margin: 0 }}>{copied}</p>}
        <div className="wdays">{days.map((d) => {
          const x = dayItems(d);
          return (
            <button key={d} className={`wday${d === today ? " is-today" : ""}`} aria-pressed={d === day} onClick={() => setSel(d)} aria-label={`${dayName(d)} ${fmtDate(d)}${labels[d] ? `, ${labels[d]}` : ""}: ${x.done} of ${x.of} done`}>
              <span>{weekday(d)}</span>
              <Ring value={x.of ? x.done / x.of : 0} label={+d.slice(8)} />
              <small>{labels[d] ?? (x.of ? `${x.done}/${x.of}` : "–")}</small>
            </button>
          );
        })}</div>
      </div>

      <div className="mwcards">
        <div className="panel mwcard">
          <div className="mwch"><h3>Revision</h3><b>{Math.min(100, Math.round((st.rev / st.goal) * 100))}%</b></div>
          <div className="stack" role="img" aria-label={`${st.rev} of ${st.goal} revision sessions done${bySubj.length ? ": " + bySubj.map(([s, n]) => `${s} ${n}`).join(", ") : ""}`}>
            {bySubj.map(([s, n], i) => <i key={s} style={{ flexGrow: n, background: SEG[i % SEG.length] }} title={`${s}: ${n}`} />)}
            {st.goal > st.rev && <i className="rest" style={{ flexGrow: st.goal - st.rev }} />}
          </div>
          {bySubj.length > 0 && <div className="legend">{bySubj.map(([s, n], i) => <span key={s}><i style={{ background: SEG[i % SEG.length] }} />{s} {n}</span>)}</div>}
          <p className="mwbig"><b>{st.rev}</b>/{st.goal} <span className="note">sessions this week{st.rev >= st.goal ? " · Goal reached 🎉" : ""}</span></p>
          <div className="row"><span className="note">Weekly goal</span>
            <button className="mini step" onClick={() => setGoal(st.goal - 1)} aria-label="Lower the goal">−</button><b>{st.goal}</b>
            <button className="mini step" onClick={() => setGoal(st.goal + 1)} aria-label="Raise the goal">+</button></div>
          {thisWeek ? <>
            <div>{thisWeek.items.map((x, i) => <span className="pill" key={i}>{x}</span>)}</div>
            {toAdd.length > 0 && <div><button className="ghost" onClick={() => save([...tasks, ...toAdd])}>Add {toAdd.length} session{toAdd.length > 1 ? "s" : ""} to my week</button></div>}
          </> : <p className="note" style={{ margin: 0 }}>Pick subjects in the revision planner to get this week’s sessions.</p>}
          <Link className="mini go" href="/tools/revision">Open planner →</Link>
        </div>

        <div className="panel mwcard">
          <div className="mwch"><h3>Applications</h3><b>{appPct}%</b></div>
          <div className="bar"><i style={{ width: `${appPct}%` }} /></div>
          <p className="note" style={{ margin: 0 }}>{stepsDone} of {steps} steps done</p>
          {upcoming.length ? upcoming.slice(0, 3).map((a) => (
            <div className="mwapp" key={a.id}><DeadlineRing days={daysBetween(today, a.due)} size={36} /><span><b>{a.name}</b><br /><span className="note">{a.done.length}/{templates[a.tpl]?.steps.length ?? 0} steps · {fmtDate(a.due)}</span></span></div>
          )) : <p className="note" style={{ margin: 0 }}>No applications yet.</p>}
          {nextSteps.length > 0 && <div><button className="ghost" onClick={() => save([...tasks, ...nextSteps])}>Add next step{nextSteps.length > 1 ? "s" : ""} to today</button></div>}
          <Link className="mini go" href="/tools/applications">Open tracker →</Link>
        </div>

        <Habits days={st.days} today={today} auto={auto} />
      </div>

      <div className="mwcards">
        <CheckIn day={day} today={today} />
        <Reminders />
        <div className="panel mwcard">
          <div className="mwch"><h3>Carried over</h3>{carried.length > 0 && <button className="mini" onClick={() => move(carried.map((y) => y.id), today)}>Move all to today</button>}</div>
          {carried.length ? carried.map((x) => (
            <div className="res" key={x.id}><span><b>{x.title}</b><br /><span className="note">From {short(x.date)} · {PRI[x.pri]}</span></span><button className="mini" onClick={() => move([x.id], today)}>Today</button></div>
          )) : <p className="note" style={{ margin: 0 }}>Nothing left over from earlier days.</p>}
        </div>
      </div>

      <div className="mwmain">
        <Agenda day={day} today={today} onTick={toggle} />
        <div className="mwside">
          <div className="panel mwcard">
            <div className="mwch"><h3>Next 7 days</h3><span className="note">{soon.length}</span></div>
            {soon.length ? soon.map((x) => (
              <div className="res" key={x.k}><span><b>{x.title}</b><br /><span className="note">{short(x.d)} · {x.tag}</span></span><DeadlineRing days={daysBetween(today, x.d)} size={36} span={7} /></div>
            )) : <p className="note" style={{ margin: 0 }}>Nothing in the next 7 days.</p>}
          </div>
          <div className="panel mwcard dark">
            <div className="mwch"><h3>Revision days</h3><span className="note">{revThisMonth} this month</span></div>
            <MonthGrid month={m} onMonth={setMonth} today={today} marked={revDays} dark label="Revision days" />
          </div>
        </div>
      </div>
      </>}
    </div>
  );
}
