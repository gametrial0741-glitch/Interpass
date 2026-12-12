import Link from "next/link";
import { CATS, CTRY } from "@/lib/content";
import { fmtDate } from "@/lib/dates";
import { oauthReady } from "@/lib/gdrive";
import { loadAllPosts, storageMode } from "@/lib/posts-store";
import type { Post } from "@/lib/types";
import { logout } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Posts · Admin", robots: { index: false, follow: false } };

const TABS = ["all", "draft", "review", "published"] as const;

export default async function Page({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const { s = "all" } = await searchParams;
  let posts: Post[] = [], error = "";
  try {
    posts = await loadAllPosts();
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }
  const count = (t: string) => (t === "all" ? posts.length : posts.filter((p) => p.status === t).length);
  const shown = posts.filter((p) => s === "all" || p.status === s).sort((a, b) => b.d.localeCompare(a.d) || b.id - a.id);
  const mode = storageMode();

  return (
    <main className="adm">
      <header className="adm-top">
        <h1>Posts</h1>
        <span className={`adm-pill ${mode}`}>{mode === "supabase" ? "Saving to Supabase" : mode === "drive" ? "Saving to Google Drive" : "Saving to repo files (data/posts.json)"}</span>
        <Link href="/admin/posts/new" className="adm-btn">+ New post</Link>
        <Link href="/" className="adm-link">View site ↗</Link>
        <form action={logout}><button className="adm-link">Log out</button></form>
      </header>

      <div className="adm-tabs" role="navigation" aria-label="Filter by status">
        {TABS.map((t) => (
          <Link key={t} href={t === "all" ? "/admin" : `/admin?s=${t}`} aria-current={s === t ? "page" : undefined}>
            {t[0].toUpperCase() + t.slice(1)} <span>{count(t)}</span>
          </Link>
        ))}
      </div>

      {mode === "repo" && (
        <div className="adm-card adm-connect">
          {oauthReady() ? (
            <>
              <p><b>Google Drive isn’t connected.</b> Connect once to keep stories and photos in your Drive.</p>
              {/* plain <a>, not Link: the route redirects to Google */}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a href="/admin/google/start" className="adm-btn">Connect Google Drive</a>
            </>
          ) : (
            <p><b>Google Drive isn’t set up.</b> Add <code>GOOGLE_CLIENT_ID</code> and <code>GOOGLE_CLIENT_SECRET</code> to the server settings (steps in README), then a Connect button appears here.</p>
          )}
        </div>
      )}

      {error && <p className="adm-err" role="alert">Couldn’t load posts: {error}</p>}

      <ul className="adm-list">
        {shown.map((p) => (
          <li key={p.id}>
            <div className="adm-thumb">
              {p.img
                ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.img} alt="" />
                : <span>No photo</span>}
            </div>
            <div className="adm-info">
              <h2>{p.en.t}</h2>
              <p>
                <span className={`adm-st ${p.status}`}>{p.status}</span>
                {fmtDate(p.d)} · {CTRY[p.k]} · {CATS[p.c].label} · #{p.id}
              </p>
            </div>
            <div className="adm-acts">
              {p.status === "published" && <Link href={`/news/${p.slug}`} className="adm-link">View</Link>}
              <Link href={`/admin/posts/${p.id}`} className="adm-btn">Edit</Link>
            </div>
          </li>
        ))}
        {!error && shown.length === 0 && <li className="adm-empty">No posts here.</li>}
      </ul>
    </main>
  );
}
