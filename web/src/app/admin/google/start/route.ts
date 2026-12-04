// Step 1 of connecting Google Drive: send the editor to Google's consent screen.
// Under /admin, so the middleware already requires the admin cookie.
import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { consentUrl, oauthReady } from "@/lib/gdrive";

export const dynamic = "force-dynamic";

export function GET(req: NextRequest) {
  if (!oauthReady()) return new NextResponse("Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET first.", { status: 400 });
  const state = randomBytes(16).toString("hex");
  const res = NextResponse.redirect(consentUrl(`${req.nextUrl.origin}/admin/google/callback`, state));
  res.cookies.set("ip_oauth_state", state, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/admin/google", maxAge: 600 });
  return res;
}
