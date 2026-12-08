"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { activeProfile, updateTool, useToday, useUserState } from "@/lib/store";
import { QUIZ, quizMatches, quizStrengths } from "@/lib/careers";
import { StarButton } from "./Careers";

const N = QUIZ.questions.length;

/** 18 quick "how much would you enjoy…" questions → the careers that fit best. */
export function CareerQuiz({ serverToday }: { serverToday: string }) {
  const today = useToday(serverToday);
  const { state } = useUserState();
  const kid = activeProfile(state);
  const saved = state.tools.quiz;
  const done = !!saved && saved.a.filter((x) => x != null).length === N;
  // null = not started; a number = the question on screen. Answers live in the store so they survive a reload.
  const [step, setStep] = useState<number | null>(null);
  const [dir, setDir] = useState<1 | -1>(1);
  const a = saved?.a ?? Array<number | null>(N).fill(null);

  const answer = (v: number) => {
    if (step == null) return;
    const next = [...a]; next[step] = v;
    updateTool("quiz", () => ({ a: next, at: today }));
    setDir(1);
    setTimeout(() => setStep(step + 1 < N ? step + 1 : null), 220);
  };
  const back = () => { setDir(-1); setStep(step ? step - 1 : null); };
  useEffect(() => {
    if (step == null) return;
    const k = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      const n = Number(e.key); if (n >= 1 && n <= 5) answer(n - 1);
      if (e.key === "Backspace" || e.key === "ArrowLeft") back();
    };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  });

  if (step != null) {
    const q = QUIZ.questions[step];
    return (
      <div className="panel qz">
        <div className="qzbar" role="progressbar" aria-valuemin={0} aria-valuemax={N} aria-valuenow={step} aria-label="Progress"><i style={{ width: `${(step / N) * 100}%` }} /></div>
        <div className="qzmeta"><button className="mini" onClick={back}>← Back</button><span className="note">Question {step + 1} of {N}</span></div>
        <div className={`qzq ${dir > 0 ? "fwd" : "bwd"}`} key={step}>
          <p className="qzask">How much would you enjoy…</p>
          <h2>{q.q}</h2>
          <div className="qzopts" role="radiogroup" aria-label={q.q}>
            {QUIZ.scale.map(([emo, label], v) => (
              <button key={v} role="radio" aria-checked={a[step] === v} onClick={() => answer(v)} style={{ "--i": v } as React.CSSProperties}>
                <span aria-hidden="true">{emo}</span>{label}<kbd aria-hidden="true">{v + 1}</kbd>
              </button>
            ))}
          </div>
        </div>
        <p className="note" style={{ margin: 0 }}>Tip: press 1–5 on a keyboard. Go with your first feeling.</p>
      </div>
    );
  }

  if (!done) {
    const started = a.some((x) => x != null), first = a.findIndex((x) => x == null);
    return (
      <div className="panel qz qzintro">
        <span className="qzicon" aria-hidden="true">🧭</span>
        <h2>Which careers fit you?</h2>
        <p style={{ margin: 0 }}>{N} quick questions about what you enjoy, about 3 minutes. There are no right answers. We match your answers with what each job is like day to day.</p>
        <div className="row">
          <button className="pri" onClick={() => { setDir(1); setStep(started ? first : 0); }}>{started ? `Carry on (question ${first + 1})` : "Start the quiz"}</button>
          {kid && <span className="note">Saved for {kid.name}</span>}
        </div>
        <p className="note" style={{ margin: 0 }}>{QUIZ.note}</p>
      </div>
    );
  }

  const res = quizMatches(a), top = res.slice(0, 3), strengths = quizStrengths(a);
  return (
    <div className="qzres">
      <div className="panel qzhead">
        <div>
          <h2>Your top matches{kid ? `, ${kid.name}` : ""}</h2>
          {strengths.length > 0 && <p style={{ margin: "6px 0 0" }}>You enjoy: {strengths.map((s) => <span key={s} className="qzchip">{s}</span>)}</p>}
        </div>
        <button className="ghost" onClick={() => { updateTool("quiz", () => undefined); setDir(1); setStep(0); }}>Retake</button>
      </div>
      <ol className="qztop">
        {top.map(({ c, pct, why }, i) => (
          <li key={c.id} className="panel" style={{ "--i": i } as React.CSSProperties}>
            <span className="qzrank">{i + 1}</span>
            <span className="cicon" aria-hidden="true">{c.icon}</span>
            <h3><Link href={`/careers/${c.id}`}>{c.name}</Link></h3>
            <div className="qzpct"><span><b>{pct}%</b> match</span><div className="qzm"><i style={{ width: `${pct}%` }} /></div></div>
            <p className="note" style={{ margin: 0 }}>{why.length ? `Because you like ${why.join(" and ").toLowerCase()}.` : c.what.split(". ")[0] + "."}</p>
            <div className="row" style={{ gap: 6 }}><StarButton id={c.id} name={c.name} /><Link className="lnk" href={`/careers/${c.id}`}>Read more →</Link></div>
          </li>
        ))}
      </ol>
      <details className="panel">
        <summary><b>All {res.length} careers</b></summary>
        <ul className="qzall">{res.map(({ c, pct }) => (
          <li key={c.id}><Link href={`/careers/${c.id}`}>{c.icon} {c.name}</Link><span className="qzm"><i style={{ width: `${pct}%` }} /></span><b>{pct}%</b></li>
        ))}</ul>
      </details>
      <p className="note" style={{ margin: 0 }}>A match shows how well your answers fit what the job involves. It isn’t about how good you are. Tap ☆ on the careers you want to explore, then <Link className="lnk" href="/careers#plan">see your plan</Link>.</p>
    </div>
  );
}

/** One line on /careers: quiz result, or an invitation to take it. */
export function QuizTeaser() {
  const { state } = useUserState();
  const a = state.tools.quiz?.a;
  const done = !!a && a.filter((x) => x != null).length === N;
  const top = done ? quizMatches(a).slice(0, 3) : [];
  return (
    <Link href="/careers/quiz" className="qzteaser">
      <span className="qzicon" aria-hidden="true">🧭</span>
      {done ? <span><b>Your quiz matches:</b> {top.map((t) => `${t.c.name} ${t.pct}%`).join(" · ")}</span>
        : <span><b>Not sure where to start?</b> Take the 3-minute quiz to find careers that fit what you enjoy.</span>}
      <span className="qzgo" aria-hidden="true">→</span>
    </Link>
  );
}
