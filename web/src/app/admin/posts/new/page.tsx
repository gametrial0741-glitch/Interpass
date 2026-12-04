import Link from "next/link";
import { CATS, CTRY, GRADES } from "@/lib/content";
import { NewForm } from "./NewForm";

export const metadata = { title: "New post · Admin", robots: { index: false, follow: false } };

export default function Page() {
  const opts = (m: Record<string, string | { label: string }>) => Object.entries(m).map(([v, l]) => ({ v, l: typeof l === "string" ? l : l.label }));
  return (
    <main className="adm">
      <header className="adm-top">
        <Link href="/admin" className="adm-link">← All posts</Link>
        <h1>New post</h1>
      </header>
      <p className="adm-soft" style={{ marginBottom: 14 }}>Starts as a draft. You’ll add the text, sources and photo on the next screen.</p>
      <NewForm countries={opts(CTRY)} cats={opts(CATS)} grades={opts(GRADES)} />
    </main>
  );
}
