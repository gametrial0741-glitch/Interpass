"use client";
import { startTransition, useActionState, useEffect, useState } from "react";
import type { Post } from "@/lib/types";
import { savePostAction, type FormState } from "../../actions";

type Opt = { v: string; l: string };
type Props = { post: Post; store: "supabase" | "drive" | "repo"; countries: Opt[]; cats: Opt[]; grades: Opt[] };

const LICENCES = ["Own photo (InterPass)", "Unsplash Licence", "Pexels Licence", "CC BY 4.0", "CC BY-SA 4.0", "CC0 / Public domain", "Press kit (permission on file)"];

export function EditForm({ post, store, countries, cats, grades }: Props) {
  const [st, act, pending] = useActionState<FormState, FormData>(savePostAction, {});
  const drive = store === "drive";
  const [mode, setMode] = useState<"keep" | "upload" | "drive" | "remove">("keep");
  const [preview, setPreview] = useState<string | undefined>(post.img);
  const x = post.en;

  // Local preview for a picked file
  const [file, setFile] = useState<File | null>(null);
  useEffect(() => {
    if (!file) return;
    const u = URL.createObjectURL(file);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  const shown = mode === "remove" ? undefined : mode === "upload" && !file ? post.img : preview;

  return (
    // onSubmit (not action=) so React doesn't reset the form: a failed save keeps the editor's changes
    <form className="adm-form" onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => act(fd)); }}>
      <input type="hidden" name="id" value={post.id} />

      <section className="adm-card">
        <h2>Photo</h2>
        <div className="adm-photo">
          <div className="adm-prev">
            {shown ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={shown} alt="" /> : <span>No photo: the site shows its own illustration</span>}
          </div>
          <div>
            <fieldset className="adm-radios">
              <legend>Change photo</legend>
              <label><input type="radio" name="imgMode" value="keep" checked={mode === "keep"} onChange={() => { setMode("keep"); setPreview(post.img); }} /> Keep current</label>
              <label><input type="radio" name="imgMode" value="upload" checked={mode === "upload"} onChange={() => setMode("upload")} /> Upload from computer{drive ? " (saved to Google Drive)" : store === "supabase" ? " (saved to Supabase)" : ""}</label>
              {store !== "supabase" && <label><input type="radio" name="imgMode" value="drive" checked={mode === "drive"} onChange={() => setMode("drive")} disabled={!drive} /> Use a file already in the Drive images folder{!drive && " (connect Drive first)"}</label>}
              {post.img && <label><input type="radio" name="imgMode" value="remove" checked={mode === "remove"} onChange={() => setMode("remove")} /> Remove photo</label>}
            </fieldset>
            {mode === "upload" && (
              <label>Image file (JPG, PNG, WebP; max 8 MB; landscape about 1600 px wide)
                <input type="file" name="imgFile" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              </label>
            )}
            {mode === "drive" && <label>Google Drive link<input name="imgDrive" placeholder="https://drive.google.com/file/d/…/view" /></label>}
            {mode !== "remove" && (
              <>
                <label>Alt text (what the photo shows)<input name="imgAlt" defaultValue={post.imgAlt} /></label>
                <div className="adm-row">
                  <label>Credit<input name="imgCredit" defaultValue={post.imgCredit} placeholder="e.g. Jane Doe / Unsplash" /></label>
                  <label>Licence
                    <input name="imgLicense" list="lic" defaultValue={post.imgLicense} placeholder="Pick or type" />
                    <datalist id="lic">{LICENCES.map((l) => <option key={l} value={l} />)}</datalist>
                  </label>
                </div>
                <p className="adm-soft">No news-agency photos (Reuters, AP, Getty), no images from Google search, no university logos.</p>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="adm-card">
        <h2>Story</h2>
        <div className="adm-row">
          <label>Status
            <select name="status" defaultValue={post.status}>
              <option value="draft">Draft</option><option value="review">In review</option><option value="published">Published</option>
            </select>
          </label>
          <label>Date<input type="date" name="d" defaultValue={post.d} required /></label>
          <label>Fact-checked<input type="date" name="checked" defaultValue={post.checked} /></label>
        </div>
        <div className="adm-row">
          <label>Country<select name="k" defaultValue={post.k}>{countries.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</select></label>
          <label>Category<select name="c" defaultValue={post.c}>{cats.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</select></label>
        </div>
        <fieldset className="adm-checks">
          <legend>Year groups</legend>
          {grades.map((o) => <label key={o.v}><input type="checkbox" name="g" value={o.v} defaultChecked={post.g.includes(o.v as Post["g"][number])} /> {o.l}</label>)}
          <label><input type="checkbox" name="f" defaultChecked={post.f === 1} /> Featured</label>
        </fieldset>
        <label>Headline<input name="t" defaultValue={x.t} required /></label>
        <label>Summary<textarea name="s" rows={2} defaultValue={x.s} /></label>
        <label>Key points <small>one per line</small><textarea name="pts" rows={3} defaultValue={x.pts.join("\n")} /></label>
        <label>Body <small>blank line between paragraphs</small><textarea name="body" rows={10} defaultValue={x.body.join("\n\n")} /></label>
        <label>Why it matters<textarea name="why" rows={3} defaultValue={x.why} /></label>
        <label>What to do <small>one per line</small><textarea name="todo" rows={3} defaultValue={x.todo.join("\n")} /></label>
        <label>Discussion questions <small>one per line</small><textarea name="q" rows={2} defaultValue={x.q.join("\n")} /></label>
        <label>Sources <small>one per line: Name | https://link (official source first)</small>
          <textarea name="src" rows={3} defaultValue={post.src.map((s) => `${s.name} | ${s.url}`).join("\n")} />
        </label>
        {post.status === "draft"
          ? <label>URL <small>/news/… can change only while the story is a draft</small><input name="slug" defaultValue={post.slug} pattern="[a-z0-9]+(-[a-z0-9]+)*" /></label>
          : <p className="adm-soft">URL: /news/{post.slug} (fixed so shared links keep working)</p>}
      </section>

      <div className="adm-save">
        {st.msg && <p className={st.ok ? "adm-ok" : "adm-err"} role="status">{st.msg}</p>}
        <button className="adm-btn" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
      </div>
    </form>
  );
}
