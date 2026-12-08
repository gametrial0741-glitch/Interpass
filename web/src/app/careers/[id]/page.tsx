import Link from "next/link";
import { notFound } from "next/navigation";
import { AddActs, StarButton } from "@/components/careers/Careers";
import { PayChart } from "@/components/careers/PayChart";
import { PageShell } from "@/components/SiteNav";
import { ViewReady } from "@/components/TLink";
import { ACT_NAMES, CAREERS, CHECKED, CLUSTERS, campsFor, careerById, sortActs } from "@/lib/careers";
import { fmtDate, todayBangkok } from "@/lib/dates";
import reading from "../../../../../data/reading-list.json";
import tests from "../../../../../data/admissions-tests.json";
import { Eyebrow } from "@/components/Eyebrow";

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const dynamicParams = false;
export const generateStaticParams = () => CAREERS.map((c) => ({ id: c.id }));
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const c = careerById((await params).id);
  if (!c) return {};
  return { title: `${c.name}: skills, pay and subjects`, description: `${c.what.split(". ")[0]}. Skills, pay in the UK, USA and Australia, subjects to choose and what to do at school.`, alternates: { canonical: `/careers/${c.id}` } };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const c = careerById((await params).id);
  if (!c) notFound();
  const s = c.subjects as typeof c.subjects & { note?: string };
  const books = c.books.map((id) => reading.books.find((b) => b.id === id)).filter(Boolean);
  const camps = campsFor(c);
  const acts = sortActs(c.activities);
  const others = CAREERS.filter((x) => x.cluster === c.cluster && x.id !== c.id);
  return (
    <PageShell current="careers">
      <header className="vhead band"><div className="wrap">
        <Link className="crumb" href="/careers">← All careers</Link>
        <Eyebrow trail="Careers" /><div className="chero">
          <span className="cicon big-ic" aria-hidden="true">{c.icon}</span>
          <div><h1>{c.name}</h1><p style={{ marginTop: 6 }}>{CLUSTERS.find((x) => x.k === c.cluster)?.name}</p></div>
          <StarButton id={c.id} name={c.name} />
        </div>
        <p>{c.what}</p>
      </div></header>
      <section className="band"><div className="wrap cdetail">
        <ViewReady />
        <div className="ctwo">
          <div className="panel">
            <h2>A day might include</h2>
            <ul className="cday">{c.day.map((d) => <li key={d}>{d}</li>)}</ul>
            <h3>Skills you use</h3>
            <ul className="cskills">{c.skills.map((k) => <li key={k}>{k}</li>)}</ul>
            <h3>How you get there</h3>
            <p style={{ margin: 0 }}>{c.path}</p>
          </div>
          <div className="panel">
            <h2>Read and watch</h2>
            <ul className="cmedia">{c.links.map((l) => (
              <li key={l.url}><a href={l.url} target="_blank" rel="noopener noreferrer"><span className={`cmi ${l.kind}`} aria-hidden="true">{l.kind === "video" ? "▶" : "≡"}</span><span><b>{l.name}</b><small>{l.kind === "video" ? "Video · CareerOneStop, US Department of Labor" : new URL(l.url).hostname.replace(/^www\./, "")}</small></span></a></li>
            ))}</ul>
            <p className="note" style={{ margin: 0 }}>Opens the official page in a new tab.</p>
          </div>
        </div>

        <div className="panel">
          <h2>What it pays</h2>
          <PayChart c={c} />
        </div>

        <div className="panel">
          <h2>Subjects to choose</h2>
          <div className="csubjgrid">
            {s.must.length ? <div><span className="cneed req">Required</span><p>{s.must.join(", ")}</p></div> : null}
            {s.pickN ? <div><span className="cneed one">At least {s.pickN} of</span><p>{s.pick.join(", ")}</p></div> : null}
            {s.good.length ? <div><span className="cneed use">Useful</span><p>{s.good.join(", ")}</p></div> : null}
            <div><span className="cneed">IGCSE</span><p>{s.igcse.join(", ")}</p></div>
            <div><span className="cneed">IB Diploma</span><p>{s.ib}</p></div>
          </div>
          {s.note ? <p style={{ margin: 0 }}>{s.note}</p> : null}
          <p className="note" style={{ margin: 0 }}>Source: <a className="lnk" href={s.src.url} target="_blank" rel="noopener noreferrer">{s.src.name}</a>. Other universities differ, so check each course page.</p>
        </div>

        <div className="panel">
          <h2>What to do at school</h2>
          <ol className="cacts">{acts.map((a) => {
            const u = (a as typeof a & { url?: string }).url;
            return (
              <li key={a.t}><span className="cwhen">Year {a.yr} · {MON[a.m]}</span>
                <div><b>{a.t}</b> <span className="ctag">{ACT_NAMES[a.k]}</span><p>{a.d} {u ? <a className="lnk" href={u} target="_blank" rel="noopener noreferrer">Official page ↗</a> : null}</p></div>
              </li>
            );
          })}</ol>
          <AddActs serverToday={todayBangkok()} acts={acts.map((a) => ({ title: a.t, k: a.k, yr: a.yr, m: a.m, note: a.d }))} />
          {c.tests.length ? <p style={{ margin: 0 }}><b>Admissions tests:</b> {c.tests.map((id) => tests.tests.find((t) => t.id === id)?.name).join(", ")} · <Link className="lnk" href="/tools/admissions-tests">dates and who asks for them →</Link></p> : null}
          <div className="ctwo">
            {books.length ? <div><h3>Books to start with</h3><ul className="clinks">{books.map((b) => b && <li key={b.id}><Link className="lnk" href="/reading">{b.title}</Link> <span className="note">{b.author}</span></li>)}</ul></div> : null}
            {camps.length ? <div><h3>Summer schools</h3><ul className="clinks">{camps.map((x) => <li key={x.n}><a className="lnk" href={x.url} target="_blank" rel="noopener noreferrer">{x.n} ↗</a> <span className="note">{x.org}</span></li>)}</ul></div> : null}
          </div>
        </div>

        {others.length ? (
          <div className="cmore"><span className="note">More in {CLUSTERS.find((x) => x.k === c.cluster)?.name}:</span>{others.map((x) => <Link key={x.id} className="chip" href={`/careers/${x.id}`}>{x.icon} {x.name}</Link>)}<Link className="lnk" href="/careers#plan">See my plan →</Link></div>
        ) : null}
        <p className="note" style={{ margin: 0 }}>Checked {fmtDate(CHECKED)}. Pay is a guide only.</p>
      </div></section>
    </PageShell>
  );
}
