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
