"use client";
import { startTransition, useActionState } from "react";
import { createPostAction, type FormState } from "../../actions";

type Opt = { v: string; l: string };

export function NewForm({ countries, cats, grades }: { countries: Opt[]; cats: Opt[]; grades: Opt[] }) {
  const [st, act, pending] = useActionState<FormState, FormData>(createPostAction, {});
  return (
    <form className="adm-card" onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => act(fd)); }}>
      <label>Headline<input name="t" required autoFocus placeholder="e.g. NUS opens 2027 applications on 16 December" /></label>
      <div className="adm-row">
        <label>Country<select name="k" defaultValue="uk">{countries.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</select></label>
        <label>Category<select name="c" defaultValue="apply">{cats.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</select></label>
      </div>
      <fieldset className="adm-checks">
        <legend>Year groups</legend>
        {grades.map((o) => <label key={o.v}><input type="checkbox" name="g" value={o.v} defaultChecked={o.v === "up"} /> {o.l}</label>)}
      </fieldset>
      {st.msg && <p className="adm-err" role="alert">{st.msg}</p>}
      <div><button className="adm-btn" disabled={pending}>{pending ? "Creating…" : "Create draft"}</button></div>
    </form>
  );
}
