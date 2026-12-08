import { ParentPlan } from "@/components/family/ParentPlan";
import { PageShell } from "@/components/SiteNav";
import { todayBangkok } from "@/lib/dates";

export const metadata = {
  title: "Your child’s plan",
  description: "A read-only copy of your child’s plan to university, shared from their InterPass page. React to blocks, leave notes and add the dates to your calendar.",
  robots: { index: false },
};

export default function Page() {
  return (
    <PageShell current="parents">
      <section className="band"><div className="wrap" style={{ display: "grid", gap: 20 }}>
        <ParentPlan serverToday={todayBangkok()} />
      </div></section>
    </PageShell>
  );
}
