import { MeView } from "@/components/MeView";
import { ProfileView } from "@/components/profile/ProfileView";
import { PageShell } from "@/components/SiteNav";
import { getEvents, getPosts } from "@/lib/content";
import subjects from "../../../../data/revision-subjects.json";

export const metadata = { title: "Profile", robots: { index: false } };

export default async function Page() {
  const posts = (await getPosts()).map((p) => ({ id: p.id, slug: p.slug, t: p.en.t }));
  return (
    <PageShell current="me">
      <header className="vhead band"><div className="wrap"><h1>Profile</h1><p>One profile for each child. Tools remember each child’s applications, grades and plans separately.</p></div></header>
      <section className="band"><div className="wrap"><ProfileView subjects={subjects} /></div></section>
      <section className="band alt"><div className="wrap"><h2 style={{ marginBottom: 16 }}>Stamps and saved lists</h2><MeView events={getEvents()} posts={posts} /></div></section>
    </PageShell>
  );
}
