import Link from "next/link";
import { CareerQuiz } from "@/components/careers/CareerQuiz";
import { ProfileBar } from "@/components/profile/ProfileBar";
import { PageShell } from "@/components/SiteNav";
import { ViewReady } from "@/components/TLink";
import { todayBangkok } from "@/lib/dates";
import { Eyebrow } from "@/components/Eyebrow";

export const metadata = {
  title: "Career quiz: which careers fit you?",
  description: "18 quick questions about what you enjoy, matched with what doctors, engineers, lawyers, developers and other careers do day to day. Free, about 3 minutes.",
  alternates: { canonical: "/careers/quiz" },
};

export default function Page() {
  return (
    <PageShell current="careers">
      <header className="vhead band"><div className="wrap">
        <Link className="crumb" href="/careers">← All careers</Link>
        <Eyebrow trail={["Careers", "Quiz"]} /><h1>Career <em>quiz</em></h1>
        <p>Find careers that fit what you enjoy. Then read about them, see what they pay and what to study.</p>
      </div></header>
      <section className="band"><div className="wrap" style={{ display: "grid", gap: 20, maxWidth: 880 }}>
        <ProfileBar />
        <ViewReady />
        <CareerQuiz serverToday={todayBangkok()} />
      </div></section>
    </PageShell>
  );
}
