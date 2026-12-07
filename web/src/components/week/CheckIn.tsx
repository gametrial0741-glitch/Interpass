"use client";
import { useUserState } from "@/lib/store";
import { addDays } from "@/lib/week";
import { dayName } from "./Agenda";

const MOODS = ["Heavy", "Low", "Okay", "Good", "Bright"];

/** Daily check-in: mood, energy and water. A gentle note after several low days. */
export function CheckIn({ day, today }: { day: string; today: string }) {
  const { state, setTool } = useUserState();
  const all = state.tools.check ?? {}, c = all[day] ?? {};
  const future = day > today;
  const set = (p: Partial<typeof c>) => setTool("check", { ...all, [day]: { ...c, ...p } });
  const low = [0, 1, 2].every((i) => { const m = all[addDays(today, -i)]?.m; return m != null && m <= 1; });
  return (
    <div className="panel mwcard">
      <div className="mwch"><h3>Check-in</h3><span className="note">{day === today ? "Today" : dayName(day)}</span></div>
      {future ? <p className="note" style={{ margin: 0 }}>Check-ins open on the day.</p> : <>
        <div className="ckrow"><span>Mood</span><span className="note">{c.m != null ? MOODS[c.m] : "Not logged"}</span></div>
        <div className="seg5" role="group" aria-label="Mood">{MOODS.map((m, i) => <button key={m} aria-pressed={c.m === i} onClick={() => set({ m: c.m === i ? undefined : i })}>{m}</button>)}</div>
        <div className="ckrow"><span>Energy</span><span className="note">{c.e != null ? `${c.e} of 5` : "Not logged"}</span></div>
        <div className="seg5" role="group" aria-label="Energy, 1 to 5">{[1, 2, 3, 4, 5].map((n) => <button key={n} aria-pressed={c.e === n} onClick={() => set({ e: c.e === n ? undefined : n })}>{n}</button>)}</div>
        <div className="ckrow"><span>Water</span><span className="note">{c.w ?? 0} of 8 glasses</span></div>
        <div className="glasses" role="group" aria-label="Glasses of water">{Array.from({ length: 8 }, (_, i) => (
          <button key={i} aria-pressed={(c.w ?? 0) > i} aria-label={`${i + 1} glass${i ? "es" : ""}`} onClick={() => set({ w: (c.w ?? 0) === i + 1 ? i : i + 1 })}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12l-1.6 15.2a2 2 0 0 1-2 1.8H9.6a2 2 0 0 1-2-1.8z" /><path className="fill" d="M7.2 10h9.6l-1 9.1a1.2 1.2 0 0 1-1.2 1H9.4a1.2 1.2 0 0 1-1.2-1z" /></svg>
          </button>
        ))}</div>
        {low && day === today && <p className="softnote" role="status">A few low days in a row. That’s common in exam season. Talking helps: a parent, a friend or your school counsellor.</p>}
      </>}
    </div>
  );
}
