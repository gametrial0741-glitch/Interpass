"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { ChildProfile, TlEvent, Timeline } from "@/lib/store";
import { CYCLE, changed, entryYear, fmtDay, officialDates, relevance, studentYear, toBlock, type OffDate } from "@/lib/official";
import adm from "../../../../data/admissions-tests.json";

/** Picks official dates to add to the timeline, and updates ones that have moved. */
export function OfficialDates({ tl, kid, careers, today, onAdd, onUpdate, onClose }: {
  tl: Timeline; kid: ChildProfile | null; careers: string[]; today: string;
  onAdd: (b: TlEvent[]) => void; onUpdate: (pairs: { e: TlEvent; d: OffDate }[]) => void; onClose: () => void;
}) {
  const all = useMemo(() => officialDates().filter((d) => (d.end ?? d.date) >= today), [today]);
  const have = new Set(tl.events.map((e) => e.ref).filter(Boolean));
  const yearNow = studentYear(kid, tl);
  const rel = (d: OffDate) => relevance(d, { kid, careers, ib: /IB/.test(kid?.curriculum ?? "") || tl.route === "ib", yearNow, today });
  const mine = all.filter((d) => rel(d).suggest), more = all.filter((d) => !rel(d).suggest);
  const [pick, setPick] = useState<Set<string>>(() => new Set(mine.filter((d) => !have.has(d.ref)).map((d) => d.ref)));
  const moved = changed(tl, officialDates());
  const entry = Number(kid?.entry) || (yearNow ? entryYear(yearNow, today) : 0);
  const tog = (r: string) => setPick((p) => { const n = new Set(p); if (n.has(r)) n.delete(r); else n.add(r); return n; });
  const item = (d: OffDate, i: number) => {
    const on = have.has(d.ref), r = rel(d);
    return (
      <li key={d.ref} className={`offi${on ? " have" : ""}`} style={{ "--i": Math.min(i, 12) } as React.CSSProperties}>
        <label className="cbx">
          <input type="checkbox" disabled={on} checked={on || pick.has(d.ref)} onChange={() => tog(d.ref)} />
          <span className="offd">{fmtDay(d.date).replace(/ \d{4}$/, "")}<small>{d.date.slice(0, 4)}</small></span>
          <span className="offt"><b>{d.title}</b><small>{d.end ? `Until ${fmtDay(d.end)} · ` : ""}{d.src}{r.why ? ` · ${r.why}` : ""}{!r.inCycle && d.cycle ? ` · for ${CYCLE} entry` : ""}</small></span>
          {on && <span className="offok">On your timeline</span>}
        </label>
      </li>
    );
  };
  return (
    <div className="offwrap">
      <div className="offhead">
        <h3>📌 Official dates</h3>
        <p className="note" style={{ margin: 0 }}>From admissions test websites and the InterPass dates calendar, checked {fmtDay(adm.checked)}. Each one is added as a block with a small dot in its corner, and the exact day and source in its note.</p>
      </div>
      {moved.length > 0 && (
        <div className="offwarn" role="status">
          <b>{moved.length} date{moved.length > 1 ? "s have" : " has"} changed since you added {moved.length > 1 ? "them" : "it"}</b>
          <ul>{moved.map(({ e, d }) => <li key={e.id}>{e.title}: now {fmtDay(d.date)}</li>)}</ul>
          <button className="pri" onClick={() => onUpdate(moved)}>Update {moved.length > 1 ? "them" : "it"}</button>
        </div>
      )}
      <section>
        <h4>Suggested for {kid ? kid.name : "you"}</h4>
        {mine.length ? <ul className="offlist">{mine.map(item)}</ul> : (
          <p className="offnone">
            {entry && entry !== CYCLE
              ? <>Official dates out now are for students starting university in {CYCLE}. You’re aiming for {entry}, so your dates aren’t published yet. You can still add some below to see when things usually happen.</>
              : <>Nothing matches yet. Add your countries and course on your <Link className="lnk" href="/profile">profile</Link>, or pick careers on <Link className="lnk" href="/careers">Careers</Link>, and we’ll suggest the right tests and deadlines.</>}
          </p>
        )}
      </section>
      {more.length > 0 && (
        <details className="offmore">
          <summary>More dates ({more.length})</summary>
          <ul className="offlist">{more.map(item)}</ul>
        </details>
      )}
      <div className="row offfoot">
        <button className="pri" disabled={!pick.size} onClick={() => onAdd(all.filter((d) => pick.has(d.ref)).map(toBlock))}>Add {pick.size || ""} to my timeline</button>
        <button className="ghost" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
