import Link from "next/link";
import { notFound } from "next/navigation";
import { CATS, CTRY, GRADES } from "@/lib/content";
import { loadAllPosts, storageMode } from "@/lib/posts-store";
import { EditForm } from "./EditForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit post · Admin", robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const post = (await loadAllPosts()).find((p) => p.id === Number(id));
  if (!post) notFound();
  const opts = (m: Record<string, string | { label: string }>) => Object.entries(m).map(([v, l]) => ({ v, l: typeof l === "string" ? l : l.label }));
  return (
    <main className="adm">
      <header className="adm-top">
        <Link href="/admin" className="adm-link">← All posts</Link>
        <h1>Edit #{post.id}</h1>
      </header>
      <EditForm post={post} drive={storageMode() === "drive"} countries={opts(CTRY)} cats={opts(CATS)} grades={opts(GRADES)} />
    </main>
  );
}
