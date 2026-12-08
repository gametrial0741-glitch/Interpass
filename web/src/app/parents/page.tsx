import Link from "next/link";
import { CostCalc, type CostCountry } from "@/components/parents/CostCalc";
import { EnglishCheck } from "@/components/parents/EnglishCheck";
import { ParentDates, type PDate } from "@/components/parents/ParentDates";
import { ParentPlansCard } from "@/components/family/ParentPlan";
import { ProfileBar } from "@/components/profile/ProfileBar";
import { PageShell } from "@/components/SiteNav";
import { getEvents } from "@/lib/content";
import { todayBangkok } from "@/lib/dates";
import costs from "../../../../data/cost-presets.json";
import faq from "../../../../data/faq.draft.json";
import adm from "../../../../data/admissions-tests.json";
import { Eyebrow } from "@/components/Eyebrow";

export const metadata = {
  title: "For parents",
  description: "Study abroad costs in Thai baht for the UK, US, Australia, New Zealand, Singapore and China, English score checks against visa rules, and key dates for parents.",
  alternates: { canonical: "/parents" },
};

/** Why each date matters to a parent. Keys are event ids in data/events.json. */
const WHY: Record<number, string> = {
  4: "The application goes in before this date. Check the personal statement and the school reference are finished.",
  8: "Plan family travel and visa appointments around the exam weeks.",
  11: "Offers are confirmed on results day. Be reachable, and keep visa documents ready.",
  12: "Offers are confirmed on results day. Be reachable, and keep visa documents ready.",
  13: "Offers are confirmed on results day. Be reachable, and keep visa documents ready.",
};
const jan = adm.tests.find((t) => t.id === "tmua")!.sittings.find((s) => s.label === "January sitting")!;

export default function Page() {
  const today = todayBangkok();
  const dates: PDate[] = [
    ...getEvents().filter((e) => WHY[e.id]).map((e) => ({ date: e.date, title: e.title, note: e.note, why: WHY[e.id] })),
    { date: jan.booking!.slice(0, 10), title: "ESAT, TMUA, TARA: last day to book the January test", note: "18:00 UK (01:00 next day in Thailand)", why: "Booking needs a payment card. Bursary requests close 14 Dec." },
  ];
  const answered = (faq as { q: string; a: string; status: string }[]).filter((x) => x.status === "published");
  return (
    <PageShell current="parents">
      <header className="vhead band"><div className="wrap">
        <Eyebrow trail="Parent portal" /><h1>For <em>parents</em></h1>
        <p>Work out yearly costs in Thai baht, check your child’s English scores against visa rules, and see the dates that need you.</p>
      </div></header>
      <section className="band"><div className="wrap" style={{ marginBottom: 20, display: "grid", gap: 20 }}><ParentPlansCard /><ProfileBar /></div><div className="wrap two">
        <CostCalc countries={costs.countries as Record<string, CostCountry>} checked={costs.checked} rateSource={costs.rateSource} />
        <EnglishCheck rules={costs.english.rules} examples={costs.english.examples} />
      </div></section>
      <section className="band alt"><div className="wrap two">
        <ParentDates items={dates} serverToday={today} />
        <div className="panel" id="ask">
          <h2>Ask a counsellor</h2>
          {answered.length > 0 ? answered.map((x) => (
            <details key={x.q} className="res" style={{ display: "block" }}><summary style={{ fontWeight: 600, cursor: "pointer" }}>{x.q}</summary><p style={{ margin: "8px 0 0" }}>{x.a}</p></details>
          )) : <p style={{ margin: 0 }}>Answers to common parent questions are being reviewed by our counsellors and will appear here.</p>}
          <p style={{ margin: 0 }}>Every family’s case is different. A free 30-minute call covers costs, school or university choices and visas.</p>
          <div><Link className="pri" href="/book" style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }}>Book a free consultation</Link></div>
        </div>
      </div></section>
    </PageShell>
  );
}
