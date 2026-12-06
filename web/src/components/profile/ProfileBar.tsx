"use client";
import Link from "next/link";
import { activeProfile, switchProfile, useUserState } from "@/lib/store";

/** Shows whose data a tool is using, with a quick switch between children. */
export function ProfileBar() {
  const { state } = useUserState();
  const p = activeProfile(state);
  if (!p) return (
    <div className="pbar"><span>Fill this in for a child?</span><Link className="mini" href="/profile">Add a profile</Link><span className="note">so tools start with their subjects, grades and countries</span></div>
  );
  return (
    <div className="pbar">
      <span className="pav" aria-hidden="true">{p.name.slice(0, 1).toUpperCase()}</span>
      {state.profiles.length > 1 ? (
        <label className="pswitch">Working on
          <select value={p.id} onChange={(e) => switchProfile(e.target.value)}>{state.profiles.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        </label>
      ) : <span>Working on <b>{p.name}</b></span>}
      <span className="note">{[p.year, p.curriculum].filter(Boolean).join(" · ")}</span>
      <Link className="mini" href="/profile">Edit profile</Link>
    </div>
  );
}
