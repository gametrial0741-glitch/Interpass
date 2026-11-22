"use client";
import { useEffect, useRef, useState } from "react";
import { Art } from "./Art";
import { PAL } from "@/lib/art";
import { useToday, useUserState } from "@/lib/store";
import type { Post, PostBody } from "@/lib/types";

type Mini = Pick<Post, "id" | "k" | "c" | "img" | "imgAlt">;

/** Awards the "read" stamp once per post and records the read date for weekly missions. */
export function StampOnRead({ postId, serverToday }: { postId: number; serverToday: string }) {
  const { markRead } = useUserState();
  const today = useToday(serverToday);
  const [msg, setMsg] = useState("");
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    setMsg(markRead(postId, today) ? "New stamp earned" : "Stamp already earned");
  }, [markRead, postId, today]);
  return <span className="note" aria-live="polite">{msg}</span>;
}

export function SaveButton({ postId }: { postId: number }) {
  const { state, toggleSaved } = useUserState();
  const on = state.saved.includes(postId);
  return <button className="ghost" aria-pressed={on} onClick={() => toggleSaved(postId)}>{on ? "Saved" : "Save"}</button>;
}

/** LINE / Facebook share links and copy-link (brief §12). Plain share URLs: no LINE OA needed. */
export function Share({ path }: { path: string }) {
  const [url, setUrl] = useState(path);
  const [copied, setCopied] = useState(false);
  useEffect(() => setUrl(location.origin + path), [path]);
  const u = encodeURIComponent(url);
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); } catch { prompt("Copy this link", url); } };
  return (
    <div className="share">
      <span className="note">Share</span>
      <a href={`https://social-plugins.line.me/lineit/share?url=${u}`} target="_blank" rel="noopener">LINE</a>
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${u}`} target="_blank" rel="noopener">Facebook</a>
      <button onClick={copy}>{copied ? "Link copied" : "Copy link"}</button>
    </div>
  );
}

export function ArticleTools({ post, body, kicker }: { post: Mini; body: PostBody; kicker: string }) {
  const [speaking, setSpeaking] = useState(false);
  const [note, setNote] = useState("");
  const [story, setStory] = useState(false);

  useEffect(() => () => { try { speechSynthesis.cancel(); } catch {} }, []);

  // Web Speech API for now; brief §4 suggests server-side TTS with cached audio later.
  const listen = () => {
    const ss = typeof window !== "undefined" ? window.speechSynthesis : undefined;
    if (!ss || typeof SpeechSynthesisUtterance === "undefined") { setNote("Speech is not supported in this browser"); return; }
    if (ss.speaking) { ss.cancel(); setSpeaking(false); return; }
    const u = new SpeechSynthesisUtterance([body.t, body.s, ...body.pts, ...body.body, body.why].join(" . "));
    u.lang = "en-GB";
    const v = ss.getVoices().find((o) => o.lang?.toLowerCase().startsWith("en"));
    if (v) u.voice = v;
    u.onend = u.onerror = () => setSpeaking(false);
    ss.cancel(); ss.speak(u); setSpeaking(true);
  };

  return (
    <>
      <div className="dtools">
        <button className="ghost" onClick={listen}>{speaking ? "Stop" : "Listen"}</button>
        <button className="ghost" onClick={() => { try { speechSynthesis.cancel(); } catch {} setSpeaking(false); setStory(true); }}>30-second summary</button>
      </div>
      {note && <p className="note" role="status">{note}</p>}
      {story && <StoryDialog post={post} body={body} kicker={kicker} onClose={() => setStory(false)} />}
    </>
  );
}

const STEP_MS = 6000;
function StoryDialog({ post, body, kicker, onClose }: { post: Mini; body: PostBody; kicker: string; onClose: () => void }) {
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
            {i >= 4 && <><p className="skick">What to do</p><ul className="stodo">{body.todo.map((x, k) => <li key={k}>{x}</li>)}</ul></>}
          </div>
          <button className="snav l" aria-label="Previous" onClick={() => go(i - 1)} />
          <button className="snav r" aria-label="Next" onClick={() => go(i + 1)} />
        </div>
        <div className="end">
          <span className="note">{Math.min(i + 1, 5)}/5 · Tap right to continue</span>
          <span className="row"><button className="ghost" onClick={onClose}>Read full story</button><button className="pri" onClick={onClose}>Close</button></span>
        </div>
      </div>
    </dialog>
  );
}

/** "Over two months old" banner (brief §12). Client-side so it never goes stale on cached pages. */
export function StaleWarning({ published, label, serverToday }: { published: string; label: string; serverToday: string }) {
  const today = useToday(serverToday);
  const age = (Date.parse(today) - Date.parse(published)) / 864e5;
  if (age <= 60) return null;
  return <div className="warn">Published on {label}, over two months ago. Some details may have changed; check the original source.</div>;
}
