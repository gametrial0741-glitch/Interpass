"use client";
import Link from "next/link";
import { UI } from "@/lib/i18n";
import { useUserState } from "@/lib/store";
import type { Lang, NewsQuizItem } from "@/lib/types";

export function NewsQuiz({ quiz, slugs, lang }: { quiz: { id: string; items: NewsQuizItem[] }; slugs: Record<number, string>; lang: Lang }) {
  const { state, answerQuiz, addStamp } = useUserState(), t = UI[lang];
  const an = state.newsQuiz[quiz.id] ?? [];
  const done = quiz.items.filter((_, i) => an[i] != null).length;
  const score = quiz.items.filter((q, i) => an[i] === q.answer).length;
  const pick = (i: number, j: number) => {
    const next = answerQuiz(quiz.id, i, j);
    if (quiz.items.every((q, k) => next[k] === q.answer)) addStamp(`newsquiz:${quiz.id}`);
  };
  return (
    <div className="widget">
      <h3>{t.nquiz}</h3>
      <span className="note">{done < quiz.items.length ? t.nqProgress(done, quiz.items.length) : t.nqScore(score, quiz.items.length)}</span>
      {quiz.items.map((q, i) => {
        const a = an[i];
        return (
          <div className="nq" key={i}>
            <p>{i + 1}. {q.q}</p>
            <div className="opts">{q.options.map((o, j) => (
              <button key={j} disabled={a != null} onClick={() => pick(i, j)}
                className={"opt" + (a != null ? (j === q.answer ? " right" : j === a ? " wrong" : "") : "")}>{o}</button>
            ))}</div>
            {a != null && <Link className="mini" style={{ justifySelf: "start", display: "inline-flex", alignItems: "center" }} href={`/${lang}/news/${slugs[q.postId]}`}>{t.readThis}</Link>}
          </div>
        );
      })}
    </div>
  );
}
