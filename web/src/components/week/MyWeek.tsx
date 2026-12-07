"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { daysBetween, fmtDate, weekday } from "@/lib/dates";
import { CountUp } from "@/lib/motion";
import { activeProfile, burst, useToday, useUserState, type Pri, type Task } from "@/lib/store";
import type { CalEvent } from "@/lib/types";
import { addDays, byTime, newId, planToTasks, PRI, streak, weekDays, weekStats } from "@/lib/week";
import { DeadlineRing } from "../DeadlineRing";
import { buildPlan } from "../tools/Planner";
import { MonthGrid, monthOf } from "./MonthGrid";
import { Ring } from "./Ring";

type Templates = Record<string, { name: string; steps: string[] }>;
const LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const KINDS: [Task["kind"], string][] = [["rev", "Revision"], ["app", "Application"], ["other", "Other"]];
const SEG = ["var(--coral)", "#f2b632", "#2a9d8f", "#8fb8e8", "#e07a5f", "#6b5ca5"];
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

/** The My week board: this week's progress, a day strip, cards per area, today's agenda, carried-over tasks and the next 7 days. */
export function MyWeek({ serverToday, templates, subjects, events, compact }: {
  serverToday: string; templates: Templates; subjects: string[]; events: CalEvent[]; compact?: boolean;
}) {
  const today = useToday(serverToday);
  const { state, setTool } = useUserState();
  const t = state.tools, prof = activeProfile(state);
  const tasks = t.tasks ?? [], apps = t.apps ?? [], daily = t.daily ?? {};
  const [sel, setSel] = useState<string | null>(null);
  const day = sel ?? today;
  const st = weekStats(t, today);
  const box = useRef<HTMLDivElement>(null);

  const head = (
    <div className="mwhead">
      <div className="mwtitle">
        <span className="note">{prof ? `${prof.name}’s week` : "Your week"}</span>
        <h2>{LONG[new Date(today + "T00:00:00Z").getUTCDay()]}</h2>
        <span className="note">{fmtDate(today)}</span>
      </div>
      <BooksArt />
      <div className="mwpct">
        <span className="big"><CountUp value={st.pct} format={(n) => `${Math.round(n)}%`} /></span>
        <span className="note">{st.done} of {st.of} done this week</span>
        <ul>{st.rows.map((r, i) => <li key={r.name}><i style={{ background: SEG[i] }} />{r.name}<b>{r.done}/{r.of}</b></li>)}</ul>
      </div>
      <span className="saved"><i aria-hidden="true" />Saved on this device</span>
    </div>
  );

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
  const remove = (id: string) => save(tasks.filter((y) => y.id !== id));

  // ---- add form
  const [title, setTitle] = useState(""), [time, setTime] = useState(""), [pri, setPri] = useState<Pri>("m"), [kind, setKind] = useState<Task["kind"]>("other");
  const add = () => {
    if (!title.trim()) return;
    save([...tasks, { id: newId(), title: title.trim().slice(0, 90), date: day, time: time || undefined, pri, done: false, kind, ref: kind === "rev" ? title.trim() : undefined }]);
    setTitle(""); setTime("");
  };

  // ---- week strip
  const days = weekDays(day);
  const dayItems = (d: string) => {
    const xs = tasks.filter((y) => y.date === d);
    const q = d <= today ? 1 : 0, qd = q && daily[d] != null ? 1 : 0;
    return { done: xs.filter((y) => y.done).length + qd, of: xs.length + q };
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

  // ---- habits
  const revDays = new Set(tasks.filter((y) => y.kind === "rev" && y.done).map((y) => y.date));
  const readDays = new Set(Object.values(state.readLog));
  const habits: [string, (d: string) => boolean, string][] = [
    ["Question of the day", (d) => daily[d] != null, "/tools/daily-question"],
    ["Revision", (d) => revDays.has(d), "/tools/revision"],
    ["Read a news story", (d) => readDays.has(d), "/"],
  ];

  // ---- agenda, carried over, next 7 days
  const agenda = tasks.filter((y) => y.date === day).sort(byTime);
  const carried = tasks.filter((y) => y.date < today && !y.done).sort((a, b) => a.date.localeCompare(b.date));
  const end = addDays(today, 7);
  const soon = [
    ...tasks.filter((y) => y.date > today && y.date <= end && !y.done).map((y) => ({ k: y.id, d: y.date, title: y.title, tag: KINDS.find((x) => x[0] === y.kind)![1] })),
    ...apps.filter((a) => a.due > today && a.due <= end).map((a) => ({ k: "a" + a.id, d: a.due, title: `${a.name} deadline`, tag: "Deadline" })),
    ...events.filter((e) => state.follows.includes(e.id) && e.date > today && e.date <= end).map((e) => ({ k: "e" + e.id, d: e.date, title: e.title, tag: "Followed date" })),
  ].sort((a, b) => a.d.localeCompare(b.d));
  const [month, setMonth] = useState<string | null>(null);
  const m = month ?? monthOf(today);
  const revThisMonth = [...revDays].filter((d) => d.startsWith(m)).length;

  if (compact) return <div className="mw compact">{head}<div className="row" style={{ justifyContent: "flex-end" }}><Link className="mini" href="/tools/my-week">Open My week →</Link></div></div>;

  return (
    <div className="mw" ref={box}>
      {head}

      <div className="wstrip">
        <div className="wnav">
          <button className="mini" onClick={() => setSel(addDays(day, -7))} aria-label="Previous week">‹</button>
          <b>{fmtDate(days[0]).replace(/ \d{4}$/, "")} – {fmtDate(days[6])}</b>
          <button className="mini" onClick={() => setSel(addDays(day, 7))} aria-label="Next week">›</button>
          {day !== today && <button className="chip" onClick={() => setSel(null)}>Today</button>}
        </div>
        <div className="wdays">{days.map((d) => {
          const x = dayItems(d);
          return (
            <button key={d} className={`wday${d === today ? " is-today" : ""}`} aria-pressed={d === day} onClick={() => setSel(d)} aria-label={`${LONG[new Date(d + "T00:00:00Z").getUTCDay()]} ${fmtDate(d)}: ${x.done} of ${x.of} done`}>
              <span>{weekday(d)}</span>
              <Ring value={x.of ? x.done / x.of : 0} label={+d.slice(8)} />
              <small>{x.of ? `${x.done}/${x.of}` : "–"}</small>
            </button>
          );
        })}</div>
      </div>

      <div className="mwcards">
        <div className="panel mwcard">
          <div className="mwch"><h3>Revision</h3><b>{Math.min(100, Math.round((st.rev / st.goal) * 100))}%</b></div>
          <div className="stack" role="img" aria-label={`${st.rev} of ${st.goal} revision sessions done`}>
            {bySubj.map(([s, n], i) => <i key={s} style={{ flexGrow: n, background: SEG[i % SEG.length] }} title={`${s}: ${n}`} />)}
            {st.goal > st.rev && <i className="rest" style={{ flexGrow: st.goal - st.rev }} />}
          </div>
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

        <div className="panel mwcard">
          <div className="mwch"><h3>Habits</h3><span className="note">{weekday(days[0])}–{weekday(days[6])}</span></div>
          {habits.map(([name, has, href]) => {
            const n = streak(has, today);
            return (
              <div className="habit" key={name}>
                <Link href={href}>{name}</Link>
                <span className="dots" role="img" aria-label={`${name}: ${days.filter(has).length} of 7 days this week`}>{days.map((d) => <i key={d} className={`${has(d) ? "on" : ""}${d === today ? " now" : ""}`} />)}</span>
                <span className="note">{n > 1 ? `${n}-day streak` : n === 1 ? "1 day" : ""}</span>
              </div>
            );
          })}
          <p className="note" style={{ margin: 0 }}>News reading is shared by everyone on this device.</p>
        </div>
      </div>

      <div className="mwmain">
        <div className="panel mwagenda">
          <div className="mwch"><h3>{day === today ? "Today’s agenda" : `${LONG[new Date(day + "T00:00:00Z").getUTCDay()]}, ${fmtDate(day)}`}</h3><span className="note">{agenda.filter((y) => y.done).length}/{agenda.length} done</span></div>
          <div className="addtask">
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={kind === "rev" ? "e.g. Chemistry · organic past paper" : "Add a task"} maxLength={90} aria-label="Task" onKeyDown={(e) => e.key === "Enter" && add()} />
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-label="Time (optional)" />
          </div>
          <div className="row" role="group" aria-label="Type">{KINDS.map(([k, n]) => <button key={k} className="chip sm" aria-pressed={kind === k} onClick={() => setKind(k)}>{n}</button>)}</div>
          <div className="row" role="group" aria-label="Priority">{(Object.keys(PRI) as Pri[]).map((k) => <button key={k} className={`chip sm pri-${k}`} aria-pressed={pri === k} onClick={() => setPri(k)}><i aria-hidden="true" />{PRI[k]}</button>)}</div>
          <button className="pri" onClick={add} disabled={!title.trim()}>Add task</button>
          <div>
            {agenda.length ? agenda.map((x) => (
              <div className={`task${x.done ? " done" : ""}`} key={x.id}>
                <button className="tick" aria-pressed={x.done} aria-label={`${x.done ? "Untick" : "Tick"} ${x.title}`} onClick={(e) => toggle(x, e.currentTarget.closest(".task"))}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" /></svg>
                </button>
                <span className="ttime">{x.time ?? ""}</span>
                <span className="ttitle">{x.title}<small><i className={`pdot pri-${x.pri}`} />{PRI[x.pri]} · {KINDS.find((k) => k[0] === x.kind)![1]}</small></span>
                <span className="tact">
                  {!x.done && <button className="mini" onClick={() => move([x.id], addDays(x.date, 1))}>Tomorrow</button>}
                  <button className="mini" onClick={() => remove(x.id)} aria-label={`Delete ${x.title}`}>Delete</button>
                </span>
              </div>
            )) : <div className="empty">Nothing planned yet. Add a task above.</div>}
          </div>
          <p className="note" style={{ margin: 0 }}>Tap a circle to tick. Unfinished tasks move to “Carried over” the next day.</p>
        </div>

        <div className="mwside">
          <div className="panel mwcard">
            <div className="mwch"><h3>Carried over</h3>{carried.length > 0 && <button className="mini" onClick={() => move(carried.map((y) => y.id), today)}>Move all to today</button>}</div>
            {carried.length ? carried.map((x) => (
              <div className="res" key={x.id}><span><b>{x.title}</b><br /><span className="note">From {short(x.date)} · {PRI[x.pri]}</span></span><button className="mini" onClick={() => move([x.id], today)}>Today</button></div>
            )) : <p className="note" style={{ margin: 0 }}>Nothing left over from earlier days.</p>}
          </div>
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
    </div>
  );
}
