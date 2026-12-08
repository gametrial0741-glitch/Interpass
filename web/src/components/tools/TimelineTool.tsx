"use client";
import { useEffect, useRef, useState } from "react";
import { downloadIcs } from "@/lib/ics";
import { activeProfile, useToday, useUserState, type TlEvent, type TlKind, type Timeline } from "@/lib/store";
import { buildTimeline, isPast, KIND, monthKey, MONTHS, TEMPLATES, upcoming, yearFromProfile } from "@/lib/timeline";
import { newId } from "@/lib/week";

const YEARS = [7, 8, 9, 10, 11, 12, 13];
const pct = (m: number) => `${((m + 0.5) / 12) * 100}%`;

/** Puts labels on levels so neighbours don't overlap (a label is about 2 months wide). */
function levels(evs: TlEvent[]) {
  const ends: number[] = [], lv: Record<string, number> = {};
  for (const e of [...evs].sort((a, b) => a.m - b.m || (a.kind === "school" ? -1 : 1))) {
    let l = 0; while (ends[l] !== undefined && ends[l] > e.m - 1) l++;
    ends[l] = e.m + 1; lv[e.id] = l;
  }
  return { lv, n: Math.max(1, ends.length) };
}

function Setup({ today, initial, onDone }: { today: string; initial?: Timeline; onDone: () => void }) {
  const { state, setTool } = useUserState();
  const kid = activeProfile(state);
  const [route, setRoute] = useState(initial?.route ?? (/IB/.test(kid?.curriculum ?? "") ? "ib" : /AP/.test(kid?.curriculum ?? "") ? "us" : "igcse-alevel"));
  const [yr, setYr] = useState(initial?.yearNow || yearFromProfile(kid?.year) || 9);
  return (
    <div className="panel tlsetup">
      <h2>{initial ? "Start again from a template" : "Make your timeline"}</h2>
      <p className="note" style={{ margin: 0 }}>Pick a route and the year you’re in now. You get a ready-made plan to the first year of university. Then change anything: drag marks, rename them, add your own.</p>
      <div className="tlroutes" role="radiogroup" aria-label="Route">
        {Object.entries(TEMPLATES).map(([k, t]) => (
          <button key={k} role="radio" aria-checked={route === k} className="tlroute" onClick={() => setRoute(k)}>
            <b>{t.name}</b><span>{k === "blank" ? "An empty plan to fill in yourself" : `${t.rows.filter((r) => r[3] !== "school").length} suggested marks`}</span>
          </button>
        ))}
      </div>
      <label className="row" style={{ gap: 10 }}>Year now
        <select value={yr} onChange={(e) => setYr(Number(e.target.value))}>{YEARS.map((y) => <option key={y} value={y}>Year {y} (Grade {y - 1})</option>)}</select>
      </label>
      <div className="row">
        <button className="pri" onClick={() => { if (!initial || confirm("Replace your timeline with the template? Your changes will be lost.")) { setTool("timeline", buildTimeline(route, yr, today)); onDone(); } }}>{initial ? "Replace my timeline" : "Make my timeline"}</button>
        {initial && <button className="ghost" onClick={onDone}>Cancel</button>}
      </div>
    </div>
  );
}

type Draft = TlEvent & { isNew?: boolean };

