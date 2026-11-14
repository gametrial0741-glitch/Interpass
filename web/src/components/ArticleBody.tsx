"use client";
import { useState } from "react";
import type { Seg } from "@/lib/glossary";

/** Body paragraphs with tappable glossary terms; definition shows in a box under the body (as in the prototype). */
export function ArticleBody({ paras, why, whyTitle, defs }: { paras: Seg[][]; why: Seg[]; whyTitle: string; defs: Record<string, string> }) {
  const [term, setTerm] = useState<string | null>(null);
  const render = (segs: Seg[]) => segs.map((s, i) => typeof s === "string" ? s : (
    <button key={i} className="term" aria-expanded={term === s.term} onClick={() => setTerm(term === s.term ? null : s.term)}>{s.term}</button>
  ));
  return (
    <>
      {paras.map((p, i) => <p key={i}>{render(p)}</p>)}
      {term && <div className="def" role="status"><b>{term}</b>: {defs[term]}</div>}
      <h2 className="sub">{whyTitle}</h2>
      <p>{render(why)}</p>
    </>
  );
}
