"use client";
import { useEffect, useRef, useState } from "react";
import { fmtDate } from "@/lib/dates";
import { useUserState, type Pri, type Task } from "@/lib/store";
import { addDays, byTime, newId, PRI } from "@/lib/week";

export const KINDS: [Task["kind"], string][] = [["rev", "Revision"], ["app", "Application"], ["other", "Other"]];
export const LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const dayName = (d: string) => LONG[new Date(d + "T00:00:00Z").getUTCDay()];
const LABELS = ["School day", "Exam day", "Mock exam", "Interview day", "Study day", "Rest day", "Travel day"];

/** One task row with a "…" menu: edit, move, copy, priority, delete. */
function TaskRow({ x, onTick }: { x: Task; onTick: (x: Task, el: HTMLElement | null) => void }) {
  const { state, setTool } = useUserState();
  const tasks = state.tools.tasks ?? [];
  const goals = state.tools.termGoals ?? [];
  const [open, setOpen] = useState(false), [edit, setEdit] = useState(false), [pick, setPick] = useState(false);
  const [title, setTitle] = useState(x.title), [time, setTime] = useState(x.time ?? "");
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) { setOpen(false); setPick(false); } };
    document.addEventListener("pointerdown", close); document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, [open]);
  const upd = (p: Partial<Task>) => setTool("tasks", tasks.map((y) => (y.id === x.id ? { ...y, ...p } : y)));
  const act = (f: () => void) => () => { f(); setOpen(false); setPick(false); };
  if (edit) return (
    <div className="task editing">
      <span />
      <input value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Task" maxLength={90} autoFocus
        onKeyDown={(e) => { if (e.key === "Enter" && title.trim()) { upd({ title: title.trim(), time: time || undefined }); setEdit(false); } if (e.key === "Escape") setEdit(false); }} />
      <input type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-label="Time" />
      <span className="tact">
        <button className="mini" disabled={!title.trim()} onClick={() => { upd({ title: title.trim(), time: time || undefined }); setEdit(false); }}>Save</button>
        <button className="mini" onClick={() => setEdit(false)}>Cancel</button>
      </span>
    </div>
  );
  return (
    <div className={`task${x.done ? " done" : ""}`}>
      <button className="tick" aria-pressed={x.done} aria-label={`${x.done ? "Untick" : "Tick"} ${x.title}`} onClick={(e) => onTick(x, e.currentTarget.closest(".task"))}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" /></svg>
      </button>
      <span className="ttime">{x.time ?? ""}</span>
      <span className="ttitle">{x.title}<small><i className={`pdot pri-${x.pri}`} />{PRI[x.pri]} · {KINDS.find((k) => k[0] === x.kind)![1]}</small>
        {goals.length > 0 && <select aria-label={`Term goal for ${x.title}`} value={x.goalId ?? ""} onChange={e => upd({ goalId: e.target.value || undefined })}>
          <option value="">No term goal</option>{goals.map(g => <option key={g.id} value={g.id}>{g.title}</option>)}
        </select>}
      </span>
      <div className="tmenu" ref={box}>
        <button className="more" aria-haspopup="menu" aria-expanded={open} aria-label={`More for ${x.title}`} onClick={() => setOpen(!open)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
        </button>
        {open && (
          <div className="menu" role="menu">
            <button role="menuitem" onClick={act(() => { setTitle(x.title); setTime(x.time ?? ""); setEdit(true); })}>Edit</button>
            {!x.done && <button role="menuitem" onClick={act(() => upd({ date: addDays(x.date, 1) }))}>Move to tomorrow</button>}
            <button role="menuitem" onClick={() => setPick(!pick)} aria-expanded={pick}>Move to a date…</button>
            {pick && <input type="date" aria-label="New date" defaultValue={x.date} onChange={(e) => e.target.value && act(() => upd({ date: e.target.value }))()} />}
            <button role="menuitem" onClick={act(() => setTool("tasks", [...tasks, { ...x, id: newId(), date: addDays(x.date, 1), done: false }]))}>Copy to tomorrow</button>
            <div className="mpri" role="group" aria-label="Priority">{(Object.keys(PRI) as Pri[]).map((k) => (
              <button key={k} className={`pri-${k}`} aria-pressed={x.pri === k} onClick={act(() => upd({ pri: k }))} title={PRI[k]}><i aria-hidden="true" />{PRI[k]}</button>
            ))}</div>
            <button role="menuitem" className="danger" onClick={act(() => setTool("tasks", tasks.filter((y) => y.id !== x.id)))}>Delete</button>
          </div>
        )}
      </div>
    </div>
  );
}

