"use client";
import { Fragment, useState } from "react";
import type { TlKind } from "@/lib/store";

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
/** Line icons (24×24, stroke) for each kind of item. */
const ICON: Record<TlKind | "app", string> = {
  exam: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h4",
  apply: "M22 2 11 13M22 2l-7 20-4-9-9-4z",
  test: "M9 3h6v3H9zM8 4.5H6a1 1 0 0 0-1 1V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V5.5a1 1 0 0 0-1-1h-2M9 14l2 2 4-4",
  activity: "M5 21V4M5 4h12l-2.5 4L17 12H5",
  reading: "M2 5h7a3 3 0 0 1 3 3v12a2.5 2.5 0 0 0-2.5-2.5H2zM22 5h-7a3 3 0 0 0-3 3v12a2.5 2.5 0 0 1 2.5-2.5H22z",
  other: "M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.6l-5.3 2.8 1.2-6-4.5-4.1 6-.7z",
  school: "M3 9l9-5 9 5-9 5zM7 11.5V16c3 2.5 7 2.5 10 0v-4.5",
  app: "M8 2v4M16 2v4M3 9h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM12 13v3l2 1",
};

export interface SchedItem {
  k: string; date: string; exact: boolean; // exact = a real day; otherwise only the month is known
  title: string; sub?: string; kind: TlKind | "app"; color: string; emoji?: string;
  status?: React.ReactNode;                // a coloured third line, e.g. "👍 Your note"
  onOpen?: () => void; openLabel?: string; // tapping the title
  action?: React.ReactNode;                // small button on the far right
}

const when = (date: string, today: string, exact: boolean) => {
  if (!exact) {
    const dm = (Number(date.slice(0, 4)) - Number(today.slice(0, 4))) * 12 + Number(date.slice(5, 7)) - Number(today.slice(5, 7));
    return { t: dm <= 0 ? "This month" : dm === 1 ? "Next month" : `In ${MONTH[Number(date.slice(5, 7)) - 1]}`, soon: false };
  }
  const d = Math.round((Date.parse(date) - Date.parse(today)) / 864e5);
  return { t: d <= 0 ? "Today" : d === 1 ? "Tomorrow" : `In ${d} days`, soon: d <= 7 };
};

/** A schedule-style list: big day number, icon in a tinted square, title and details, countdown on the right. Grouped by month. */
export function Schedule({ eyebrow, title, items, today, limit = 6, empty, children }: {
  eyebrow: string; title: string; items: SchedItem[]; today: string; limit?: number; empty: string; children?: React.ReactNode;
}) {
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, limit);
  let lastMonth = "";
  return (
    <section className="sched" aria-label={title}>
      <div className="schhead">
        <div><p className="eyebrow">{eyebrow}</p><h3>{title}</h3></div>
        {items.length > 0 && <span className="schpill">{shown.length} of {items.length}</span>}
      </div>
      {items.length ? (
        <ul className="schlist">
          {shown.map((x, i) => {
            const m = x.date.slice(0, 7), head = m !== lastMonth; lastMonth = m;
            const w = when(x.date, today, x.exact), mi = Number(x.date.slice(5, 7)) - 1;
            const T = x.onOpen ? "button" : "span";
            return (
              <Fragment key={x.k}>
                {head && <li className="schmon" aria-hidden="true">{MONTH[mi]} {x.date.slice(0, 4)}</li>}
                <li className="schrow" style={{ "--c": x.color, "--i": Math.min(i, 10) } as React.CSSProperties}>
                  <span className="schd">
                    {x.exact ? <><b>{x.date.slice(8)}</b><small>{WD[new Date(x.date + "T00:00:00Z").getUTCDay()]}</small></>
                      : <><b className="mo">{MON[mi]}</b><small>any day</small></>}
                  </span>
                  <span className="schi" aria-hidden="true">{x.emoji ? <span className="emo">{x.emoji}</span> : <svg viewBox="0 0 24 24"><path d={ICON[x.kind]} /></svg>}</span>
                  <T className="scht" {...(x.onOpen ? { type: "button" as const, onClick: x.onOpen, "aria-label": x.openLabel } : {})}>
                    <b>{x.title}</b>
                    {x.sub && <small>{x.sub}</small>}
                    {x.status && <em>{x.status}</em>}
                  </T>
                  <span className={`schr${w.soon ? " soon" : ""}`}>{w.t}</span>
                  {x.action}
                </li>
              </Fragment>
            );
          })}
        </ul>
      ) : <p className="note schempty">{empty}</p>}
      {items.length > limit && <button type="button" className="mini schmore" onClick={() => setAll(!all)} aria-expanded={all}>{all ? "Show fewer" : `Show all ${items.length}`}</button>}
      {children}
    </section>
  );
}
