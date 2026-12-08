import Image from "next/image";
import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";

export type View = "news" | "tools" | "reading" | "careers" | "parents" | "explore" | "seniors" | "me" | "my";
const NAV: [View, string, string][] = [
  ["news", "/", "News"], ["tools", "/tools", "Tools"], ["reading", "/reading", "Reading list"], ["careers", "/careers", "Careers"], ["parents", "/parents", "Parents"],
  ["explore", "/explore", "Camps · Schools · Scholarships"], ["seniors", "/seniors", "Alumni stories"], ["me", "/profile", "Profile"], ["my", "/my", "My page"],
];

/** Dark logo on the white theme, white logo on the dark theme. */
const Logo = ({ width }: { width?: number }) => (
  <>
    <Image className="logo lgd" src="/logo.webp" alt="InterPass International School News" width={760} height={158} priority unoptimized style={width ? { width } : undefined} />
    <Image className="logo lgw" src="/logo-white.webp" alt="" aria-hidden="true" width={760} height={158} unoptimized style={width ? { width } : undefined} />
  </>
);

export function SiteNav({ current }: { current: View }) {
  return (
    <nav>
      <div className="wrap">
        <Link className="brand" href="/" aria-label="InterPass home"><Logo /></Link>
        {NAV.map(([v, href, label]) => (
          <Link key={v} className={`tab${v === "my" ? " tabmy" : ""}`} href={href} aria-current={v === current ? "page" : undefined}>{label}</Link>
        ))}
        <ThemeToggle />
      </div>
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="band">
      <div className="wrap">
        <div><span style={{ display: "block", marginBottom: 10 }}><Logo width={220} /></span>Study abroad news and tools for international-school students, parents and teachers.</div>
        <div style={{ display: "grid", gap: 8, justifyItems: "start" }}>
          G6–12 · Y7–13 · IGCSE · IB · A-Level · AP
          <div className="flinks"><Link href="/editorial-policy">Editorial policy</Link><Link href="/install">Install as an app</Link></div>
          <Link className="btn" href="/book">Book a free consultation</Link>
        </div>
      </div>
    </footer>
  );
}

export function PageShell({ current, children }: { current: View; children: React.ReactNode }) {
  return (<><SiteNav current={current} /><main className="view on">{children}</main><SiteFooter /></>);
}
