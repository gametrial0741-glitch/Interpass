import { PageShell } from "@/components/SiteNav";
import { NotesImport } from "@/components/family/Family";
import { StudentHome } from "@/components/student/StudentHome";
import { ViewReady } from "@/components/TLink";
import { todayBangkok } from "@/lib/dates";

export const metadata = { title: "My page", description: "Your student page: today’s reminders, tasks and what’s coming up on your timeline.", robots: { index: false } };

export default function Page() {
  return (
    <PageShell current="my">
      <section className="band"><div className="wrap" style={{ display: "grid", gap: 20 }}>
        <ViewReady />
        <NotesImport />
        <StudentHome serverToday={todayBangkok()} />
      </div></section>
    </PageShell>
  );
}
