import { MeView } from "@/components/MeView";
import { ProfileCalendar } from "@/components/profile/ProfileCalendar";
import { ProfileView } from "@/components/profile/ProfileView";
import { MyWeek } from "@/components/week/MyWeek";
import templates from "../../../../data/application-templates.json";
import { PageShell } from "@/components/SiteNav";
import { getEvents, getPosts } from "@/lib/content";
import { todayBangkok } from "@/lib/dates";
import subjects from "../../../../data/revision-subjects.json";
import { Eyebrow } from "@/components/Eyebrow";

export const metadata = { title: "Profile", robots: { index: false } };

export default async function Page() {
  const posts = (await getPosts()).map((p) => ({ id: p.id, slug: p.slug, t: p.en.t }));
  return (
    <PageShell current="me">
      <header className="vhead band"><div className="wrap"><Eyebrow trail="Profile" /><h1>Profile</h1><p>One profile for each child. Tools remember each child’s applications, grades and plans separately.</p></div></header>
      <section className="band"><div className="wrap" style={{ display: "grid", gap: 20 }}><MyWeek compact serverToday={todayBangkok()} templates={templates} subjects={subjects} events={[]} /><ProfileView subjects={subjects} /><ProfileCalendar events={getEvents()} serverToday={todayBangkok()} /></div></section>
      <section className="band alt"><div className="wrap"><h2 style={{ marginBottom: 16 }}>Stamps and saved lists</h2><MeView events={getEvents()} posts={posts} /></div></section>
    </PageShell>
  );
}