export function TimelineTool({ serverToday }: { serverToday: string }) {
  const today = useToday(serverToday);
  const { state, setTool } = useUserState();
  const tl = state.tools.timeline, kid = activeProfile(state);
  const [setup, setSetup] = useState(false);
  const [edit, setEdit] = useState<Draft | null>(null);
  const [drag, setDrag] = useState<{ id: string; y: number; m: number; moved: boolean } | null>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = dlg.current; if (!d) return; if (edit && !d.open) d.showModal(); if (!edit && d.open) d.close(); }, [edit]);
  if (!tl || setup) return <Setup today={today} initial={setup ? tl : undefined} onDone={() => setSetup(false)} />;

  const cy = Number(today.slice(0, 4)), cm = Number(today.slice(5, 7)) - 1, cd = Number(today.slice(8, 10));
  const years = Array.from({ length: tl.end - tl.start + 1 }, (_, i) => tl.start + i);
  const save = (p: Partial<Timeline>) => setTool("timeline", { ...tl, ...p });
  const put = (e: TlEvent) => save({ events: tl.events.some((x) => x.id === e.id) ? tl.events.map((x) => (x.id === e.id ? e : x)) : [...tl.events, e] });
  const addAt = (y: number, m: number) => setEdit({ id: newId(), y, m, title: "", kind: "other", isNew: true });
  const shown = (e: TlEvent) => (drag?.id === e.id ? { ...e, y: drag.y, m: drag.m } : e);
  const next = upcoming(tl, today, 3);

  // Drag a mark to another month or year; a click without moving opens it.
  const target = (x: number, y: number) => {
    const tr = document.elementsFromPoint(x, y).find((el) => el instanceof HTMLElement && el.dataset.year) as HTMLElement | undefined;
    if (!tr) return null;
    const r = tr.getBoundingClientRect();
    return { y: Number(tr.dataset.year), m: Math.min(11, Math.max(0, Math.floor(((x - r.left) / r.width) * 12))) };
  };
  const onDown = (e: React.PointerEvent, ev: TlEvent) => {
    if (e.button !== 0) return;
    let cur = { id: ev.id, y: ev.y, m: ev.m, moved: false };
    const sx = e.clientX, sy = e.clientY;
    const move = (p: PointerEvent) => {
      if (!cur.moved && Math.hypot(p.clientX - sx, p.clientY - sy) < 5) return;
      const t = target(p.clientX, p.clientY);
      cur = { ...cur, ...(t ?? {}), moved: true }; setDrag(cur);
    };
    const up = () => {
      removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up);
      if (cur.moved) { if (cur.y !== ev.y || cur.m !== ev.m) put({ ...ev, y: cur.y, m: cur.m }); } else setEdit({ ...ev });
      setDrag(null);
    };
    addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
  };
  const exportCal = () => downloadIcs(tl.events.filter((e) => e.kind !== "school" && !isPast(e, today)).map((e) => ({
    uid: `tl-${e.id}`, date: `${e.y}-${String(e.m + 1).padStart(2, "0")}-01`, title: e.title, desc: `${KIND[e.kind].name} · from your InterPass timeline${e.note ? `\n${e.note}` : ""}`,
  })), tl.title, "interpass-timeline.ics");

  const mark = (raw: TlEvent, lv: number) => {
    const e = shown(raw), school = e.kind === "school";
    return (
      <button key={e.id} className={`tlev${school ? " sch" : ""}${e.done ? " done" : ""}${isPast(e, today) ? " past" : ""}${drag?.id === e.id ? " drag" : ""}`}
        style={{ left: pct(e.m), "--c": KIND[e.kind].c, "--lv": lv } as React.CSSProperties}
        onPointerDown={(p) => onDown(p, raw)} onClick={(c) => c.stopPropagation()}
        onKeyDown={(k) => { if (k.key === "Enter" || k.key === " ") { k.preventDefault(); setEdit({ ...raw }); } }}
        aria-label={`${e.title}, ${MONTHS[e.m]} ${e.y}${e.done ? ", done" : ""}. Edit or drag to move`}>
        <span className="tllab">{e.title}</span>
        {school ? <i className="tltick" aria-hidden="true" /> : <svg className="tlx" viewBox="0 0 16 16" aria-hidden="true">{e.done ? <path d="M3 8.5l3.2 3L13 4.5" /> : <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />}</svg>}
      </button>
    );
  };

  return (
    <div className="tlwrap">
      <div className="panel tltools">
        <div className="tltitle">
          <input value={tl.title} onChange={(e) => save({ title: e.target.value.slice(0, 50) })} aria-label="Timeline title" />
          {kid && <span className="note">for {kid.name}</span>}
        </div>
        <div className="row">
          <button className="pri" onClick={() => addAt(cy, cm)}>+ Add a mark</button>
          <button className="ghost" onClick={exportCal}>Add to calendar</button>
          <button className="ghost" onClick={() => window.print()}>Print or save PDF</button>
          <button className="mini" onClick={() => setSetup(true)}>Start again</button>
        </div>
        <ul className="tllegend" aria-label="Key">{(Object.keys(KIND) as TlKind[]).filter((k) => k !== "school").map((k) => <li key={k} style={{ "--c": KIND[k].c } as React.CSSProperties}><svg className="tlx" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" /></svg>{KIND[k].name}</li>)}</ul>
        {next.length > 0 && <p className="tlnext"><b>Coming up:</b> {next.map((e) => `${e.title} (${MONTHS[e.m]}${e.y !== cy ? ` ${e.y}` : ""})`).join(" · ")}</p>}
      </div>

      <div className="tl" aria-label={`${tl.title} timeline`}>
        <div className="tlhead" aria-hidden="true"><span />{MONTHS.map((m, i) => <span key={m} className={i === cm ? "now" : ""}>{i === cm && <small>Now</small>}{m}</span>)}<span>Goals for the year</span></div>
        {years.map((y, i) => {
          // Row heights come from the saved marks, so rows don't jump while a mark is being dragged.
          const evs = tl.events.filter((e) => shown(e).y === y), { lv, n } = levels(tl.events.filter((e) => e.y === y));
          return (
            <div className="tlrow" key={y} style={{ "--n": n } as React.CSSProperties}>
              <b className={`tly${i % 2 ? " odd" : ""}`}>{y}</b>
              <div className="tltrack" data-year={y} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); addAt(y, Math.min(11, Math.floor(((e.clientX - r.left) / r.width) * 12))); }}
                title="Click an empty spot to add a mark">
                {MONTHS.map((m, j) => <i key={m} className="tlcol" style={{ left: `${(j / 12) * 100}%` }} aria-hidden="true" />)}
                <i className="tlline" aria-hidden="true" />
                {y === cy && <i className="tlnow" style={{ left: `${((cm + (cd - 1) / 31) / 12) * 100}%` }} aria-hidden="true" />}
                {evs.map((e) => mark(e, lv[e.id] ?? 0))}
              </div>
              <textarea className="tlgoal" rows={2} value={tl.goals[y] ?? ""} placeholder="Add a goal" aria-label={`Goals for ${y}`} maxLength={60}
                onChange={(e) => { const g = { ...tl.goals }; if (e.target.value) g[y] = e.target.value.replace(/\n/g, " "); else delete g[y]; save({ goals: g }); }} />
            </div>
          );
        })}
      </div>

      <ol className="tllist" aria-label={`${tl.title}, by year`}>
        {years.map((y) => (
          <li key={y}>
            <h3>{y}</h3>
            <input className="tlgoal" value={tl.goals[y] ?? ""} placeholder="Add a goal for the year" aria-label={`Goals for ${y}`} maxLength={60}
              onChange={(e) => { const g = { ...tl.goals }; if (e.target.value) g[y] = e.target.value; else delete g[y]; save({ goals: g }); }} />
            <ul>{tl.events.filter((e) => e.y === y).sort((a, b) => monthKey(a) - monthKey(b)).map((e) => (
              <li key={e.id}><button className={`tlitem${e.done ? " done" : ""}${isPast(e, today) ? " past" : ""}`} style={{ "--c": KIND[e.kind].c } as React.CSSProperties} onClick={() => setEdit({ ...e })}>
                <span className="mo">{MONTHS[e.m]}</span><i aria-hidden="true" /><span className={e.kind === "school" ? "sch" : ""}>{e.title}</span>{e.done && <span className="note">done</span>}
              </button></li>
            ))}</ul>
            <button className="mini" onClick={() => addAt(y, y === cy ? cm : 0)}>+ Add in {y}</button>
          </li>
        ))}
      </ol>

      <div className="row tlyears">
        <button className="mini" onClick={() => save({ end: tl.end + 1 })}>Add {tl.end + 1}</button>
        {tl.end > tl.start && <button className="mini" onClick={() => { const gone = tl.events.filter((e) => e.y === tl.end).length; if (!gone || confirm(`Remove ${tl.end} and its ${gone} marks?`)) save({ end: tl.end - 1, events: tl.events.filter((e) => e.y !== tl.end) }); }}>Remove {tl.end}</button>}
        <span className="note">Drag a mark to move it. Click an empty spot on a line to add one. Saved on this device for {kid ? kid.name : "this student"}.</span>
      </div>

      <dialog ref={dlg} className="tldlg" onClose={() => setEdit(null)} aria-label={edit?.isNew ? "Add a mark" : "Edit mark"}>
        {edit && (
          <form method="dialog" className="form" onSubmit={(e) => { e.preventDefault(); if (!edit.title.trim()) return; const { isNew: _n, ...ev } = edit; void _n; put({ ...ev, title: ev.title.trim() }); setEdit(null); }}>
            <h3>{edit.isNew ? "Add a mark" : "Edit mark"}</h3>
            <label>What<input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value.slice(0, 60) })} placeholder="e.g. IELTS, Summer school, Submit UCAS" autoFocus required /></label>
            <div className="row" style={{ gap: 10 }}>
              <label style={{ flex: 1 }}>Month<select value={edit.m} onChange={(e) => setEdit({ ...edit, m: Number(e.target.value) })}>{MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}</select></label>
              <label style={{ flex: 1 }}>Year<select value={edit.y} onChange={(e) => setEdit({ ...edit, y: Number(e.target.value) })}>{years.map((y) => <option key={y}>{y}</option>)}</select></label>
            </div>
            <label>Type<select value={edit.kind} onChange={(e) => setEdit({ ...edit, kind: e.target.value as TlKind })}>{(Object.keys(KIND) as TlKind[]).map((k) => <option key={k} value={k}>{KIND[k].name}</option>)}</select></label>
            <label>Note<textarea rows={2} value={edit.note ?? ""} maxLength={200} onChange={(e) => setEdit({ ...edit, note: e.target.value || undefined })} placeholder="Optional: details, links, who to ask" /></label>
            {!edit.isNew && <label className="cbx"><input type="checkbox" checked={!!edit.done} onChange={(e) => setEdit({ ...edit, done: e.target.checked })} /> Done</label>}
            <div className="row">
              <button className="pri" type="submit" disabled={!edit.title.trim()}>Save</button>
              <button className="ghost" type="button" onClick={() => setEdit(null)}>Cancel</button>
              {!edit.isNew && <button className="mini danger" type="button" style={{ marginLeft: "auto" }} onClick={() => { save({ events: tl.events.filter((x) => x.id !== edit.id) }); setEdit(null); }}>Delete</button>}
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}
