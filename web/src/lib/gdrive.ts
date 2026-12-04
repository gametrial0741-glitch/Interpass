// Minimal Google Drive v3 client (no SDK). Server-only.
// Auth, in order of preference:
//   1. OAuth refresh token (acts as a real Google account, so uploads use that account's storage):
//      GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN
//   2. Service account (works when the folder is in a Shared Drive; service accounts have no
//      My Drive storage of their own, so creating files in a personal folder fails):
//      GOOGLE_SERVICE_ACCOUNT_JSON (raw JSON or base64 of it)
import "server-only";
import { createSign } from "node:crypto";

const API = "https://www.googleapis.com/drive/v3";
const UPLOAD = "https://www.googleapis.com/upload/drive/v3";
const SCOPE = "https://www.googleapis.com/auth/drive";

let cached: { token: string; exp: number } | null = null;

export const driveConfigured = () =>
  Boolean(process.env.DRIVE_POSTS_FILE_ID && process.env.DRIVE_IMAGES_FOLDER_ID &&
    (process.env.GOOGLE_REFRESH_TOKEN || process.env.GOOGLE_SERVICE_ACCOUNT_JSON));

function serviceAccount(): { client_email: string; private_key: string } {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON!.trim();
  return JSON.parse(raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8"));
}

const b64url = (s: string | Buffer) => Buffer.from(s).toString("base64url");

async function token(): Promise<string> {
  if (cached && cached.exp > Date.now() + 60_000) return cached.token;
  let body: URLSearchParams;
  if (process.env.GOOGLE_REFRESH_TOKEN) {
    body = new URLSearchParams({
      grant_type: "refresh_token", refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
      client_id: process.env.GOOGLE_CLIENT_ID ?? "", client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    });
  } else {
    const sa = serviceAccount(), now = Math.floor(Date.now() / 1000);
    const unsigned = `${b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${b64url(JSON.stringify({
      iss: sa.client_email, scope: SCOPE, aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600,
    }))}`;
    const sig = createSign("RSA-SHA256").update(unsigned).sign(sa.private_key);
    body = new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${b64url(sig)}` });
  }
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", body, cache: "no-store" });
  if (!r.ok) throw new Error(`Google auth failed (${r.status}): ${await r.text()}`);
  const j = (await r.json()) as { access_token: string; expires_in: number };
  cached = { token: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return j.access_token;
}

async function call(url: string, init: RequestInit = {}, tok?: string): Promise<Response> {
  const r = await fetch(url, { ...init, cache: "no-store", headers: { ...init.headers, Authorization: `Bearer ${tok ?? (await token())}` } });
  if (!r.ok) throw new Error(`Google Drive ${init.method ?? "GET"} failed (${r.status}): ${await r.text()}`);
  return r;
}

export async function readText(fileId: string): Promise<string> {
  return (await call(`${API}/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`)).text();
}

export async function writeText(fileId: string, text: string, mime = "application/json"): Promise<void> {
  await call(`${UPLOAD}/files/${encodeURIComponent(fileId)}?uploadType=media&supportsAllDrives=true`, {
    method: "PATCH", headers: { "Content-Type": mime }, body: text,
  });
}

export async function meta(fileId: string): Promise<{ id: string; name: string; mimeType: string; parents?: string[] }> {
  return (await call(`${API}/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,parents&supportsAllDrives=true`)).json();
}

export async function media(fileId: string): Promise<Response> {
  return call(`${API}/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`);
}

/** Multipart upload of a new file into a folder. Returns the new file id. */
export async function createFile(folderId: string, name: string, mime: string, bytes: Buffer, tok?: string): Promise<string> {
  const boundary = `ip${Date.now().toString(36)}`;
  const head = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name, parents: [folderId] })}\r\n--${boundary}\r\nContent-Type: ${mime}\r\n\r\n`;
  const body = Buffer.concat([Buffer.from(head), bytes, Buffer.from(`\r\n--${boundary}--`)]);
  const r = await call(`${UPLOAD}/files?uploadType=multipart&supportsAllDrives=true&fields=id`, {
    method: "POST", headers: { "Content-Type": `multipart/related; boundary=${boundary}` }, body,
  }, tok);
  return ((await r.json()) as { id: string }).id;
}

/** Accepts a Drive share link or a bare id. */
export function driveIdFrom(input: string): string | null {
  const s = input.trim();
  const m = s.match(/\/d\/([\w-]{10,})/) ?? s.match(/[?&]id=([\w-]{10,})/) ?? s.match(/^([\w-]{10,})$/);
  return m ? m[1] : null;
}

export async function createFolder(name: string, parent: string | undefined, tok: string): Promise<string> {
  const r = await call(`${API}/files?supportsAllDrives=true&fields=id`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, mimeType: "application/vnd.google-apps.folder", ...(parent ? { parents: [parent] } : {}) }),
  }, tok);
  return ((await r.json()) as { id: string }).id;
}

// ---- One-time OAuth connect (personal Gmail) ----
export const oauthReady = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export function consentUrl(redirectUri: string, state: string): string {
  return "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!, redirect_uri: redirectUri, response_type: "code", scope: SCOPE,
    access_type: "offline", prompt: "consent", include_granted_scopes: "true", state,
  });
}

export async function exchangeCode(code: string, redirectUri: string): Promise<{ access_token: string; refresh_token?: string }> {
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", cache: "no-store",
    body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: redirectUri, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET! }),
  });
  if (!r.ok) throw new Error(`Google sign-in failed (${r.status}): ${await r.text()}`);
  return r.json();
}
