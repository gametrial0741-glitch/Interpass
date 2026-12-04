// Shared-password login for /admin. Works in middleware (edge) and server actions (node).
// The cookie holds HMAC(ADMIN_PASSWORD, ADMIN_SECRET?): changing either logs everyone out.
export const ADMIN_COOKIE = "ip_admin";

export const adminConfigured = () => Boolean(process.env.ADMIN_PASSWORD);

export async function adminToken(): Promise<string | null> {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return null;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(`interpass-admin-v1:${process.env.ADMIN_SECRET ?? ""}`));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Constant-time string compare. */
export function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export async function isAdminCookie(value: string | undefined): Promise<boolean> {
  const t = await adminToken();
  return Boolean(t && value && same(value, t));
}
