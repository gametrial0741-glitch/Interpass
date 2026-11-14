const TH_MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Today's date in Thailand (ISO yyyy-mm-dd), independent of server timezone. */
export function todayBangkok(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(now);
}
/** Whole days from `from` to `to` (both ISO dates). */
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5);

/** [day, month, year] — Thai uses Buddhist Era year. */
export function fmtDate(iso: string, lang: "th" | "en"): [number, string, number] {
  const [y, m, d] = iso.split("-").map(Number);
  return lang === "th" ? [d, TH_MONTHS[m - 1], y + 543] : [d, EN_MONTHS[m - 1], y];
}
