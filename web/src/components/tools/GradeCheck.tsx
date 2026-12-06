"use client";
import { CountUp } from "@/lib/motion";
import { activeProfile, useUserState, type ToolsState } from "@/lib/store";

type G = NonNullable<ToolsState["grade"]>;
const DEF: G = { mode: "al", al: ["", "", "", ""], offer: "AAA", hl: [6, 6, 5], sl: [6, 5, 5], core: 1, target: 36, hlNeed: "6,6,5" };
const ORDER = ["A*", "A", "B", "C", "D", "E"];
const rank = (g: string) => ORDER.length - ORDER.indexOf(g);

/** Pairs best grades with the offer's grades, highest first. */
export function checkAL(grades: string[], offer: string) {
  const need = (offer.toUpperCase().match(/A\*|[A-E]/g) ?? []).sort((a, b) => rank(b) - rank(a));
  const have = grades.filter(Boolean).sort((a, b) => rank(b) - rank(a));
  const rows = need.map((n, i) => ({ need: n, have: have[i] ?? "", ok: !!have[i] && rank(have[i]) >= rank(n) }));
  return { need, rows, ok: need.length > 0 && rows.every((r) => r.ok) };
}
export function checkHL(hl: number[], spec: string) {
  const need = (spec.match(/[1-7]/g) ?? []).map(Number).sort((a, b) => b - a);
  const have = [...hl].sort((a, b) => b - a);
  const rows = need.map((n, i) => ({ need: n, have: have[i], ok: have[i] != null && have[i] >= n }));
  return { need, rows, ok: rows.every((r) => r.ok) };
}

export function GradeCheck({ tariff }: { tariff: Record<string, number> }) {
  const { state, setTool } = useUserState();
  const prof = activeProfile(state);
  const g = { ...DEF, mode: prof?.curriculum.startsWith("IB") ? "ib" as const : "al" as const, ...state.tools.grade };
  const set = (p: Partial<G>) => setTool("grade", { ...g, ...p });
  const sel = (v: number, on: (n: number) => void, opts: number[], label: string) => (
    <select value={v} onChange={(e) => on(+e.target.value)} aria-label={label}>{opts.map((x) => <option key={x}>{x}</option>)}</select>
  );

  let body;
  if (g.mode === "al") {
    const r = checkAL(g.al, g.offer);
    const pts = g.al.reduce((s, x) => s + (tariff[x] ?? 0), 0);
    const needPts = r.need.reduce((s, x) => s + (tariff[x] ?? 0), 0);
    const entered = g.al.some(Boolean);
    body = <>
      <div className="form">
        {g.al.map((x, i) => (
          <label key={i}>Subject {i + 1}{i === 3 ? " (optional)" : ""}
            <select value={x} onChange={(e) => set({ al: g.al.map((y, k) => (k === i ? e.target.value : y)) })}>
              <option value="">—</option>{ORDER.map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
        ))}
        <label>Offer<input value={g.offer} maxLength={8} onChange={(e) => set({ offer: e.target.value.toUpperCase() })} placeholder="e.g. A*AA" /></label>
      </div>
      {!r.need.length ? <p className="note">Type an offer such as A*AA or AAB.</p> : !entered ? <p className="note">Pick your predicted grades.</p> : <>
        <div className="row" style={{ alignItems: "baseline", gap: 16 }}>
          <span className={r.ok ? "ok" : "no"} style={{ fontSize: 20 }} role="status">{r.ok ? `Meets ${g.offer} grade by grade` : `Below ${g.offer}`}</span>
        </div>
        <div className="row">{r.rows.map((x, i) => (
          <span key={i} className={`pill ${x.ok ? "pok" : "pno"}`}>
            Need {x.need} · {x.have ? `you have ${x.have}` : "no grade"} {x.ok ? "✓" : "✗"}
          </span>
        ))}</div>
        <p className="note" style={{ margin: 0 }}>UCAS tariff: <CountUp value={pts} /> points (the offer is worth {needPts}). Universities that make grade offers check each grade, not the total, and many name a subject, e.g. “A* in Maths”.</p>
      </>}
    </>;
  } else {
    const tot = g.hl.reduce((a, b) => a + b, 0) + g.sl.reduce((a, b) => a + b, 0) + g.core;
    const h = checkHL(g.hl, g.hlNeed);
    const totOk = tot >= g.target;
    body = <>
      <div className="form">
        {g.hl.map((v, i) => <label key={`h${i}`}>HL {i + 1}{sel(v, (n) => set({ hl: g.hl.map((y, k) => (k === i ? n : y)) }), [7, 6, 5, 4, 3, 2, 1], `HL ${i + 1}`)}</label>)}
        {g.sl.map((v, i) => <label key={`s${i}`}>SL {i + 1}{sel(v, (n) => set({ sl: g.sl.map((y, k) => (k === i ? n : y)) }), [7, 6, 5, 4, 3, 2, 1], `SL ${i + 1}`)}</label>)}
        <label>Core (EE + TOK){sel(g.core, (n) => set({ core: n }), [3, 2, 1, 0], "Core points")}</label>
        <label>Offer total<input type="number" min={24} max={45} value={g.target} onChange={(e) => set({ target: Math.max(0, Math.min(45, +e.target.value || 0)) })} /></label>
        <label>HL grades needed<input value={g.hlNeed} maxLength={12} onChange={(e) => set({ hlNeed: e.target.value })} placeholder="e.g. 6,6,5" /></label>
      </div>
      <div className="row" style={{ alignItems: "baseline", gap: 16 }}>
        <span className="big"><CountUp value={tot} /><small style={{ fontSize: 20 }}>/45</small></span>
        <span role="status">
          <span className={totOk ? "ok" : "no"}>{totOk ? `Total meets ${g.target}` : `${g.target - tot} short of ${g.target}`}</span><br />
          {h.need.length > 0 && <span className={h.ok ? "ok" : "no"}>{h.ok ? `HL meets ${h.need.join(",")}` : `HL below ${h.need.join(",")}`}</span>}
        </span>
      </div>
      <p className="note" style={{ margin: 0 }}>Most IB offers combine a total with HL grades, e.g. “36 with 6,6,5 at HL”. You need both.</p>
    </>;
  }
  return (
    <div className="panel" id="grade">
      <h2>Grades vs offer</h2>
      <div className="row">
        <button className="chip" aria-pressed={g.mode === "al"} onClick={() => set({ mode: "al" })}>A-Level</button>
        <button className="chip" aria-pressed={g.mode === "ib"} onClick={() => set({ mode: "ib" })}>IB Diploma</button>
      </div>
      {body}
    </div>
  );
}
