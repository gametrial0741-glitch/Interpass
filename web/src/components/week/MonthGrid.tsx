"use client";
import { addDays } from "@/lib/week";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const monthOf = (iso: string) => iso.slice(0, 7);
export const shiftMonth = (ym: string, n: number) => { const [y, m] = ym.split("-").map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); return d.toISOString().slice(0, 7); };
export const monthName = (ym: string) => `${MONTHS[+ym.slice(5) - 1]} ${ym.slice(0, 4)}`;

/** A Monday-first month grid. `marked` days are filled; `dots` show a count; days are buttons when onPick is given. */
export function MonthGrid({ month, onMonth, today, marked, dots, titles, picked, onPick, dark, label }: {
  month: string; onMonth?: (m: string) => void; today: string; marked?: Set<string>; dots?: Record<string, number>; titles?: Record<string, string[]>;
  picked?: string; onPick?: (d: string) => void; dark?: boolean; label: string;
}) {
  const first = month + "-01", lead = (new Date(first + "T00:00:00Z").getUTCDay() + 6) % 7;
  const n = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5), 0)).getUTCDate();
  const cells = [...Array(lead).fill(""), ...Array.from({ length: n }, (_, i) => addDays(first, i))];
  return (
    <div className={`mgrid${dark ? " dark" : ""}${titles ? " wide" : ""}`}>
      <div className="mghead">
        {onMonth && <button className="mini" onClick={() => onMonth(shiftMonth(month, -1))} aria-label="Previous month">‹</button>}
        <b aria-live="polite">{monthName(month)}</b>
        {onMonth && month !== today.slice(0, 7) && <button className="chip sm" onClick={() => onMonth(today.slice(0, 7))}>This month</button>}
        {onMonth && <button className="mini" onClick={() => onMonth(shiftMonth(month, 1))} aria-label="Next month">›</button>}
      </div>
      <div className="mgdays" role="grid" aria-label={`${label}, ${monthName(month)}`}>
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i} className="mgw" aria-hidden="true">{d}</span>)}
        {cells.map((d, i) => {
          if (!d) return <span key={i} />;
          const cls = `mgd${marked?.has(d) ? " on" : ""}${d === today ? " today" : ""}${d === picked ? " picked" : ""}`;
          const k = dots?.[d] ?? 0;
          const ts = titles?.[d] ?? [];
          const inner = <>
            <span className="mgn">{+d.slice(8)}</span>{k > 0 && <i className="mgdot" aria-hidden="true" />}
            {ts.length > 0 && <span className="mgt" aria-hidden="true">{ts.slice(0, 2).map((x, j) => <em key={j}>{x}</em>)}{ts.length > 2 && <em className="more">+{ts.length - 2} more</em>}</span>}
          </>;
          const aria = `${+d.slice(8)} ${monthName(month)}${marked?.has(d) ? ", done" : ""}${k ? `, ${k} date${k > 1 ? "s" : ""}` : ""}${ts.length ? ": " + ts.join("; ") : ""}`;
          return onPick
            ? <button key={d} className={cls} aria-label={aria} aria-pressed={d === picked} onClick={() => onPick(d)}>{inner}</button>
            : <span key={d} className={cls} role="gridcell" aria-label={aria}>{inner}</span>;
        })}
      </div>
    </div>
  );
}
