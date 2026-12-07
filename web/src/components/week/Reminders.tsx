"use client";
import { useState } from "react";
import { updateTool, useUserState } from "@/lib/store";
import { newId } from "@/lib/week";

/** Reminders stay on every day until they are ticked off. */
export function Reminders() {
  const { state, setTool } = useUserState();
  const xs = state.tools.reminders ?? [];
  const [text, setText] = useState(""), [going, setGoing] = useState<string[]>([]);
  const add = () => { if (!text.trim()) return; setTool("reminders", [...xs, { id: newId(), text: text.trim().slice(0, 90) }]); setText(""); };
  const done = (id: string) => {
    setGoing((g) => [...g, id]);
    setTimeout(() => { updateTool("reminders", (rs) => (rs ?? []).filter((r) => r.id !== id)); setGoing((g) => g.filter((x) => x !== id)); }, 450);
  };
  return (
    <div className="panel mwcard">
      <div className="mwch"><h3>Reminders</h3><span className="note">{xs.length} open</span></div>
      {xs.length ? xs.map((r) => (
        <div className={`task${going.includes(r.id) ? " done leaving" : ""}`} key={r.id} style={{ gridTemplateColumns: "auto minmax(0,1fr)" }}>
          <button className="tick" aria-pressed={going.includes(r.id)} aria-label={`Done: ${r.text}`} onClick={() => done(r.id)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" /></svg></button>
          <span className="ttitle">{r.text}</span>
        </div>
      )) : <p className="note" style={{ margin: 0 }}>Nothing to remember. Add something and it stays every day until you tick it off.</p>}
      <div className="addrow">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Bring passport photo to school" maxLength={90} aria-label="New reminder" onKeyDown={(e) => e.key === "Enter" && add()} />
        <button className="addbtn" onClick={add} disabled={!text.trim()} aria-label="Add reminder">+</button>
      </div>
    </div>
  );
}
