import Link from "next/link";
import { UI } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

export type View = "news" | "tools" | "parents" | "explore" | "seniors" | "me";
const HREF: Record<View, string> = { news: "", tools: "/tools", parents: "/parents", explore: "/explore", seniors: "/seniors", me: "/me" };

export function SiteNav({ lang, current }: { lang: Lang; current: View }) {
  const t = UI[lang];
  return (
    <nav>
      <div className="wrap">
        <Link className="brand" href={`/${lang}`}><i>IP</i>InterPass</Link>
        {(Object.keys(HREF) as View[]).map((v) => (
          <Link key={v} className="tab" href={`/${lang}${HREF[v]}`} aria-current={v === current ? "page" : undefined}>{t.nav[v]}</Link>
        ))}
      </div>
    </nav>
  );
}

export function SiteFooter({ lang }: { lang: Lang }) {
  const t = UI[lang];
  return (
    <footer className="band">
      <div className="wrap">
        <div><b className="brand" style={{ fontSize: 18 }}>InterPass</b> {t.footer}</div>
        <div style={{ display: "grid", gap: 8, justifyItems: "start" }}>
          G6–12 · Y7–13 · IGCSE · IB · A-Level · AP
          {/* Booking flow needs the leads table + team notification (roadmap MVP). Links to the stub for now. */}
          <Link className="btn" href={`/${lang}/me#book`}>{t.book}</Link>
        </div>
      </div>
    </footer>
  );
}
