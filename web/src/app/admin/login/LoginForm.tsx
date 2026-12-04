"use client";
import { useActionState } from "react";
import { login, type FormState } from "../actions";

export function LoginForm() {
  const [st, act, pending] = useActionState<FormState, FormData>(login, {});
  return (
    <form action={act} className="adm-card">
      <label>Password<input type="password" name="password" autoComplete="current-password" required autoFocus /></label>
      {st.msg && <p className="adm-err" role="alert">{st.msg}</p>}
      <button className="adm-btn" disabled={pending}>{pending ? "Checking…" : "Log in"}</button>
    </form>
  );
}