/** The selected day's agenda: day label, add form, tasks and notes. */
export function Agenda({ day, today, onTick }: { day: string; today: string; onTick: (x: Task, el: HTMLElement | null) => void }) {
  const { state, setTool } = useUserState();
  const t = state.tools, tasks = t.tasks ?? [], labels = t.labels ?? {}, notes = t.notes ?? {};
  const agenda = tasks.filter((y) => y.date === day).sort(byTime);
  const [title, setTitle] = useState(""), [time, setTime] = useState(""), [pri, setPri] = useState<Pri>("m"), [kind, setKind] = useState<Task["kind"]>("other");
  const [naming, setNaming] = useState(false), [label, setLabel] = useState("");
  const [goalId, setGoalId] = useState("");
  const add = () => {
    if (!title.trim()) return;
    setTool("tasks", [...tasks, { id: newId(), title: title.trim().slice(0, 90), date: day, time: time || undefined, goalId: t.termGoals?.some(g => g.id === goalId) ? goalId : undefined, pri, done: false, kind, ref: kind === "rev" ? title.trim() : undefined }]);
    setTitle(""); setTime("");
  };
  const saveLabel = (v: string) => {
    const next = { ...labels }; if (v.trim()) next[day] = v.trim().slice(0, 30); else delete next[day];
    setTool("labels", next); setNaming(false);
  };
  return (
    <div className="panel mwagenda">
      <div className="mwch">
        <span className="row" style={{ gap: 8 }}>
          <h3>{day === today ? "Today’s agenda" : `${dayName(day)}, ${fmtDate(day)}`}</h3>
          {labels[day] && !naming && <span className="daylabel">{labels[day]}</span>}
          {!naming && <button className="mini" onClick={() => { setLabel(labels[day] ?? ""); setNaming(true); }}>{labels[day] ? "Rename day" : "Name this day"}</button>}
        </span>
        <span className="note">{agenda.filter((y) => y.done).length}/{agenda.length} done</span>
      </div>
      {naming && (
        <div className="row">
          <input list="daylabels" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Exam day" maxLength={30} aria-label="Day name" autoFocus
            onKeyDown={(e) => { if (e.key === "Enter") saveLabel(label); if (e.key === "Escape") setNaming(false); }} style={{ flex: "1 1 180px" }} />
          <datalist id="daylabels">{LABELS.map((l) => <option key={l} value={l} />)}</datalist>
          <button className="ghost" onClick={() => saveLabel(label)}>Save</button>
          {labels[day] && <button className="mini" onClick={() => saveLabel("")}>Clear</button>}
        </div>
      )}
      <div className="addtask">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={kind === "rev" ? "e.g. Chemistry · organic past paper" : "Add a task"} maxLength={90} aria-label="Task" onKeyDown={(e) => e.key === "Enter" && add()} />
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-label="Time (optional)" />
      </div>
      <div className="row" role="group" aria-label="Type">{KINDS.map(([k, n]) => <button key={k} className="chip sm" aria-pressed={kind === k} onClick={() => setKind(k)}>{n}</button>)}</div>
      <div className="row" role="group" aria-label="Priority">{(Object.keys(PRI) as Pri[]).map((k) => <button key={k} className={`chip sm pri-${k}`} aria-pressed={pri === k} onClick={() => setPri(k)}><i aria-hidden="true" />{PRI[k]}</button>)}</div>
      {!!t.termGoals?.length && <label>Term goal <select value={goalId} onChange={e => setGoalId(e.target.value)}>
        <option value="">No term goal</option>{t.termGoals.map(g => <option key={g.id} value={g.id}>{g.title}</option>)}
      </select></label>}
      <button className="pri" onClick={add} disabled={!title.trim()}>Add task</button>
      <div>{agenda.length ? agenda.map((x) => <TaskRow key={x.id} x={x} onTick={onTick} />) : <div className="empty">Nothing planned yet. Add a task above.</div>}</div>
      <p className="note" style={{ margin: 0 }}>Tap a circle to tick. The ··· button edits, moves, copies or deletes a task. Unfinished tasks move to “Carried over” the next day.</p>
      <label className="daynote">{dayName(day)} notes
        <textarea value={notes[day] ?? ""} maxLength={600} rows={3} placeholder={`No notes for ${fmtDate(day)}. How did today go? What to remember?`}
          onChange={(e) => { const n = { ...notes }; if (e.target.value) n[day] = e.target.value; else delete n[day]; setTool("notes", n); }} />
      </label>
    </div>
  );
}
