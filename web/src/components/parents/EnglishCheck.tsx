"use client";
import { useState } from "react";
import { activeProfile, useUserState } from "@/lib/store";

interface Rule { name: string; o: number; b: number; text?: string; url?: string }

export function EnglishCheck({ rules, examples }: { rules: Rule[]; examples: Rule[] }) {
  const { state, setTool } = useUserState();
  const ie = activeProfile(state)?.ielts;
  const v = state.tools.eng ?? { o: ie?.o ?? 6.0, b: ie?.b ?? 5.5, extra: examples };
  const set = (p: Partial<typeof v>) => setTool("eng", { ...v, ...p });
  const [n, setN] = useState(""), [no, setNo] = useState(6.5), [nb, setNb] = useState(6.0);
  const clamp = (x: number) => Math.max(0, Math.min(9, Math.round(x * 2) / 2));
  const row = (r: Rule, del?: () => void) => {
    const go = v.o - r.o, gb = v.b - r.b, ok = go >= 0 && gb >= 0;
    return (
      <div className="res" key={r.name}>
        <span>{r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer">{r.name}</a> : r.name}<br />
          <span className="note">{r.text ?? `Needs ${r.o.toFixed(1)} overall, no skill below ${r.b.toFixed(1)}`}</span></span>
        <span className="row">
          <span className={ok ? "ok" : "no"}>{ok ? "Meets it" : go < 0 ? `${(-go).toFixed(1)} short overall` : `Lowest skill ${(-gb).toFixed(1)} short`}</span>
          {del && <button className="mini" onClick={del} aria-label={`Remove ${r.name}`}>×</button>}
        </span>
      </div>
    );
  };
  return (
    <div className="panel" id="english">
      <h2>English scores vs requirements</h2>
      <p className="note">IELTS bands. Visa rules come from official sites; university requirements differ by course, so add the ones from your child’s offers.</p>
      <div className="form">
        <label>IELTS overall<input type="number" step={0.5} min={0} max={9} value={v.o} onChange={(e) => set({ o: clamp(+e.target.value) })} /></label>
        <label>Lowest skill<input type="number" step={0.5} min={0} max={9} value={v.b} onChange={(e) => set({ b: clamp(+e.target.value) })} /></label>
      </div>
      <div>
        <p style={{ margin: "4px 0 0", fontWeight: 600 }}>Visas</p>
        {rules.map((r) => row(r))}
        <p style={{ margin: "12px 0 0", fontWeight: 600 }}>Universities and schools</p>
        {v.extra.length === 0 && <p className="note">Add a requirement below.</p>}
        {v.extra.map((r, i) => row(r, () => set({ extra: v.extra.filter((_, k) => k !== i) })))}
      </div>
      <div className="form">
        <label>University or school<input value={n} maxLength={60} onChange={(e) => setN(e.target.value)} placeholder="e.g. UCL Economics" /></label>
        <label>Overall<input type="number" step={0.5} min={0} max={9} value={no} onChange={(e) => setNo(clamp(+e.target.value))} /></label>
        <label>Lowest skill<input type="number" step={0.5} min={0} max={9} value={nb} onChange={(e) => setNb(clamp(+e.target.value))} /></label>
      </div>
      <div><button className="ghost" onClick={() => { if (n.trim() && !v.extra.some((x) => x.name === n.trim())) { set({ extra: [...v.extra, { name: n.trim(), o: no, b: nb }] }); setN(""); } }}>Add requirement</button></div>
    </div>
  );
}
