const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Today's date in Thailand (ISO yyyy-mm-dd), independent of server timezone. */
export const todayBangkok = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(now);
/** Whole days from `from` to `to` (both ISO dates). */
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5);
/** [13, "Jan", 2027] — CE year, English months (brief §15). */
export function fmtParts(iso: string): [number, string, number] {
  const [y, m, d] = iso.split("-").map(Number);
  return [d, MONTHS[m - 1], y];
}
export const fmtDate = (iso: string) => fmtParts(iso).join(" ");
/** Monday of the week containing `iso` (missions reset every Monday). */
export function weekStart(iso: string) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
export const ago = (n: number) =>
  n <= 0 ? "Today" : n === 1 ? "Yesterday" : n < 30 ? `${n} days ago` : Math.round(n / 30) === 1 ? "1 month ago" : `${Math.round(n / 30)} months ago`;
export const daysLeft = (n: number) => (n === 0 ? "Today" : n === 1 ? "1 day left" : `${n} days left`);
export const dayCount = (n: number) => (n === 0 ? "Today" : n === 1 ? "1 day" : `${n} days`);

/** Offset of `tz` from UTC in ms at instant `t`. */
function tzOffset(tz: string, t: number) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
    .formatToParts(new Date(t)).map((x) => [x.type, x.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - t;
}
/** Wall-clock "yyyy-mm-ddThh:mm" in `tz` → UTC ms (handles daylight saving). */
export function zonedToUtc(local: string, tz: string) {
  const [d, t = "00:00"] = local.split("T");
  const [y, m, dd] = d.split("-").map(Number), [hh, mm] = t.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, dd, hh, mm);
  let utc = guess - tzOffset(tz, guess);
  utc = guess - tzOffset(tz, utc);
  return utc;
}
/** UTC ms → { date: "yyyy-mm-dd", time: "hh:mm" } in Thailand. */
export function inBangkok(utc: number) {
  const s = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(utc));
  const [date, time] = s.split(" ");
  return { date, time };
}
/** "Mon" etc. for an ISO date. */
export const weekday = (iso: string) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(iso + "T00:00:00Z").getUTCDay()];
