"use client";
import { useEffect } from "react";
import { weekStart } from "@/lib/dates";
import { addStamp, useToday, useUserState } from "@/lib/store";

/** Weekly missions with a bonus stamp (brief §12). Resets every Monday (Bangkok time). */
export function Missions({ quizId, quizLength, serverToday }: { quizId: string; quizLength: number; serverToday: string }) {
  const { state } = useUserState();
  const today = useToday(serverToday), ws = weekStart(today);
  const read = Object.values(state.readLog).filter((d) => d >= ws).length;
  const an = state.newsQuiz[quizId] ?? [];
  const quizDone = an.filter((x) => x != null).length >= quizLength;
  const tasks: [string, string, boolean][] = [
    ["Read 3 stories", `${Math.min(read, 3)}/3`, read >= 3],
    ["Take the weekly news quiz", quizDone ? "Done" : "Not yet", quizDone],
    ["Follow 1 deadline", state.follows.length ? "Done" : "Not yet", state.follows.length > 0],
  ];
  const all = tasks.every((t) => t[2]);
  useEffect(() => { if (all) addStamp(`mission:${ws}`); }, [all, ws]);
  return (
    <div className="widget mis">
      <h3>This week’s missions</h3>
      <ul>{tasks.map(([label, status, ok]) => <li key={label}><span>{label}</span><b className={ok ? "ok" : "note"}>{status}</b></li>)}</ul>
      <span className="note">{all ? "Bonus stamp earned. Missions reset every Monday" : "Finish all 3 for a bonus stamp · resets every Monday"}</span>
    </div>
  );
}
