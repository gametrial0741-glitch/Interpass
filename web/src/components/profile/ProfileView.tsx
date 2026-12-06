"use client";
import { useState } from "react";
import { CTRY } from "@/lib/taxonomy";
import { activeProfile, addStamp, burst, removeProfile, saveProfile, switchProfile, useUserState, type ChildProfile } from "@/lib/store";

const YEARS = ["G6 / Y7", "G7 / Y8", "G8 / Y9", "G9 / Y10", "G10 / Y11", "G11 / Y12", "G12 / Y13"];
const CURRICULA = ["IGCSE", "IB MYP", "IB Diploma", "A-Level", "AP / US", "Thai curriculum", "Other"];
const blank = (): ChildProfile => ({ id: Date.now().toString(36), name: "", year: "", curriculum: "", entry: "", countries: [], subjects: [], course: "" });

export function ProfileView({ subjects }: { subjects: string[] }) {
  const { state } = useUserState();
  const cur = activeProfile(state);
  const [draft, setDraft] = useState<ChildProfile | null>(null);
  const [msg, setMsg] = useState("");
  const f = draft ?? cur ?? null;
  const editing = !!draft || !cur;
  const form = f ?? blank();
  const set = (p: Partial<ChildProfile>) => { setDraft({ ...form, ...p }); setMsg(""); };
  const tog = (xs: string[], x: string) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);
  const isNew = !state.profiles.some((p) => p.id === form.id);
  const done = [form.name, form.year, form.curriculum, form.entry, form.countries.length, form.subjects.length, form.course, form.ielts].filter(Boolean).length;

  const submit = (el: HTMLElement) => {
    if (!form.name.trim()) return setMsg("Add a nickname first.");
    saveProfile({ ...form, name: form.name.trim().slice(0, 30), course: form.course.trim().slice(0, 80) });
    if (done >= 7 && addStamp(`profile:${form.id}`)) burst(el, 16);
    setDraft(null); setMsg(isNew ? "Profile added. Tools now start from this profile." : "Saved.");
  };

  return (
    <div className="pgrid">
      <div className="panel">
        <h2>Children</h2>
        <p className="note">Kept on this device only. A nickname is enough; we never send profiles anywhere.</p>
        {state.profiles.length === 0 && <div className="empty">No profiles yet. Fill in the form to add the first one.</div>}
        <div className="kids">
          {state.profiles.map((p) => (
            <button key={p.id} className="kid" aria-pressed={p.id === state.active} onClick={() => { switchProfile(p.id); setDraft(null); setMsg(""); }}>
              <span className="pav" aria-hidden="true">{p.name.slice(0, 1).toUpperCase()}</span>
              <span><b>{p.name}</b><br /><span className="note">{[p.year, p.curriculum].filter(Boolean).join(" · ") || "No details yet"}</span></span>
            </button>
          ))}
        </div>
        <div><button className="ghost" onClick={() => { setDraft(blank()); setMsg(""); }}>+ Add a child</button></div>
      </div>

      <div className="panel" style={{ position: "relative" }}>
        <div className="sec" style={{ margin: 0 }}>
          <h2>{isNew ? "New profile" : form.name}</h2>
          <span className="note">{done}/8 filled</span>
        </div>
        <div className="bar" aria-hidden="true"><i style={{ width: `${(done / 8) * 100}%` }} /></div>
        <div className="form">
          <label>Nickname<input value={form.name} maxLength={30} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Mint" /></label>
          <label>Year now<select value={form.year} onChange={(e) => set({ year: e.target.value })}><option value="">Choose…</option>{YEARS.map((y) => <option key={y}>{y}</option>)}</select></label>
          <label>Curriculum<select value={form.curriculum} onChange={(e) => set({ curriculum: e.target.value })}><option value="">Choose…</option>{CURRICULA.map((y) => <option key={y}>{y}</option>)}</select></label>
          <label>University entry year<select value={form.entry} onChange={(e) => set({ entry: e.target.value })}><option value="">Choose…</option>{[2027, 2028, 2029, 2030, 2031, 2032, 2033].map((y) => <option key={y}>{y}</option>)}</select></label>
        </div>
        <div className="row"><span className="l">Countries</span>
          {Object.entries(CTRY).filter(([k]) => k !== "glo").map(([k, v]) => <button key={k} className="chip" aria-pressed={form.countries.includes(k)} onClick={() => set({ countries: tog(form.countries, k) })}>{v}</button>)}
        </div>
        <div className="row"><span className="l">Subjects</span>
          {subjects.map((s) => <button key={s} className="chip" aria-pressed={form.subjects.includes(s)} onClick={() => set({ subjects: tog(form.subjects, s) })}>{s}</button>)}
        </div>
        <div className="form">
          <label style={{ gridColumn: "1 / -1" }}>Course they are interested in<input value={form.course} maxLength={80} onChange={(e) => set({ course: e.target.value })} placeholder="e.g. Economics, Medicine, Computer Science" /></label>
          <label>IELTS overall (if taken)<input type="number" step={0.5} min={0} max={9} value={form.ielts?.o ?? ""} onChange={(e) => set({ ielts: e.target.value === "" ? undefined : { o: +e.target.value, b: form.ielts?.b ?? +e.target.value } })} /></label>
          <label>IELTS lowest skill<input type="number" step={0.5} min={0} max={9} value={form.ielts?.b ?? ""} disabled={!form.ielts} onChange={(e) => form.ielts && set({ ielts: { ...form.ielts, b: +e.target.value } })} /></label>
        </div>
        {msg && <p className={msg.startsWith("Add") ? "no" : "ok"} role="status" style={{ margin: 0 }}>{msg}</p>}
        <div className="row" style={{ justifyContent: "space-between" }}>
          <span className="row">
            <button className="pri" onClick={(e) => submit(e.currentTarget.closest(".panel") as HTMLElement)} disabled={!editing && !draft}>{isNew ? "Add profile" : "Save changes"}</button>
            {draft && !isNew && <button className="ghost" onClick={() => { setDraft(null); setMsg(""); }}>Cancel</button>}
          </span>
          {!isNew && <button className="mini" onClick={() => { if (confirm(`Delete ${form.name}'s profile and their tool data on this device?`)) { removeProfile(form.id); setDraft(null); setMsg(""); } }}>Delete profile</button>}
        </div>
        <p className="note" style={{ margin: 0 }}>Fill in all 8 for a stamp. Tools use this profile to start with the right subjects, grades, countries and English scores.</p>
      </div>
    </div>
  );
}
