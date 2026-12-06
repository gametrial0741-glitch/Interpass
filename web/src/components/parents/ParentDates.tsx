"use client";
import { daysBetween, fmtDate } from "@/lib/dates";
import { useToday } from "@/lib/store";
import { CalButton } from "../CalButton";
import { DeadlineRing } from "../DeadlineRing";

export interface PDate { date: string; title: string; note: string; why: string }

export function ParentDates({ items, serverToday }: { items: PDate[]; serverToday: string }) {
  const today = useToday(serverToday);
  const xs = items.filter((x) => x.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div className="panel" id="dates">
      <h2>Dates for parents</h2>
      <p className="note">The deadlines where your signature, money or documents are usually needed.</p>
      {xs.length === 0 && <div className="empty">No upcoming dates.</div>}
      <div><CalButton items={xs.map((x) => ({ uid: `parent-${x.date}-${x.title.length}`, date: x.date, title: x.title, desc: [x.note, x.why].filter(Boolean).join(". ") }))} name="InterPass: dates for parents" label="Add these dates to my calendar" /></div>
      {xs.map((x) => (
        <div className="res" key={x.date + x.title}>
          <span><b>{x.title}</b><br /><span className="note">{fmtDate(x.date)}{x.note ? ` · ${x.note}` : ""}</span><br /><span style={{ fontSize: 14 }}>{x.why}</span></span>
          <DeadlineRing days={daysBetween(today, x.date)} span={250} />
        </div>
      ))}
    </div>
  );
}
