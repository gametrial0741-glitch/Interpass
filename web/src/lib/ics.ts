// Calendar export: an .ics file any phone calendar can import, and a Google Calendar link. Built in the browser; nothing is sent anywhere.
export interface CalItem { uid: string; date: string; title: string; desc?: string; url?: string }

const ymd = (iso: string) => iso.replaceAll("-", "");
const nextDay = (iso: string) => { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/[;,]/g, (m) => "\\" + m).replace(/\r?\n/g, "\\n");
/** Lines over 75 characters are folded, as the iCalendar format requires. */
const fold = (line: string) => line.length <= 74 ? line : line.match(/.{1,73}/g)!.join("\r\n ");

export function icsText(items: CalItem[], name: string) {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const out = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//InterPass//Deadlines//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", `X-WR-CALNAME:${esc(name)}`];
  for (const e of items) {
    out.push("BEGIN:VEVENT", `UID:${e.uid}@interpass`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${ymd(e.date)}`, `DTEND;VALUE=DATE:${ymd(nextDay(e.date))}`,
      `SUMMARY:${esc(e.title)}`, ...(e.desc ? [`DESCRIPTION:${esc(e.desc)}`] : []), ...(e.url ? [`URL:${e.url}`] : []),
      // reminders at 09:00 seven days before and the day before
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(e.title)} in 7 days`, "TRIGGER:-P6DT15H", "END:VALARM",
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(e.title)} tomorrow`, "TRIGGER:-PT15H", "END:VALARM", "END:VEVENT");
  }
  out.push("END:VCALENDAR");
  return out.map(fold).join("\r\n") + "\r\n";
}

/** Saves an .ics file. Returns false if the browser blocked it. */
export function downloadIcs(items: CalItem[], name: string, file = "interpass-deadlines.ics") {
  try {
    const url = URL.createObjectURL(new Blob([icsText(items, name)], { type: "text/calendar;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: file });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
  } catch { return false; }
}

export const googleCalUrl = (e: CalItem) =>
  "https://calendar.google.com/calendar/render?" + new URLSearchParams({ action: "TEMPLATE", text: e.title, dates: `${ymd(e.date)}/${ymd(nextDay(e.date))}`, details: e.desc ?? "" }).toString();

/** A daily repeating reminder at a Thai time ("19:30"), with an alert when it starts. Thailand has no daylight saving, so UTC = Thai time − 7 h. */
export function dailyIcs(time: string, title: string, desc: string, url: string, startDate: string) {
  const [h, m] = time.split(":").map(Number);
  const d = new Date(`${startDate}T00:00:00Z`); d.setUTCHours(h - 7, m);
  const t = d.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//InterPass//Daily//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT", `UID:daily-${startDate}-${time.replace(":", "")}@interpass`, `DTSTAMP:${stamp}`, `DTSTART:${t}`, "DURATION:PT15M", "RRULE:FREQ=DAILY",
    `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(desc)}`, `URL:${url}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(title)}`, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
export function downloadText(text: string, file: string) {
  try {
    const url = URL.createObjectURL(new Blob([text], { type: "text/calendar;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: file });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
  } catch { return false; }
}
