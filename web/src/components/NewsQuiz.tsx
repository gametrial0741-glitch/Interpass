"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { burst, useUserState } from "@/lib/store";
import type { NewsQuizItem } from "@/lib/types";

export function NewsQuiz({ quiz, slugs }: { quiz: { id: string; items: NewsQuizItem[] }; slugs: Record<number, string> }) {
  const { state, answerQuiz, addStamp } = useUserState();
  const [just, setJust] = useState<[number, number] | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const an = state.newsQuiz[quiz.id] ?? [];
  const done = quiz.items.filter((_, i) => an[i] != null).length;
  const score = quiz.items.filter((q, i) => an[i] === q.answer).length;
  const pick = (i: number, j: number, el: HTMLElement) => {
    const next = answerQuiz(quiz.id, i, j);
    setJust([i, j]);
    if (j === quiz.items[i].answer) burst(el.parentElement, 12);
    if (quiz.items.every((q, k) => next[k] === q.answer)) addStamp(`newsquiz:${quiz.id}`);
  };
  return (
    <div className="widget" ref={box}>
      <h3>Weekly news quiz</h3>
      <span className="note">{done < quiz.items.length ? `${done}/${quiz.items.length} answered · get them all right for a stamp` : `You scored ${score}/${quiz.items.length}`}</span>
      {quiz.items.map((q, i) => {
        const a = an[i];
        return (
          <div className="nq" key={i} style={{ position: "relative" }}>
            <p>{i + 1}. {q.q}</p>
            <div className="opts">{q.options.map((o, j) => {
              let cls = "opt";
              if (a != null) cls += j === q.answer ? " right" : j === a ? " wrong" : "";
              if (just && just[0] === i) cls += j === q.answer && just[1] === q.answer ? " pop" : j === just[1] && j !== q.answer ? " shake" : "";
              return <button key={j} disabled={a != null} onClick={(e) => pick(i, j, e.currentTarget)} className={cls}>{o}</button>;
            })}</div>
            {a != null && <Link className="mini" style={{ justifySelf: "start", display: "inline-flex", alignItems: "center" }} href={`/news/${slugs[q.postId]}`}>Read the story</Link>}
          </div>
        );
      })}
    </div>
  );
}
