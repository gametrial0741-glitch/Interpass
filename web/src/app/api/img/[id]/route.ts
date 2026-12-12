// Serves story images from our own domain, whichever store they live in.
// Supabase mode: file names (slug-xxxx.jpg) are read from the public post-images bucket.
// Drive mode: only image files inside DRIVE_IMAGES_FOLDER_ID are served, so a guessed id
// can't expose other files the Google account can read.
import { promises as fs } from "node:fs";
import path from "node:path";
import * as drive from "@/lib/gdrive";
import * as sb from "@/lib/supabase";
import { IMAGE_TYPES, UPLOAD_DIR } from "@/lib/posts-store";

const CACHE = "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400";
const MIME = Object.fromEntries(Object.entries(IMAGE_TYPES).map(([m, e]) => [e, m]));

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (/^[\w-]+\.(jpg|png|webp|avif|gif)$/.test(id)) {
    if (sb.supabaseConfigured()) {
      const r = await fetch(sb.imageUrl(id)).catch(() => null);
      if (r?.ok) return new Response(r.body, { headers: { "Content-Type": MIME[id.split(".").pop()!], "Cache-Control": CACHE } });
    }
    try {
      const bytes = await fs.readFile(path.join(UPLOAD_DIR, id));
      return new Response(new Uint8Array(bytes), { headers: { "Content-Type": MIME[id.split(".").pop()!], "Cache-Control": CACHE } });
    } catch {
      return new Response("Not found", { status: 404 });
    }
  }

  if (!/^[\w-]{10,}$/.test(id) || !drive.driveConfigured()) return new Response("Not found", { status: 404 });
  try {
    const m = await drive.meta(id);
    if (!m.mimeType.startsWith("image/") || !m.parents?.includes(process.env.DRIVE_IMAGES_FOLDER_ID!)) return new Response("Not found", { status: 404 });
    const r = await drive.media(id);
    return new Response(r.body, { headers: { "Content-Type": m.mimeType, "Cache-Control": CACHE } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
