"use client";
import { useState } from "react";
import { fmtDate } from "@/lib/dates";
import { CountUp } from "@/lib/motion";
import { activeProfile, useToday, useUserState, type Money } from "@/lib/store";
import { CTRY } from "@/lib/taxonomy";
import { newId } from "@/lib/week";
import { monthName, shiftMonth } from "../week/MonthGrid";

export type Currencies = Record<string, { cur: string; sym: string; rate: number }>;
// Fixed order: colour follows the category, never its rank. "Other" is neutral.
const CATS: [string, string][] = [["Rent", "var(--c1)"], ["Groceries", "var(--c2)"], ["Transport", "var(--c3)"], ["Eating out", "var(--c4)"], ["Phone & bills", "var(--c5)"], ["Study & fun", "var(--c6)"], ["Other", "var(--soft)"]];
const col = (c: string) => CATS.find((x) => x[0] === c)?.[1] ?? "var(--soft)";
const BILL_IDEAS: [string, string][] = [["Rent", "Rent"], ["Phone plan", "Phone & bills"], ["Transport pass", "Transport"], ["Streaming", "Study & fun"]];

export function MoneyAbroad({ currencies, serverToday }: { currencies: Currencies; serverToday: string }) {
  const today = useToday(serverToday);
  const { state, setTool } = useUserState();
  const prof = activeProfile(state);
  const v: Money = state.tools.money ?? { k: prof?.countries.find((k) => currencies[k]) ?? "uk", income: [], bills: [], spend: [] };
  const set = (p: Partial<Money>) => setTool("money", { ...v, ...p });
  const c = currencies[v.k] ?? currencies.uk;
  const fmt = (n: number) => `${n < 0 ? "−" : ""}${c.sym}${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
  const [mo, setMo] = useState<string | null>(null);
  const m = mo ?? today.slice(0, 7);

  // forms
  const [amt, setAmt] = useState(""), [note, setNote] = useState(""), [cat, setCat] = useState("Groceries"), [date, setDate] = useState("");
  const [bn, setBn] = useState(""), [ba, setBa] = useState(""), [bd, setBd] = useState("1"), [bc, setBc] = useState("Rent");
  const [inn, setInn] = useState(""), [ina, setIna] = useState("");
  const [table, setTable] = useState(false);
  const num = (s: string) => Math.max(0, Math.round((parseFloat(s) || 0) * 100) / 100);

  const income = v.income.reduce((s, x) => s + x.amt, 0);
  const bills = v.bills.reduce((s, x) => s + x.amt, 0);
  const spend = v.spend.filter((x) => x.date.startsWith(m));
  const spent = spend.reduce((s, x) => s + x.amt, 0);
  const out = bills + spent, left = income - out;
  const byCat = CATS.map(([n]) => [n, v.bills.filter((b) => b.cat === n).reduce((s, b) => s + b.amt, 0) + spend.filter((x) => x.cat === n).reduce((s, x) => s + x.amt, 0)] as const).filter(([, a]) => a > 0);
  const scale = Math.max(income, out, 1);
  const last = +new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).getUTCDate();
  const weeks = [[1, 7], [8, 14], [15, 21], [22, 28], ...(last > 28 ? [[29, last]] : [])].map(([a, b]) => ({
    label: `${a}–${b}`, amt: spend.filter((x) => { const d = +x.date.slice(8); return d >= a && d <= b; }).reduce((s, x) => s + x.amt, 0),
  }));
  const wmax = Math.max(1, ...weeks.map((w) => w.amt));
  const paid = v.bills.filter((b) => b.paid.includes(m)).length;

  const addSpend = () => { const a = num(amt); if (!a) return; set({ spend: [...v.spend, { id: newId(), amt: a, cat, date: date || (m === today.slice(0, 7) ? today : m + "-01"), note: note.trim().slice(0, 60) || undefined }] }); setAmt(""); setNote(""); };
  const addBill = (name = bn, a = num(ba), category = bc) => { if (!name.trim() || !a) return; set({ bills: [...v.bills, { id: newId(), name: name.trim().slice(0, 40), amt: a, day: Math.min(31, Math.max(1, +bd || 1)), cat: category, paid: [] }] }); setBn(""); setBa(""); };
  const addIncome = () => { const a = num(ina); if (!inn.trim() || !a) return; set({ income: [...v.income, { id: newId(), name: inn.trim().slice(0, 40), amt: a }] }); setInn(""); setIna(""); };

  return (
    <div className="money">
      <div className="row" role="group" aria-label="Country and currency">
        {Object.keys(currencies).map((k) => <button key={k} className="chip" aria-pressed={v.k === k} onClick={() => set({ k })}>{CTRY[k as keyof typeof CTRY] ?? k} · {currencies[k].cur}</button>)}
      </div>

      <div className="mwhead monhead">
        <div className="mwtitle">
          <div className="mghead" style={{ justifyContent: "flex-start", gap: 4 }}>
            <button className="mini" onClick={() => setMo(shiftMonth(m, -1))} aria-label="Previous month">‹</button>
            <b>{monthName(m)}</b>
            <button className="mini" onClick={() => setMo(shiftMonth(m, 1))} aria-label="Next month">›</button>
            {m !== today.slice(0, 7) && <button className="chip sm" onClick={() => setMo(null)}>This month</button>}
          </div>
          <span className="note">Left this month</span>
          <span className={`big${left < 0 ? " neg" : ""}`}><CountUp value={left} format={fmt} /></span>
          <span className="note">Money in {fmt(income)} − out {fmt(out)}{left !== 0 ? ` · ≈ ฿${Math.abs(Math.round(left * c.rate)).toLocaleString("en-US")}` : ""}</span>
          {left < 0 && <span className="no" role="status">Over budget by {fmt(-left)}</span>}
        </div>
        <div className="montiles">
          {v.income.map((x) => <div key={x.id}><span className="note">{x.name}</span><b>{fmt(x.amt)}</b></div>)}
          <div><span className="note">Bills</span><b>{fmt(bills)}</b></div>
          <div><span className="note">Spending</span><b>{fmt(spent)}</b></div>
        </div>
        <div className="monbar">
          <div className="stack tall" role="img" aria-label={`${byCat.map(([n, a]) => `${n} ${fmt(a)}`).join(", ")}${left > 0 ? `, left ${fmt(left)}` : ""}`}>
            {byCat.map(([n, a]) => <i key={n} style={{ flexGrow: a / scale, background: col(n) }} title={`${n}: ${fmt(a)}`} />)}
            {left > 0 && <i className="leftover" style={{ flexGrow: left / scale }} title={`Left: ${fmt(left)}`} />}
          </div>
          <div className="legend">{byCat.map(([n, a]) => <span key={n}><i style={{ background: col(n) }} />{n} {fmt(a)}</span>)}{left > 0 && <span><i className="leftover" />Left {fmt(left)}</span>}</div>
        </div>
        <span className="saved"><i aria-hidden="true" />Saved on this device</span>
      </div>

      <div className="mwcards">
        <div className="panel mwcard">
          <div className="mwch"><h3>Spending</h3><span className="note">{fmt(spent)}</span></div>
          <div className="addtask">
            <input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} placeholder={`${c.sym}0.00`} aria-label={`Amount in ${c.cur}`} onKeyDown={(e) => e.key === "Enter" && addSpend()} />
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" min={m + "-01"} max={`${m}-${String(last).padStart(2, "0")}`} />
          </div>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="What for (optional)" maxLength={60} aria-label="What for" onKeyDown={(e) => e.key === "Enter" && addSpend()} />
          <div className="row" role="group" aria-label="Category">{CATS.map(([n, cl]) => <button key={n} className="chip sm" aria-pressed={cat === n} onClick={() => setCat(n)}><i style={{ background: cl }} aria-hidden="true" />{n}</button>)}</div>
          <button className="pri" onClick={addSpend} disabled={!num(amt)}>Add expense</button>
          {spend.length ? [...spend].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8).map((x) => (
            <div className="res" key={x.id}>
              <span><b>{x.note ?? x.cat}</b><br /><span className="note"><i className="pdot" style={{ background: col(x.cat) }} /> {x.cat} · {fmtDate(x.date).replace(/ \d{4}$/, "")}</span></span>
              <span className="row" style={{ gap: 2, flexWrap: "nowrap" }}><b>{fmt(x.amt)}</b><button className="mini" onClick={() => set({ spend: v.spend.filter((y) => y.id !== x.id) })} aria-label={`Delete ${x.note ?? x.cat} ${fmt(x.amt)}`}>×</button></span>
            </div>
          )) : <p className="note" style={{ margin: 0 }}>No spending logged for {monthName(m)} yet.</p>}
        </div>

        <div className="panel mwcard">
          <div className="mwch"><h3>Monthly bills</h3><span className="note">{paid}/{v.bills.length} paid · {fmt(bills)}</span></div>
          {v.bills.length ? [...v.bills].sort((a, b) => a.day - b.day).map((b) => {
            const on = b.paid.includes(m);
            return (
              <div className={`task${on ? " done" : ""}`} key={b.id} style={{ gridTemplateColumns: "auto minmax(0,1fr) auto" }}>
                <button className="tick" aria-pressed={on} aria-label={`${b.name}: ${on ? "paid" : "mark paid"} for ${monthName(m)}`} onClick={() => set({ bills: v.bills.map((y) => (y.id !== b.id ? y : { ...y, paid: on ? y.paid.filter((p) => p !== m) : [...y.paid, m] })) })}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" /></svg>
                </button>
                <span className="ttitle">{b.name}<small><i className="pdot" style={{ background: col(b.cat) }} />{b.cat} · due {fmtDate(`${m}-${String(Math.min(b.day, last)).padStart(2, "0")}`).replace(/ \d{4}$/, "")}</small></span>
                <span className="row" style={{ gap: 2, flexWrap: "nowrap" }}><b>{fmt(b.amt)}</b><button className="mini" onClick={() => set({ bills: v.bills.filter((y) => y.id !== b.id) })} aria-label={`Remove ${b.name}`}>×</button></span>
              </div>
            );
          }) : <p className="note" style={{ margin: 0 }}>Add the bills you pay every month.</p>}
          <div className="form f2">
            <label>Bill<input value={bn} onChange={(e) => setBn(e.target.value)} placeholder="e.g. Rent" maxLength={40} /></label>
            <label>Amount ({c.cur})<input inputMode="decimal" value={ba} onChange={(e) => setBa(e.target.value)} /></label>
            <label>Due day<input type="number" min={1} max={31} value={bd} onChange={(e) => setBd(e.target.value)} /></label>
            <label>Category<select value={bc} onChange={(e) => setBc(e.target.value)}>{CATS.map(([n]) => <option key={n}>{n}</option>)}</select></label>
          </div>
          <div className="row"><button className="ghost" onClick={() => addBill()} disabled={!bn.trim() || !num(ba)}>Add bill</button>
            {BILL_IDEAS.filter(([n]) => !v.bills.some((b) => b.name === n)).map(([n, cc]) => <button key={n} className="chip sm" onClick={() => { setBn(n); setBc(cc); }}>{n}</button>)}</div>
          <div className="mwch" style={{ marginTop: 8 }}><h3>Money in each month</h3><span className="note">{fmt(income)}</span></div>
          {v.income.map((x) => <div className="res" key={x.id}><span>{x.name}</span><span className="row" style={{ gap: 2, flexWrap: "nowrap" }}><b>{fmt(x.amt)}</b><button className="mini" onClick={() => set({ income: v.income.filter((y) => y.id !== x.id) })} aria-label={`Remove ${x.name}`}>×</button></span></div>)}
          <div className="addtask">
            <input value={inn} onChange={(e) => setInn(e.target.value)} placeholder="e.g. From home" maxLength={40} aria-label="Source" list="insrc" />
            <input inputMode="decimal" value={ina} onChange={(e) => setIna(e.target.value)} placeholder={`${c.sym}0`} aria-label={`Amount in ${c.cur}`} onKeyDown={(e) => e.key === "Enter" && addIncome()} />
            <datalist id="insrc"><option value="From home" /><option value="Scholarship" /><option value="Part-time job" /></datalist>
          </div>
          <div><button className="ghost" onClick={addIncome} disabled={!inn.trim() || !num(ina)}>Add money in</button></div>
        </div>

        <div className="panel mwcard">
          <div className="mwch"><h3>Where it went</h3><span className="note">{fmt(out)}</span></div>
          {byCat.length ? byCat.map(([n, a]) => (
            <div className="where" key={n}>
              <span><i className="pdot" style={{ background: col(n) }} /> {n}</span><b>{fmt(a)}</b><span className="note">{Math.round((a / out) * 100)}%</span>
              <span className="bar"><i style={{ width: `${(a / out) * 100}%`, background: col(n) }} /></span>
            </div>
          )) : <p className="note" style={{ margin: 0 }}>Nothing yet this month.</p>}
          <div className="mwch" style={{ marginTop: 8 }}><h3>Spending by week</h3><button className="mini" onClick={() => setTable(!table)} aria-expanded={table}>{table ? "Chart" : "Table"}</button></div>
          {table ? (
            <table className="mtable"><thead><tr><th scope="col">Days</th><th scope="col">Spent</th></tr></thead>
              <tbody>{weeks.map((w) => <tr key={w.label}><td>{w.label} {monthName(m).split(" ")[0].slice(0, 3)}</td><td>{fmt(w.amt)}</td></tr>)}</tbody></table>
          ) : (
            <div className="wchart" role="img" aria-label={`Spending by week in ${monthName(m)}: ${weeks.map((w) => `${w.label} ${fmt(w.amt)}`).join(", ")}`}>
              {weeks.map((w) => (
                <div className="wcol" key={w.label} title={`${w.label}: ${fmt(w.amt)}`}>
                  <span className="wval">{w.amt === wmax && w.amt > 0 ? fmt(w.amt) : ""}</span>
                  <span className="wbar"><i style={{ height: `${(w.amt / wmax) * 100}%` }} /></span>
                  <span className="note">{w.label}</span>
                </div>
              ))}
            </div>
          )}
          <p className="note" style={{ margin: 0 }}>Day-to-day spending only; bills are counted once a month. ≈ ฿ uses {c.rate} baht per {c.cur}, the rate in the parents’ cost calculator.</p>
        </div>
      </div>
    </div>
  );
}
