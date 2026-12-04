import { MeView } from "@/components/MeView";
import { PageShell } from "@/components/SiteNav";
import { getEvents, getPosts } from "@/lib/content";

export const metadata = { title: "Me", robots: { index: false } };

export default async function Page() {
  const posts = (await getPosts()).map((p) => ({ id: p.id, slug: p.slug, t: p.en.t }));
  return (
    <PageShell current="me">
      <header className="vhead band"><div className="wrap"><h1>Me</h1><p>Your followed deadlines, saved stories and stamps.</p></div></header>
      <section className="band"><div className="wrap"><MeView events={getEvents()} posts={posts} /></div></section>
    </PageShell>
  );
}
