// Step 2: Google sends the editor back here. We get a refresh token, create the Drive
// folders and posts.json, and show the three values to paste into the host's settings.
// The refresh token is shown once and never stored by the site.
import { type NextRequest } from "next/server";
import { createFile, createFolder, exchangeCode } from "@/lib/gdrive";
import { loadAllPosts } from "@/lib/posts-store";

export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function page(title: string, body: string, status = 200) {
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${esc(title)}</title><style>
body{font:16px/1.6 system-ui,sans-serif;max-width:760px;margin:40px auto;padding:0 16px;color:#14223a;background:#f6f8fb}
h1{font-size:26px}code,textarea{font:14px ui-monospace,monospace}textarea{width:100%;box-sizing:border-box;padding:10px;border:1px solid #cdd5e1;border-radius:10px;background:#fff}
.warn{background:#fff3d6;border-radius:10px;padding:12px 14px}a{color:#c2410f}
</style></head><body>${body}</body></html>`, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const back = `<p><a href="/admin">← Back to admin</a></p>`;
  if (q.get("error")) return page("Not connected", `<h1>Not connected</h1><p>Google said: ${esc(q.get("error")!)}</p>${back}`, 400);
  if (!q.get("state") || q.get("state") !== req.cookies.get("ip_oauth_state")?.value)
    return page("Try again", `<h1>Link expired</h1><p>Start again from the admin page.</p>${back}`, 400);

  try {
    const t = await exchangeCode(q.get("code") ?? "", `${req.nextUrl.origin}/admin/google/callback`);
    if (!t.refresh_token) return page("No refresh token", `<h1>Google didn’t return a refresh token</h1><p>Remove InterPass from <a href="https://myaccount.google.com/permissions">your Google account’s third-party access</a>, then connect again.</p>${back}`, 400);

    const root = await createFolder("InterPass", undefined, t.access_token);
    const photos = await createFolder("photos", root, t.access_token);
    const posts = JSON.stringify(await loadAllPosts(), null, 1) + "\n";
    const postsId = await createFile(root, "posts.json", "application/json", Buffer.from(posts), t.access_token);

    const env = `GOOGLE_REFRESH_TOKEN=${t.refresh_token}\nDRIVE_POSTS_FILE_ID=${postsId}\nDRIVE_IMAGES_FOLDER_ID=${photos}`;
    const res = page("Google Drive connected", `<h1>Google Drive connected</h1>
<p>Created a folder <b>InterPass</b> in your Drive with <code>posts.json</code> (a copy of the current stories) and a <b>photos</b> folder.</p>
<p>Add these three values to the site’s environment variables (Vercel → Project → Settings → Environment Variables, or <code>web/.env.local</code>), then redeploy:</p>
<textarea rows="4" readonly onclick="this.select()">${esc(env)}</textarea>
<p class="warn"><b>Copy them now.</b> The refresh token is not saved anywhere and won’t be shown again. Treat it like a password: anyone with it and the client secret can read and change your Drive.</p>
${back}`);
    res.headers.append("Set-Cookie", "ip_oauth_state=; Path=/admin/google; Max-Age=0");
    return res;
  } catch (e) {
    return page("Not connected", `<h1>Not connected</h1><p>${esc(e instanceof Error ? e.message : String(e))}</p>${back}`, 500);
  }
}
