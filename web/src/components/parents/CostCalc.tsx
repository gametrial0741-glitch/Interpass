"use client";
import { CTRY } from "@/lib/taxonomy";
import { CountUp } from "@/lib/motion";
import { activeProfile, useUserState } from "@/lib/store";

export interface CostCountry {
  cur: string; sym: string; rate: number; rateNote: string; living: Record<string, number>; months: number; livingNote: string;
  tuition: number; oneOff: { name: string; amt: number }[]; yearly: { name: string; amt: number }[]; visaFunds?: boolean;
  src: { name: string; url: string }[];
}
const baht = (n: number) => "฿" + Math.round(n).toLocaleString("en-US");
const SEG = ["var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)", "var(--c5)", "var(--c6)"];
const num = (n: number) => Math.round(n).toLocaleString("en-US");

export function CostCalc({ countries, checked, rateSource }: { countries: Record<string, CostCountry>; checked: string; rateSource: { name: string; url: string } }) {
  const { state, setTool } = useUserState();
  const fresh = (k: string) => { const c = countries[k], area = Object.keys(c.living)[0]; return { k, area, tu: c.tuition, lv: c.living[area], mo: c.months, rate: c.rate }; };
  const first = activeProfile(state)?.countries.find((k) => countries[k]) ?? "uk";
  const v = state.tools.cost && countries[state.tools.cost.k] ? state.tools.cost : fresh(first);
  const c = countries[v.k];
  const set = (p: Partial<typeof v>) => setTool("cost", { ...v, ...p });
  const field = (label: string, key: "tu" | "lv" | "mo" | "rate", extra: { min?: number; max?: number; step?: number } = {}) => (
    <label>{label}<input type="number" inputMode="decimal" min={extra.min ?? 0} max={extra.max} step={extra.step ?? 1} value={v[key]}
      onChange={(e) => set({ [key]: Math.max(0, +e.target.value || 0) })} /></label>
  );
  const living = v.lv * v.mo, yearly = c.yearly.reduce((s, x) => s + x.amt, 0), oneOff = c.oneOff.reduce((s, x) => s + x.amt, 0);
  const perYear = (v.tu + living + yearly) * v.rate;
  const parts: [string, number][] = [["Tuition", v.tu * v.rate], ["Living costs", living * v.rate], ...c.yearly.map((x): [string, number] => [x.name, x.amt * v.rate])];
  const sum = Math.max(1, parts.reduce((s, p) => s + p[1], 0));
  return (
    <div className="panel" id="cost">
      <h2>Yearly cost in Thai baht</h2>
      <div className="row" role="group" aria-label="Country">
        {Object.keys(countries).map((k) => <button key={k} className="chip" aria-pressed={v.k === k} onClick={() => setTool("cost", fresh(k))}>{CTRY[k as keyof typeof CTRY] ?? k}</button>)}
      </div>
      <div className="row" style={{ alignItems: "baseline", gap: 14 }} role="status">
        <span className="big"><CountUp value={perYear} format={baht} /></span><span className="note">a year, estimated<br />{oneOff ? `+ ${baht(oneOff * v.rate)} one-off visa fees` : "visa fee: check with the embassy"}</span>
      </div>
      <div className="stack tall" role="img" aria-label={parts.map(([n, x]) => `${n} ${Math.round((x / sum) * 100)}%`).join(", ")}>
        {parts.map(([n, x], i) => <i key={n} style={{ flexGrow: x, background: SEG[i % SEG.length] }} title={`${n}: ${baht(x)}`} />)}
      </div>
      <div className="brk">{parts.map(([n, x], i) => <div key={n}><span><i className="sw" style={{ background: SEG[i % SEG.length] }} />{n}</span><span className="pc">{Math.round((x / sum) * 100)}%</span><b>{baht(x)}</b></div>)}</div>
      <div className="form">
        {Object.keys(c.living).length > 1 && <label>Area<select value={v.area} onChange={(e) => set({ area: e.target.value, lv: c.living[e.target.value] })}>{Object.keys(c.living).map((o) => <option key={o}>{o}</option>)}</select></label>}
        {field(`Tuition a year (${c.cur})`, "tu", { step: 500 })}
        {field(`Living a month (${c.cur})`, "lv", { step: 50 })}
        {field("Months", "mo", { min: 1, max: 12 })}
        {field(`Baht per 1 ${c.cur}`, "rate", { step: 0.1 })}
      </div>
      {c.visaFunds && <p style={{ margin: 0 }}>Money to show for the UK visa: <b>{c.sym}{num(v.lv * 9)}</b> living costs (9 months) + any unpaid first-year tuition ≈ <b>{baht(v.lv * 9 * v.rate)}</b> before tuition</p>}
      <div className="note" style={{ display: "grid", gap: 4 }}>
        <span>{c.livingNote}</span>
        {c.oneOff.length > 0 && <span>One-off: {c.oneOff.map((x) => `${x.name} ${c.sym}${num(x.amt)}`).join(" · ")}</span>}
        {c.yearly.length > 0 && <span>Every year: {c.yearly.map((x) => `${x.name} ${c.sym}${num(x.amt)}`).join(" · ")} (paid upfront for the whole visa)</span>}
        <span>Tuition is an example: enter the fee from the university’s offer. Rate: {c.rateNote}.</span>
      </div>
      <p className="srcs">Checked {checked}. Sources: {[...c.src, rateSource].map((s, i) => <span key={s.url}>{i > 0 && " · "}<a href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a></span>)}</p>
    </div>
  );
}
