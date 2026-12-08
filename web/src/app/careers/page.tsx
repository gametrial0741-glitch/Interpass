import { CareerGrid, CareerPlan } from "@/components/careers/Careers";
import { QuizTeaser } from "@/components/careers/CareerQuiz";
import { ProfileBar } from "@/components/profile/ProfileBar";
import { PageShell } from "@/components/SiteNav";
import { ViewReady } from "@/components/TLink";
import { CAREERS, CHECKED, NOTE, PAY, RATE_NOTE } from "@/lib/careers";
import { fmtDate, todayBangkok } from "@/lib/dates";
import { Eyebrow } from "@/components/Eyebrow";

export const metadata = {
  title: "Careers",
  description: "What doctors, dentists, pharmacists, vets, software developers, data scientists, engineers, architects, lawyers, economists, accountants and psychologists do, the skills they use and what they earn in the UK, USA and Australia. Pick the careers you like to see which subjects to choose and what to do now.",
  alternates: { canonical: "/careers" },
};

export default function Page() {
  return (
    <PageShell current="careers">
      <header className="vhead band"><div className="wrap">
        <Eyebrow trail="Careers" /><h1>Careers</h1>
        <p>{CAREERS.length} careers: what the job is really like, the skills it uses, what it pays around the world, and videos to watch. Tap ☆ on the ones you like to get your own plan of subjects and activities.</p>
      </div></header>
      <section className="band"><div className="wrap" style={{ display: "grid", gap: 20 }}>
        <ProfileBar />
        <ViewReady />
        <QuizTeaser />
        <CareerGrid />
        <CareerPlan serverToday={todayBangkok()} />
        <details className="panel">
          <summary><b>Where the facts come from</b> <span className="note">· checked {fmtDate(CHECKED)}</span></summary>
          <p style={{ margin: 0 }}>{NOTE}</p>
          <ul className="rsrc">
            {Object.values(PAY).map((p) => <li key={p.url}><a href={p.url} target="_blank" rel="noopener noreferrer">{p.src}</a> · {p.what}</li>)}
            <li><a href="https://www.careeronestop.org/Videos/CareerVideos/career-videos.aspx" target="_blank" rel="noopener noreferrer">CareerOneStop career videos</a> (US Department of Labor)</li>
            <li>Subject requirements: each university’s own course page, linked on every career.</li>
          </ul>
          <p className="note" style={{ margin: 0 }}>Baht figures use the {RATE_NOTE}. Job descriptions are our own short summaries.</p>
        </details>
      </div></section>
    </PageShell>
  );
}
