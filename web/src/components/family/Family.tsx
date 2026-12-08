"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { fmtDate } from "@/lib/dates";
import { cleanNotes, makeSnap, pack, siteBase, toParentNotes, unpack, type NotesBack, type ShareOpts } from "@/lib/family";
import { activeProfile, addParentNotes, updateTool, useToday, useUserState, type ParentNote } from "@/lib/store";

/** LINE, email, copy and the phone's own share sheet for one link. */
export function ShareLinks({ url, text, subject }: { url: string; text: string; subject: string }) {
  const [copied, setCopied] = useState(false);
  const box = useRef<HTMLInputElement>(null);
  const full = `${text}\n${url}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); }
    catch { box.current?.select(); document.execCommand("copy"); }
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  };
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  return (
    <div className="shwrap">
      <div className="shbtns">
        <a className="shbtn line" href={`https://line.me/R/share?text=${encodeURIComponent(full)}`} target="_blank" rel="noopener noreferrer">Send in LINE</a>
        <a className="shbtn" href={`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(full)}`}>Email</a>
        <button type="button" className="shbtn" onClick={copy} aria-live="polite">{copied ? "Copied ✓" : "Copy link"}</button>
        {canShare && <button type="button" className="shbtn" onClick={() => navigator.share({ title: subject, text, url }).catch(() => {})}>More…</button>}
      </div>
      <input ref={box} className="shurl" readOnly value={url} onFocus={(e) => e.target.select()} aria-label="The link" />
    </div>
  );
}

/** Button + dialog: the student makes a link to a read-only copy of their plan for their parents. */
export function SharePlan({ serverToday, label = "👪 Share with parents", className = "ghost" }: { serverToday: string; label?: string; className?: string }) {
  const today = useToday(serverToday);
  const { state } = useUserState();
  const kid = activeProfile(state), t = state.tools;
  const [open, setOpen] = useState(false);
  const [o, setO] = useState<ShareOpts>({ timeline: true, notes: true, careers: true, apps: true });
  const [url, setUrl] = useState("");
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  const set = (p: Partial<ShareOpts>) => { setO({ ...o, ...p }); setUrl(""); };
  const blocks = (t.timeline?.events ?? []).filter((e) => e.kind !== "school").length;
  const careers = (t.careers ?? []).length, apps = (t.apps ?? []).filter((a) => a.due >= today).length;
  const make = async () => { if (kid) setUrl(`${siteBase()}parents/plan#p=${await pack(makeSnap(kid, t, o, today))}`); };
  const nothing = !(o.timeline && t.timeline) && !(o.careers && careers) && !(o.apps && apps);
  return (
    <>
      <button type="button" className={className} onClick={() => { setUrl(""); setOpen(true); }}>{label}</button>
      <dialog ref={ref} className="tldlg shdlg" onClose={() => setOpen(false)} aria-label="Share with parents">
        {open && (
          <div className="form">
            <h3>Share your plan with your parents</h3>
            {!kid ? <p style={{ margin: 0 }}>Make your <Link className="lnk" href="/my">student page</Link> first, then share it from there.</p> : <>
              <p style={{ margin: 0 }}>They get a link to a read-only copy of your plan. They can tap any block to give a 👍 or write a note, then send it back to you.</p>
              <fieldset className="shopts">
                <legend>What to share</legend>
                <label className="cbx"><input type="checkbox" checked={o.timeline && !!t.timeline} disabled={!t.timeline} onChange={(e) => set({ timeline: e.target.checked })} /> Timeline <span className="note">{t.timeline ? `${blocks} blocks` : "not made yet"}</span></label>
                {o.timeline && t.timeline && <label className="cbx sub"><input type="checkbox" checked={o.notes} onChange={(e) => set({ notes: e.target.checked })} /> Include my notes on blocks</label>}
                <label className="cbx"><input type="checkbox" checked={o.careers} onChange={(e) => set({ careers: e.target.checked })} /> Careers I like and quiz matches <span className="note">{careers || "none yet"}</span></label>
                <label className="cbx"><input type="checkbox" checked={o.apps} onChange={(e) => set({ apps: e.target.checked })} /> Application deadlines <span className="note">{apps || "none yet"}</span></label>
              </fieldset>
              {url ? <ShareLinks url={url} subject={`${kid.name}’s plan on InterPass`} text={`Here’s my plan to university on InterPass. Tap a block to give a 👍 or leave a note.`} />
                : <button type="button" className="pri" disabled={nothing} onClick={make}>Make the link</button>}
              <p className="note" style={{ margin: 0 }}>The plan travels inside the link: InterPass doesn’t keep a copy. Anyone with the link can see what’s in it, so send it only to your family. It’s a copy of today’s plan, so share again after big changes.</p>
            </>}
            <div className="row"><button type="button" className="ghost" onClick={() => setOpen(false)}>Close</button></div>
          </div>
        )}
      </dialog>
    </>
  );
}

