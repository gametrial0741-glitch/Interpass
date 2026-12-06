"use client";
import { useRef, useState } from "react";
import { addStamp, burst, useToday, useUserState } from "@/lib/store";

export interface DailyQ { subject: string; q: string; options: string[]; answer: number; explain: string }

export function DailyQuestion({ questions, serverToday }: { questions: DailyQ[]; serverToday: string }) {
  const today = useToday(serverToday);
  const { state, setTool } = useUserState();
  const [just, setJust] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const q = questions[Math.floor(Date.parse(today) / 864e5) % questions.length];
  const daily = state.tools.daily ?? {};
  const ans = daily[today];
  const pick = (j: number) => {
    setJust(j);
    setTool("daily", { ...daily, [today]: j });
    addStamp(`daily:${today}`);
    if (j === q.answer) burst(box.current, 14);
  };
  const streak = (() => { let n = 0; const d = new Date(today + "T00:00:00Z"); while (daily[d.toISOString().slice(0, 10)] != null) { n++; d.setUTCDate(d.getUTCDate() - 1); } return n; })();
  return (
    <div className="panel" id="daily" ref={box} style={{ position: "relative" }}>
      <h2>Question of the day</h2>
      <p className="note">{q.subject} · one a day · answer to earn a stamp{streak > 1 ? ` · ${streak}-day streak` : ""}</p>
      <p style={{ margin: 0, fontSize: 17 }}>{q.q}</p>
      <div className="opts">
        {q.options.map((o, j) => {
          let cls = "opt";
          if (ans != null) cls += j === q.answer ? " right" : j === ans ? " wrong" : "";
          if (just != null) cls += j === q.answer && just === q.answer ? " pop" : j === just && j !== q.answer ? " shake" : "";
          return <button key={j} className={cls} disabled={ans != null} onClick={() => pick(j)}>{o}</button>;
        })}
      </div>
      {ans != null && <>
        <p className={ans === q.answer ? "ok" : "no"} style={{ margin: 0 }} role="status">{ans === q.answer ? "Correct" : "Not quite"}</p>
        <p className="note" style={{ margin: 0 }}>{q.explain} · come back tomorrow for a new one</p>
      </>}
    </div>
  );
}
