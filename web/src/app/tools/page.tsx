import { PageShell } from "@/components/SiteNav";
import { DailyQuestion, type DailyQ } from "@/components/tools/DailyQuestion";
import { GradeCheck } from "@/components/tools/GradeCheck";
import { Planner } from "@/components/tools/Planner";
import { TestFinder, type AdmTest } from "@/components/tools/TestFinder";
import { ThaiTime, type Preset } from "@/components/tools/ThaiTime";
import { Tracker } from "@/components/tools/Tracker";
import { todayBangkok } from "@/lib/dates";
import templates from "../../../../data/application-templates.json";
import adm from "../../../../data/admissions-tests.json";
import quiz from "../../../../data/quiz-daily.json";
import subjects from "../../../../data/revision-subjects.json";
import tariff from "../../../../data/ucas-tariff-alevel.json";

export const metadata = {
  title: "Study abroad tools",
  description: "Free tools for Thai international-school students: application tracker, A-Level and IB grade checker, deadlines in Thai time, revision planner and UK admissions test dates.",
  alternates: { canonical: "/tools" },
};

const tests = adm.tests as AdmTest[];
/** Deadlines with a published clock time, for the Thai-time converter. */
const presets: Preset[] = [
  { title: "UCAS deadline, 2027 entry", local: "2027-01-13T18:00", tz: "Europe/London", src: "https://www.ucas.com/events/2027-entry-deadline-for-all-undergraduate-courses-except-those-with-a-15-october-deadline-475546" },
  ...tests.filter((t) => t.id === "tmua").flatMap((t) => t.sittings.filter((s) => s.booking?.endsWith("18:00")).map((s) => ({
    title: `ESAT, TMUA, TARA: booking closes for the ${s.label}`, local: s.booking!, tz: "Europe/London", src: t.src[0].url,
  }))),
];
const JUMP: [string, string][] = [["tracker", "Applications"], ["grade", "Grades vs offer"], ["thai-time", "Thai time"], ["planner", "Revision"], ["tests", "Admissions tests"], ["daily", "Question of the day"]];

export default function Page() {
  const today = todayBangkok();
  return (
    <PageShell current="tools">
      <header className="vhead band"><div className="wrap">
        <h1>Study abroad tools</h1>
        <p>Track applications, check grades against offers, convert deadlines to Thai time, find admissions tests, plan revision and practise one question a day. Your work is saved on this device.</p>
        <div className="tjump" role="navigation" aria-label="Tools">{JUMP.map(([id, n]) => <a key={id} className="chip" href={`#${id}`} style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }}>{n}</a>)}</div>
      </div></header>
      <section className="band"><div className="wrap two">
        <Tracker templates={templates} serverToday={today} />
        <div style={{ display: "grid", gap: 20 }}>
          <GradeCheck tariff={tariff as Record<string, number>} />
          <DailyQuestion questions={quiz as DailyQ[]} serverToday={today} />
        </div>
      </div></section>
      <section className="band alt"><div className="wrap two">
        <ThaiTime presets={presets} serverToday={today} />
        <Planner subjects={subjects} serverToday={today} />
      </div></section>
      <section className="band"><div className="wrap"><TestFinder tests={tests} checked={adm.checked} entry={adm.entry} serverToday={today} /></div></section>
    </PageShell>
  );
}
