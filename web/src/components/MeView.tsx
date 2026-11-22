"use client";
import Link from "next/link";
import { fmtDate } from "@/lib/dates";
import { useUserState } from "@/lib/store";
import type { CalEvent } from "@/lib/types";

export function MeView({ events, posts }: { events: CalEvent[]; posts: { id: number; slug: string; t: string }[] }) {
  const { state } = useUserState();
  const fl = state.follows.map((id) => events.find((e) => e.id === id)).filter((e) => !!e);
  const sv = state.saved.map((id) => posts.find((p) => p.id === id)).filter((p) => !!p);
  const books = Math.floor(state.stamps.length / 8);
  return (
    <div className="grid">
      <div className="card">
        <h3>Profile</h3>
        <p>Sign-in with Google or email is coming soon. For now, your stamps and lists are kept in this browser only.</p>
      </div>
      <div className="card">
        <h3>Collected</h3><span className="big">{state.stamps.length}</span><p>stamps</p>
        {books ? <div>{Array.from({ length: books }, (_, i) => <span key={i} className="badge">Full Passport #{i + 1}</span>)}</div>
          : <p className="note">Collect 8 stamps for the “Full Passport” badge</p>}
      </div>
      <div className="card">
        <h3>Deadlines I follow</h3>
        {fl.length ? <p>{fl.map((e) => <span key={e.id}>{fmtDate(e.date)}: {e.title}<br /></span>)}</p> : <p>None yet. Tap “Follow” in the calendar.</p>}
      </div>
      <div className="card">
        <h3>Saved stories</h3>
        {sv.length ? sv.map((p) => <Link key={p.id} className="mini" style={{ textAlign: "left", display: "block", padding: "10px 0" }} href={`/news/${p.slug}`}>{p.t}</Link>)
          : <p>None yet. Tap “Save” on a story.</p>}
      </div>
    </div>
  );
}