const byNew = (a: ParentNote, b: ParentNote) => Number(!!a.seen) - Number(!!b.seen) || b.at.localeCompare(a.at);
/** One note from a parent, as a list item. */
export function NoteItem({ n, title = true }: { n: ParentNote; title?: boolean }) {
  return (
    <li className={n.seen ? "" : "new"}>
      <span className="fnr" aria-hidden="true">{n.r ?? "💬"}</span>
      <div>
        <b>{n.from}</b>{n.r && !n.t ? ` sent ${n.r}` : ""}{title && n.title ? <> on <span className="fnt">{n.title}</span></> : !n.ev ? " wrote" : ""}
        {n.t && <p>{n.t}</p>}
        <small>{fmtDate(n.at)}</small>
      </div>
    </li>
  );
}

/** "Family" card on My page: notes from parents and the share button. */
export function FamilyCard({ serverToday }: { serverToday: string }) {
  const { state } = useUserState();
  const notes = [...(state.tools.parentNotes ?? [])].sort(byNew), unseen = notes.filter((n) => !n.seen).length;
  return (
    <div className="panel mwcard famcard">
      <div className="mwch"><h3>Family</h3>{unseen > 0 && <span className="fambadge">{unseen} new</span>}</div>
      {notes.length ? <ul className="fnotes">{notes.slice(0, 5).map((n) => <NoteItem key={n.id} n={n} />)}</ul>
        : <p className="note" style={{ margin: 0 }}>Share your plan so your parents can see it and cheer you on. Their 👍 and notes come back here.</p>}
      <div className="row" style={{ gap: 8 }}>
        <SharePlan serverToday={serverToday} className="pri" />
        {unseen > 0 && <button className="mini" onClick={() => updateTool("parentNotes", (v) => (v ?? []).map((n) => ({ ...n, seen: true })))}>Mark as read</button>}
        {notes.length > 5 && <Link className="lnk" href="/tools/timeline">See all on your timeline →</Link>}
      </div>
    </div>
  );
}

/** Opens a reply link (/my#notes=…) from a parent and saves the notes to the right student. */
export function NotesImport() {
  const { state } = useUserState();
  const [got, setGot] = useState<NotesBack | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [pick, setPick] = useState("");
  const clear = () => history.replaceState(null, "", location.pathname + location.search);
  useEffect(() => {
    const check = () => {
      const h = location.hash; if (!h.startsWith("#notes=")) return;
      unpack(h.slice(7)).then(cleanNotes).then((n) => { setMsg(null); if (n) setGot(n); else setMsg({ ok: false, t: "This link has no notes in it. Ask for a new one." }); })
        .catch(() => setMsg({ ok: false, t: "This link didn’t open. It may have been cut short: ask for it to be sent again." }));
    };
    check(); addEventListener("hashchange", check); return () => removeEventListener("hashchange", check);
  }, []);
  if (msg) return <div className={`panel fimport${msg.ok ? " ok" : " warn"}`} role="status"><span className="fimpicon" aria-hidden="true">{msg.ok ? "✓" : "!"}</span><p style={{ margin: 0 }}>{msg.t}</p><button className="mini" onClick={() => setMsg(null)}>OK</button></div>;
  if (!got) return null;
  const match = state.profiles.find((p) => p.id === got.id);
  const target = state.profiles.find((p) => p.id === (match?.id ?? pick));
  const count = got.n.length + (got.msg ? 1 : 0);
  const save = () => {
    if (!target) return;
    const n = addParentNotes(target.id, toParentNotes(got)); clear(); setGot(null);
    setMsg({ ok: true, t: n ? `Saved ${n} new note${n > 1 ? "s" : ""} from ${got.from} to ${target.name}’s page.` : `These notes are already on ${target.name}’s page.` });
  };
  return (
    <section className="panel fimport" aria-label="Notes from your parents">
      <span className="fimpicon" aria-hidden="true">💬</span>
      <div style={{ display: "grid", gap: 8 }}>
        <h2>{got.from} sent {count} note{count > 1 ? "s" : ""}</h2>
        {got.msg && <p className="fimpmsg">“{got.msg}”</p>}
        {match ? <p className="note" style={{ margin: 0 }}>For {match.name}’s plan.</p>
          : state.profiles.length ? <label className="row" style={{ gap: 8 }}>Who are they for?<select value={pick} onChange={(e) => setPick(e.target.value)}><option value="">Choose…</option>{state.profiles.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          : <p className="note" style={{ margin: 0 }}>Make your student page below first, then open the link again.</p>}
        <div className="row">
          <button className="pri" disabled={!target} onClick={save}>{target ? `Save to ${target.name}’s page` : "Save"}</button>
          <button className="ghost" onClick={() => { clear(); setGot(null); }}>Not now</button>
        </div>
      </div>
    </section>
  );
}
