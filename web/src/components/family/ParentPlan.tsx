"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { daysBetween, fmtDate } from "@/lib/dates";
import { downloadIcs, googleCalUrl, type CalItem } from "@/lib/ics";
import { careerById } from "@/lib/careers";
import { cleanSnap, forgetPlan, pack, REACTIONS, receivePlan, setParentName, siteBase, unpack, updatePlan, useParentState, type NotesBack, type ParentPlanEntry, type PlanSnap } from "@/lib/family";
import { useToday, type TlEvent, type TlView } from "@/lib/store";
import { blockColor, evLen, isPast, kindLook, lanes, monthKey, MONTHS } from "@/lib/timeline";
import { ShareLinks } from "./Family";
import { Schedule, type SchedItem } from "../Schedule";
import { Eyebrow } from "../Eyebrow";

const pad = (n: number) => String(n).padStart(2, "0");
const evDate = (e: TlEvent) => `${e.y}-${pad(e.m + 1)}-${pad(e.day ?? 1)}`;
const span = (e: TlEvent) => { const l = evLen(e); return l > 1 ? `${MONTHS[e.m]}–${MONTHS[e.m + l - 1]}` : `${e.day ? `${e.day} ` : ""}${MONTHS[e.m]}`; };
type Note = { r?: string; t?: string };

/** What a parent sees: a read-only copy of their child's plan, with 👍 and notes to send back. */
export function ParentPlan({ serverToday }: { serverToday: string }) {
  const today = useToday(serverToday);
  const ps = useParentState();
  const ids = Object.keys(ps.plans);
  const [sel, setSel] = useState("");
  const [status, setStatus] = useState<"" | "opening" | "bad" | "new">("");
  useEffect(() => {
    const check = () => {
    const h = location.hash; if (!h.startsWith("#p=")) return;
    setStatus("opening");
    unpack(h.slice(3)).then(cleanSnap).then((s) => {
      if (!s) { setStatus("bad"); return; }
      receivePlan(s, new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date()));
      setSel(s.id); setStatus("new");
      history.replaceState(null, "", location.pathname + location.search); // the plan is saved here now; a reload shouldn't re-import it
    }).catch(() => setStatus("bad"));
    };
    check(); addEventListener("hashchange", check); return () => removeEventListener("hashchange", check);
  }, []);
  const id = ps.plans[sel] ? sel : ids[0];
  const entry = id ? ps.plans[id] : undefined;

  if (status === "opening") return <div className="panel"><p style={{ margin: 0 }}>Opening the plan…</p></div>;
  return (
    <div className="pp">
      {status === "bad" && <div className="panel fimport warn" role="alert"><span className="fimpicon" aria-hidden="true">!</span><p style={{ margin: 0 }}>This link didn’t open. It may have been cut short when it was sent. Ask your child to share it again from their InterPass page.</p></div>}
      {ids.length > 1 && (
        <div className="pptabs" role="tablist" aria-label="Your children">
          {ids.map((k) => <button key={k} role="tab" aria-selected={k === id} onClick={() => setSel(k)}><span className="avatar">{ps.plans[k].snap.name.charAt(0).toUpperCase()}</span>{ps.plans[k].snap.name}</button>)}
        </div>
      )}
      {entry ? <PlanView key={entry.snap.id} e={entry} me={ps.me} today={today} fresh={status === "new"} /> : status !== "bad" && <Empty />}
    </div>
  );
}

function Empty() {
  return (
    <div className="panel ppempty">
      <Eyebrow trail={["Parent portal", "Plan"]} />
      <span className="qzicon" aria-hidden="true">👪</span>
      <h2>See your <em>child’s plan</em></h2>
      <ol className="ppsteps">
        <li>Your child opens <b>My page</b> on InterPass and taps <b>Share with parents</b>.</li>
        <li>They send you the link in LINE or by email.</li>
        <li>Open it on this phone or computer. Their timeline, careers and deadlines appear here, and stay here for next time.</li>
      </ol>
      <p className="note" style={{ margin: 0 }}>Nothing is stored on a server: the plan comes inside the link and is kept on this device.</p>
    </div>
  );
}

