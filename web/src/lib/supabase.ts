// Minimal Supabase client (no SDK, plain fetch) for posts and story photos. Server-only.
// Settings: SUPABASE_URL (https://<project>.supabase.co) and SUPABASE_SECRET_KEY
// (a secret key "sb_secret_…" or the legacy service_role key). The key bypasses row-level
// security, so it must never reach the browser: it is read only here, on the server.
// Tables and bucket: see supabase/schema.sql.
import "server-only";
import type { Post } from "./types";

export const BUCKET = "post-images";

export const supabaseConfigured = () => Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY);

const base = () => process.env.SUPABASE_URL!.replace(/\/+$/, "");

// New secret keys go in `apikey`; Authorization may carry the same value (Supabase allows an exact
// match), which keeps legacy service_role keys working too.
const auth = () => ({ apikey: process.env.SUPABASE_SECRET_KEY!, Authorization: `Bearer ${process.env.SUPABASE_SECRET_KEY!}` });

async function call(path: string, init: RequestInit = {}): Promise<Response> {
  const r = await fetch(`${base()}${path}`, { ...init, cache: "no-store", headers: { ...auth(), ...init.headers } });
  if (!r.ok) throw new Error(`Supabase ${init.method ?? "GET"} ${path.split("?")[0]} failed (${r.status}): ${(await r.text()).slice(0, 300)}`);
  return r;
}

type Row = { id: number; slug: string; data: Post };

/** Every post, oldest id first. Returns null when the table is still empty (not seeded yet). */
export async function readPosts(): Promise<Post[] | null> {
  const rows = (await (await call("/rest/v1/posts?select=id,slug,data&order=id.asc")).json()) as Row[];
  return rows.length ? rows.map((r) => ({ ...r.data, id: r.id, slug: r.slug })) : null;
}

/** Inserts or replaces posts by id. */
export async function upsertPosts(posts: Post[]): Promise<void> {
  if (!posts.length) return;
  await call("/rest/v1/posts?on_conflict=id", {
    method: "POST",
    headers: { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify(posts.map((p) => ({ id: p.id, slug: p.slug, status: p.status, d: p.d, data: p }))),
  });
}

/** Uploads a photo into the public bucket. `name` is already unique. */
export async function uploadImage(name: string, mime: string, bytes: ArrayBuffer): Promise<void> {
  await call(`/storage/v1/object/${BUCKET}/${encodeURIComponent(name)}`, {
    method: "POST", headers: { "Content-Type": mime, "x-upsert": "false", "Cache-Control": "31536000" }, body: bytes,
  });
}

/** Public URL of a photo in the bucket (the bucket is public; names are random). */
export const imageUrl = (name: string) => `${base()}/storage/v1/object/public/${BUCKET}/${encodeURIComponent(name)}`;
