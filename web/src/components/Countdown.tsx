"use client";
import { dayCount, daysBetween, fmtParts } from "@/lib/dates";
import { useToday } from "@/lib/store";
import type { CalEvent } from "@/lib/types";

const upcoming = (events: CalEvent[], today: string) => events.filter((e) => daysBetween(today, e.date) >= 0);

export function Ticker({ events, serverToday }: { events: CalEvent[]; serverToday: string }) {
  const today = useToday(serverToday);
  return (
    <div className="ticker"><div className="wrap">
      <span className="live">Countdown</span>
      {upcoming(events, today).slice(0, 5).map((e) => (
        <span className="tk" key={e.id}><b>{dayCount(daysBetween(today, e.date))}</b> {e.title}</span>
      ))}
    </div></div>
  );
}

export function NextDeadline({ events, serverToday }: { events: CalEvent[]; serverToday: string }) {
  const today = useToday(serverToday);
  const up = upcoming(events, today)[0];
  if (!up) return null;
  const [d, m] = fmtParts(up.date), n = daysBetween(today, up.date);
  return (
    <div className="next">
      <b key={n}>{n} {n === 1 ? "day" : "days"}</b>
      <div><small>Next deadline · {d} {m}</small>{up.title}</div>
    </div>
  );
}
