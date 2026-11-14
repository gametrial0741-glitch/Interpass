"use client";
import { daysBetween, fmtDate } from "@/lib/dates";
import { UI } from "@/lib/i18n";
import { useToday } from "@/lib/store";
import type { CalEvent, Lang } from "@/lib/types";

const upcoming = (events: CalEvent[], today: string) => events.filter((e) => daysBetween(today, e.date) >= 0);

export function Ticker({ events, lang, serverToday }: { events: CalEvent[]; lang: Lang; serverToday: string }) {
  const today = useToday(serverToday), t = UI[lang];
  return (
    <div className="ticker"><div className="wrap">
      <span className="live">{t.countdown}</span>
      {upcoming(events, today).slice(0, 5).map((e) => (
        <span className="tk" key={e.id}><b>{t.inDays(daysBetween(today, e.date))}</b> {e.title}</span>
      ))}
    </div></div>
  );
}

export function NextDeadline({ events, lang, serverToday }: { events: CalEvent[]; lang: Lang; serverToday: string }) {
  const today = useToday(serverToday), t = UI[lang];
  const up = upcoming(events, today)[0];
  if (!up) return null;
  const [d, m] = fmtDate(up.date, lang);
  return (
    <div className="next">
      <b>{daysBetween(today, up.date)} {lang === "th" ? "วัน" : "days"}</b>
      <div><small>{t.nextDeadline} · {d} {m}</small>{up.title}</div>
    </div>
  );
}
