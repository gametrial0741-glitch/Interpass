"use client";
import { daysBetween, fmtDate } from "@/lib/dates";
import { useToday, useUserState } from "@/lib/store";
import type { CalEvent } from "@/lib/types";
import { CalButton } from "../CalButton";
import { DeadlineRing } from "../DeadlineRing";

/** Every child's application deadlines plus followed dates, in one calendar file. */
export function ProfileCalendar({ events, serverToday }: { events: CalEvent[]; serverToday: string }) {
  const today = useToday(serverToday);
  const { state } = useUserState();
  const appsOf = (id: string) => (id === state.active ? state.tools.apps : state.toolsBy[id]?.apps) ?? [];
  const kids = state.profiles.length ? state.profiles : [{ id: state.active, name: "" }];
  const items = [
    ...kids.flatMap((p) => appsOf(p.id).map((a) => ({ uid: `app-${a.id}`, date: a.due, title: `${p.name ? p.name + ": " : ""}${a.name} deadline`, desc: "From the InterPass application tracker. Check the exact time on the official site." }))),
    ...events.filter((e) => state.follows.includes(e.id)).map((e) => ({ uid: `event-${e.id}`, date: e.date, title: e.title, desc: e.note })),
  ].filter((x) => daysBetween(today, x.date) >= 0).sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div className="panel">
      <h2>Deadlines in your phone calendar</h2>
      <p className="note">Application deadlines for every child plus the dates you follow. The file works with iPhone, Android, Google and Outlook calendars, with reminders 7 days and 1 day before.</p>
      {items.length === 0 ? <div className="empty">No upcoming deadlines yet. Add applications in the tracker or follow dates in the calendar.</div> : <>
        <div>{items.slice(0, 8).map((x) => (
          <div className="res" key={x.uid}><span><b>{x.title}</b><br /><span className="note">{fmtDate(x.date)}</span></span><DeadlineRing days={daysBetween(today, x.date)} size={44} /></div>
        ))}</div>
        {items.length > 8 && <p className="note" style={{ margin: 0 }}>+ {items.length - 8} more in the file</p>}
        <div><CalButton items={items} name="InterPass deadlines" label={`Add ${items.length} date${items.length > 1 ? "s" : ""} to my calendar`} className="pri" /></div>
      </>}
    </div>
  );
}