function PlanView({ e, me, today, fresh }: { e: ParentPlanEntry; me: string; today: string; fresh: boolean }) {
  const s = e.snap, tl = s.tl, view: TlView = { kinds: tl?.kinds };
  const [open, setOpen] = useState<TlEvent | null>(null);
  const [reply, setReply] = useState("");
  const [calMsg, setCalMsg] = useState("");
  const nowKey = Number(today.slice(0, 4)) * 12 + Number(today.slice(5, 7)) - 1;
  const age = daysBetween(s.at, today);
  const blocks = (tl?.events ?? []).filter((x) => x.kind !== "school");
  const notes = Object.entries(e.notes).filter(([, n]) => n.r || n.t);
  const future = blocks.filter((x) => !x.done && !isPast({ y: x.y, m: x.m + evLen(x) - 1 }, today) && !(x.day && evDate(x) < today));
  const gcal = (k: string, date: string, title: string) => (
    <a className="schg" href={googleCalUrl({ uid: k, date, title: `${s.name}: ${title}` })} target="_blank" rel="noopener noreferrer" aria-label={`Add ${title} to Google Calendar`} title="Add to Google Calendar">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 2v4M16 2v4M3 9h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM12 12v6M9 15h6" /></svg>
    </a>
  );
  const soon: SchedItem[] = [
    ...future.filter((x) => monthKey(x) <= nowKey + 3).map((x): SchedItem => {
      const n = e.notes[x.id], len = evLen(x);
      return {
        k: x.id, date: evDate(x), exact: !!x.day, title: x.title, kind: x.kind, color: blockColor(view, x), emoji: x.icon,
        sub: [kindLook(view, x.kind).name, len > 1 ? `${span(x)} ${x.y}` : "", x.ref ? "📌 Official date" : ""].filter(Boolean).join(" · "),
        status: n && (n.r || n.t) ? <>{n.r ?? "💬"} Your note{n.t ? `: ${n.t.slice(0, 50)}${n.t.length > 50 ? "…" : ""}` : ""}</> : undefined,
        onOpen: () => setOpen(x), openLabel: `${x.title}: react or leave a note`,
        action: gcal(x.id, evDate(x), x.title),
      };
    }),
    ...(s.apps ?? []).filter((a) => a.due >= today && daysBetween(today, a.due) <= 120).map((a): SchedItem => ({
      k: `app:${a.name}:${a.due}`, date: a.due, exact: true, title: `${a.name} deadline`, kind: "app", color: "var(--coral)",
      sub: `Application tracker · ${a.done} step${a.done === 1 ? "" : "s"} done`, action: gcal(`app:${a.name}`, a.due, `${a.name} deadline`),
    })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  const cal: CalItem[] = [
    ...future.map((x) => ({ uid: `pp-${s.id}-${x.id}`, date: evDate(x), title: `${s.name}: ${x.title}`, desc: `${kindLook(view, x.kind).name}${x.day ? "" : ` · ${span(x)} ${x.y} (no exact day set)`} · from ${s.name}’s InterPass plan${x.note ? `\n${x.note}` : ""}` })),
    ...(s.apps ?? []).filter((a) => a.due >= today).map((a) => ({ uid: `pp-${s.id}-app-${a.due}-${a.name.slice(0, 20)}`, date: a.due, title: `${s.name}: ${a.name} deadline`, desc: "Application deadline. Check the exact time on the official site." })),
  ];
  const makeReply = async () => {
    const back: NotesBack = { v: 1, id: s.id, from: me.trim() || "Mum or Dad", at: today, msg: e.msg?.trim() || undefined,
      n: notes.map(([k, n]) => ({ e: k, title: blocks.find((b) => b.id === k)?.title ?? "", ...n })) };
    setReply(`${siteBase()}my#notes=${await pack(back)}`);
    updatePlan(s.id, (p) => ({ ...p, sent: today }));
  };
  const careers = s.careers.map(careerById).filter(Boolean);
  return (
    <>
      <header className={`panel pphead${fresh ? " fresh" : ""}`}>
        <span className="avatar big">{s.name.charAt(0).toUpperCase()}</span>
        <div>
          <Eyebrow trail={["Parent portal", "Plan"]} today={today} /><h2><em>{s.name}</em>’s plan</h2>
          <p className="note" style={{ margin: 0 }}>{[s.year, s.cur].filter(Boolean).join(" · ")}{s.year || s.cur ? " · " : ""}shared {fmtDate(s.at)}{fresh ? " · just opened" : ""}</p>
        </div>
        {age > 30 && <p className="ppstale" role="note">This copy is {age} days old. Ask {s.name} to share again to see the latest plan.</p>}
      </header>

      <div className="ppgrid">
        <Schedule eyebrow="Coming up" title="The next 3 months" items={soon} today={today} empty={`Nothing on ${s.name}’s plan in the next 3 months.`}>
          <div className="ppcal">
            <button className="pri" disabled={!cal.length} onClick={() => setCalMsg(downloadIcs(cal, `${s.name}’s plan`, `interpass-${s.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "plan"}.ics`) ? "Calendar file saved. Open it to add the dates." : "Your browser blocked the download.")}>🔔 Add all {cal.length} dates to my calendar</button>
            <p className="note" style={{ margin: 0 }}>{calMsg || `Your phone calendar will remind you 7 days before and the day before each one. Tap a row to react or leave ${s.name} a note.`}</p>
          </div>
        </Schedule>

        <section className="panel ppside">
          <h3>Careers {s.name} likes</h3>
          {careers.length ? <ul className="ppcareers">{careers.map((c) => c && <li key={c.id}><Link href={`/careers/${c.id}`}>{c.icon} {c.name}</Link></li>)}</ul> : <p className="note" style={{ margin: 0 }}>None picked yet, or not shared.</p>}
          {s.quiz?.length ? <p style={{ margin: 0 }}><b>Career quiz:</b> {s.quiz.map(([id, pct]) => `${careerById(id)?.name} ${pct}%`).join(" · ")}</p> : null}
          {s.apps?.length ? <>
            <h3>Applications</h3>
            <ul className="ppapps">{s.apps.map((a) => <li key={a.name + a.due}><b>{a.name}</b><span className="note">{fmtDate(a.due)} · {daysBetween(today, a.due)} days · {a.done} steps done</span></li>)}</ul>
          </> : null}
          <Link className="lnk" href="/parents">Costs, English scores and dates for parents →</Link>
        </section>
      </div>

      {tl ? <Board s={s} view={view} today={today} notes={e.notes} onOpen={setOpen} /> : <div className="panel"><p className="note" style={{ margin: 0 }}>{s.name} didn’t include a timeline in this link.</p></div>}

      <section className="panel ppreply" aria-labelledby="ppreply">
        <h3 id="ppreply">Send your notes to {s.name}</h3>
        <p style={{ margin: 0 }}>{notes.length ? `You’ve added ${notes.length} note${notes.length > 1 ? "s" : ""} on blocks.` : "Tap any block on the timeline to give a 👍 or write a note."} They stay on this device until you send them.</p>
        <div className="f2 form">
          <label>Your name<input value={me} maxLength={30} placeholder="e.g. Mum, Dad, Khun Mae" onChange={(x) => { setParentName(x.target.value); setReply(""); }} /></label>
          <label style={{ gridColumn: "1/-1" }}>A message for {s.name} (optional)<textarea rows={2} maxLength={500} value={e.msg ?? ""} placeholder="e.g. Great plan! Let’s talk about the summer school this weekend." onChange={(x) => { updatePlan(s.id, (p) => ({ ...p, msg: x.target.value || undefined })); setReply(""); }} /></label>
        </div>
        {reply ? <ShareLinks url={reply} subject={`Notes on your InterPass plan`} text={`${me.trim() || "I"} left notes on your InterPass plan. Open this to see them:`} />
          : <button className="pri" disabled={!notes.length && !e.msg?.trim()} onClick={makeReply}>Make a reply link</button>}
        {e.sent && !reply && <p className="note" style={{ margin: 0 }}>Last sent {fmtDate(e.sent)}.</p>}
      </section>

      <p className="note ppfoot">This is a copy of {s.name}’s plan from {fmtDate(s.at)}, kept on this device only. Changes {s.name} makes later show up when they share a new link. <button className="mini danger" onClick={() => { if (confirm(`Remove ${s.name}’s plan and your notes from this device?`)) forgetPlan(s.id); }}>Remove from this device</button></p>

      <NoteDialog ev={open} name={s.name} view={view} note={open ? e.notes[open.id] : undefined}
        onSave={(n) => { if (open) updatePlan(s.id, (p) => { const notes = { ...p.notes }; if (n.r || n.t) notes[open.id] = n; else delete notes[open.id]; return { ...p, notes }; }); setReply(""); setOpen(null); }}
        onClose={() => setOpen(null)} />
    </>
  );
}

/** The timeline, read-only: the same blocks the student sees. Tapping one opens the note dialog. */
function Board({ s, view, today, notes, onOpen }: { s: PlanSnap; view: TlView; today: string; notes: Record<string, Note>; onOpen: (e: TlEvent) => void }) {
  const tl = s.tl!;
  const cy = Number(today.slice(0, 4)), cm = Number(today.slice(5, 7)) - 1, cd = Number(today.slice(8, 10));
  const years = Array.from({ length: tl.end - tl.start + 1 }, (_, i) => tl.start + i);
  const badge = (e: TlEvent) => { const n = notes[e.id]; return n && (n.r || n.t) ? <span className="tlbn" aria-label="You left a note">{n.r ?? "💬"}</span> : null; };
  const key = (k: React.KeyboardEvent, e: TlEvent) => { if (k.key === "Enter" || k.key === " ") { k.preventDefault(); onOpen(e); } };
  return (
    <section className="tlwrap st-soft sz-compact nogoal ppboard" aria-label={`${s.name}’s timeline`}>
      <div className="ppbhead"><h3>{tl.title}</h3><span className="note">Tap a block to react or leave a note</span></div>
      <div className="tl">
        <div className="tlhead" aria-hidden="true"><span />{MONTHS.map((m, i) => <span key={m} className={i === cm ? "now" : ""}>{i === cm && <small>Now</small>}{m}</span>)}</div>
        {years.map((y, ri) => {
          const evs = tl.events.filter((e) => e.y === y), { lv, n } = lanes(evs.filter((e) => e.kind !== "school"));
          return (
            <div className="tlrow" key={y} style={{ "--h": `${34 + n * 34}px` } as React.CSSProperties}>
              <div className="tlyc"><b className={`tly${ri % 2 ? " odd" : ""}`}>{y}</b>{tl.goals[y] && <small className="ppgoal">{tl.goals[y]}</small>}</div>
              <div className="tltrack" data-year={y}>
                {MONTHS.map((m, j) => <i key={m} className={`tlcol${j % 2 ? "" : " alt2"}`} style={{ left: `${(j / 12) * 100}%` }} aria-hidden="true" />)}
                {y === cy && <i className="tlnow" style={{ left: `${((cm + (cd - 1) / 31) / 12) * 100}%` }} aria-hidden="true" />}
                {evs.map((e, i) => {
                  const school = e.kind === "school", len = evLen(e);
                  const style = { left: `${(e.m / 12) * 100}%`, width: school ? undefined : `calc(${(len / 12) * 100}% - 4px)`, top: school ? 0 : 26 + (lv[e.id] ?? 0) * 34, "--c": blockColor(view, e), "--i": Math.min(i, 14) } as React.CSSProperties;
                  const cls = `tlb${school ? " sch" : ""}${e.ref ? " off" : ""}${e.done ? " done" : ""}${isPast({ y: e.y, m: e.m + len - 1 }, today) ? " past" : ""}`;
                  return school ? <div key={e.id} className={cls} style={style} title={`${e.title} · ${span(e)} ${e.y}`}><span className="tlbt">{e.title}</span></div> : (
                    <div key={e.id} className={cls} style={style} role="button" tabIndex={0} onClick={() => onOpen(e)} onKeyDown={(k) => key(k, e)}
                      title={`${e.title} · ${span(e)} ${e.y}${e.note ? `\n${e.note}` : ""}`} aria-label={`${e.title}, ${span(e)} ${e.y}, ${kindLook(view, e.kind).name}${e.done ? ", done" : ""}. Open to react or leave a note.`}>
                      {e.icon && <span className="tlbi" aria-hidden="true">{e.icon}</span>}
                      <span className="tlbt">{e.title}</span>
                      {e.done && <svg className="tlbok" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" /></svg>}
                      {badge(e)}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <ol className="tllist">
        {years.map((y) => (
          <li key={y}>
            <h3>{y}</h3>
            {tl.goals[y] && <p className="ppgoal">🎯 {tl.goals[y]}</p>}
            <ul>{tl.events.filter((e) => e.y === y).sort((a, b) => monthKey(a) - monthKey(b)).map((e) => (
              <li key={e.id} className={`tlcard${e.kind === "school" ? " sch" : ""}${e.done ? " done" : ""}${isPast(e, today) ? " past" : ""}`} style={{ "--c": blockColor(view, e) } as React.CSSProperties}>
                {e.kind === "school" ? <div className="tlcard-b"><span className="mo">{span(e)}</span><span className="tt">{e.title}</span></div> : (
                  <button className="tlcard-b" onClick={() => onOpen(e)}>
                    <span className="mo">{span(e)}</span>
                    <span className="tt">{e.icon ? `${e.icon} ` : ""}{e.title}{e.done ? " ✓" : ""}{e.ref ? <span className="tloff" title="Official date"> 📌</span> : null}</span>
                  </button>
                )}
                {badge(e)}
              </li>
            ))}</ul>
          </li>
        ))}
      </ol>
    </section>
  );
}

function NoteDialog({ ev, name, view, note, onSave, onClose }: { ev: TlEvent | null; name: string; view: TlView; note?: Note; onSave: (n: Note) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [d, setD] = useState<Note>({});
  useEffect(() => { const x = ref.current; if (!x) return; if (ev) { setD(note ?? {}); if (!x.open) x.showModal(); } else if (x.open) x.close(); }, [ev]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <dialog ref={ref} className="tldlg ppdlg" onClose={onClose} aria-label={ev ? ev.title : "Block"}>
      {ev && (
        <form className="form" onSubmit={(x) => { x.preventDefault(); onSave({ r: d.r, t: d.t?.trim() || undefined }); }}>
          <div className="tldlg-prev" style={{ "--c": blockColor(view, ev) } as React.CSSProperties} aria-hidden="true">
            <div className={`tlb${ev.done ? " done" : ""}`} style={{ position: "relative", width: `${Math.max(30, (evLen(ev) / 12) * 100)}%` }}>{ev.icon && <span className="tlbi">{ev.icon}</span>}<span className="tlbt">{ev.title}</span></div>
          </div>
          <h3>{ev.title}</h3>
          <p className="note" style={{ margin: 0 }}>{span(ev)} {ev.y} · {kindLook(view, ev.kind).name}{ev.done ? " · ✓ Done" : ""}{ev.ref ? " · 📌 Official date" : ""}</p>
          {ev.note && <p className="ppnote">{ev.note}</p>}
          <div className="ppreact" role="group" aria-label="React">
            {REACTIONS.map((r) => <button key={r} type="button" aria-pressed={d.r === r} onClick={() => setD({ ...d, r: d.r === r ? undefined : r })} aria-label={{ "👍": "Good", "❤️": "Love it", "💪": "You can do it", "❓": "Let’s talk about this" }[r]}>{r}</button>)}
          </div>
          <label>Note for {name}<textarea rows={3} maxLength={300} value={d.t ?? ""} onChange={(x) => setD({ ...d, t: x.target.value })} placeholder="e.g. Proud of you! Shall we book the test this weekend?" /></label>
          <div className="row">
            <button className="pri" type="submit">Save</button>
            <button className="ghost" type="button" onClick={onClose}>Cancel</button>
            {(note?.r || note?.t) && <button className="mini danger" type="button" style={{ marginLeft: "auto" }} onClick={() => onSave({})}>Remove my note</button>}
          </div>
        </form>
      )}
    </dialog>
  );
}

/** On /parents: the children's plans saved on this device, or how to get one. */
export function ParentPlansCard() {
  const ps = useParentState();
  const list = Object.values(ps.plans);
  return (
    <div className="panel ppcard">
      <span className="qzicon" aria-hidden="true">👪</span>
      <div>
        <h2>See your child’s plan</h2>
        {list.length ? <p style={{ margin: 0 }}>Saved on this device: {list.map((p, i) => <span key={p.snap.id}>{i ? ", " : ""}<b>{p.snap.name}</b> <span className="note">(shared {fmtDate(p.snap.at)})</span></span>)}</p>
          : <p style={{ margin: 0 }}>Ask your child to tap <b>Share with parents</b> on their InterPass page. You’ll see their timeline, the careers they like and their deadlines, and you can cheer them on with a 👍 or a note.</p>}
      </div>
      <Link className="pri ppgo" href="/parents/plan">{list.length ? "Open" : "How it works"}</Link>
    </div>
  );
}
