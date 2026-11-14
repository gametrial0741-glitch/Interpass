"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Art } from "./Art";
import { PAL } from "@/lib/art";
import { ARTICLE } from "@/lib/i18n";
import { useUserState } from "@/lib/store";
import type { Lang, Post, PostBody } from "@/lib/types";

type Mini = Pick<Post, "id" | "k" | "c">;

/** Awards the "read" stamp once per post and shows whether it was new. */
export function StampOnRead({ postId, lang }: { postId: number; lang: Lang }) {
  const { addStamp } = useUserState();
  const [msg, setMsg] = useState("");
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    setMsg(addStamp(`post:${postId}`) ? ARTICLE[lang].sn : ARTICLE[lang].so);
  }, [addStamp, postId, lang]);
  return <span className="note" aria-live="polite">{msg}</span>;
}

export function SaveButton({ postId, lang }: { postId: number; lang: Lang }) {
  const { state, toggleSaved } = useUserState();
  const on = state.saved.includes(postId);
  return <button className="ghost" aria-pressed={on} onClick={() => toggleSaved(postId)}>{on ? ARTICLE[lang].saved : ARTICLE[lang].save}</button>;
}

export function ArticleTools({ post, body, lang, otherHref, kicker }: { post: Mini; body: PostBody; lang: Lang; otherHref: string; kicker: string }) {
  const T = ARTICLE[lang];
  const [speaking, setSpeaking] = useState(false);
  const [note, setNote] = useState("");
  const [story, setStory] = useState(false);

  useEffect(() => () => { try { speechSynthesis.cancel(); } catch {} }, []);

  // Web Speech API for now; brief §4 suggests server-side TTS with cached audio later.
  const listen = () => {
    const ss = typeof window !== "undefined" ? window.speechSynthesis : undefined;
    if (!ss || typeof SpeechSynthesisUtterance === "undefined") { setNote(T.noSpeech); return; }
    if (ss.speaking) { ss.cancel(); setSpeaking(false); return; }
    const u = new SpeechSynthesisUtterance([body.t, body.s, ...body.pts, ...body.body, body.why].join(" . "));
    u.lang = lang === "th" ? "th-TH" : "en-GB";
    const v = ss.getVoices().find((o) => o.lang?.toLowerCase().startsWith(lang));
    if (v) u.voice = v;
    else if (lang === "th") setNote("เครื่องนี้อาจไม่มีเสียงภาษาไทย ระบบจะใช้เสียงเริ่มต้น");
    u.onend = u.onerror = () => setSpeaking(false);
    ss.cancel(); ss.speak(u); setSpeaking(true);
  };

  return (
    <>
      <div className="dtools">
        <button className="ghost" onClick={listen}>{speaking ? T.stop : T.listen}</button>
        <button className="ghost" onClick={() => { try { speechSynthesis.cancel(); } catch {} setSpeaking(false); setStory(true); }}>{T.story}</button>
        <Link className="ghost" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }} href={otherHref} hrefLang={lang === "th" ? "en" : "th"}>{T.other}</Link>
      </div>
      {note && <p className="note" role="status">{note}</p>}
      {story && <StoryDialog post={post} body={body} lang={lang} kicker={kicker} onClose={() => setStory(false)} />}
    </>
  );
}

const STEP_MS = 6000;
function StoryDialog({ post, body, lang, kicker, onClose }: { post: Mini; body: PostBody; lang: Lang; kicker: string; onClose: () => void }) {
  const T = ARTICLE[lang];
  const ref = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(0);
  useEffect(() => { ref.current?.showModal(); }, []);
  useEffect(() => {
    if (i > 4) { onClose(); return; }
    const h = setTimeout(() => setI((x) => x + 1), STEP_MS);
    return () => clearTimeout(h);
  }, [i, onClose]);
  const go = (n: number) => setI(Math.max(0, n));
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="dlg">
        <div className="stry" style={{ "--bg": PAL[post.k][0] } as React.CSSProperties}>
          <div className="bars">{[0, 1, 2, 3, 4].map((k) => <i key={k + "-" + i} className={k < i ? "done" : k === i ? "cur" : ""}><b /></i>)}</div>
          <div className="sbody">
            {i === 0 && <><Art post={post} uid="s" className="sart" /><p className="skick">{kicker}</p><h2>{body.t}</h2></>}
            {i > 0 && i < 4 && <><p className="snum">{i}</p><p className="sbig">{body.pts[i - 1]}</p></>}
            {i >= 4 && <><p className="skick">{T.todo}</p><ul className="stodo">{body.todo.map((x, k) => <li key={k}>{x}</li>)}</ul></>}
          </div>
          <button className="snav l" aria-label={lang === "th" ? "ก่อนหน้า" : "Previous"} onClick={() => go(i - 1)} />
          <button className="snav r" aria-label={lang === "th" ? "ถัดไป" : "Next"} onClick={() => go(i + 1)} />
        </div>
        <div className="end">
          <span className="note">{Math.min(i + 1, 5)}/5 · {T.tap}</span>
          <span className="row"><button className="ghost" onClick={onClose}>{T.full}</button><button className="pri" onClick={onClose}>{T.close}</button></span>
        </div>
      </div>
    </dialog>
  );
}
