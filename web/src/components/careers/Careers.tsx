"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { activeProfile, updateTool, useToday, useUserState } from "@/lib/store";
import { yearFromProfile } from "@/lib/timeline";
import { ACT_NAMES, CAREERS, actPassed, CLUSTERS, addToTimeline, campsFor, careerById, hasSubject, sortActs, subjectPlan, type Act, type Career } from "@/lib/careers";
import reading from "../../../../data/reading-list.json";
import tests from "../../../../data/admissions-tests.json";

const YR = (y: number) => `Year ${y}`;
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const TEST = Object.fromEntries(tests.tests.map((t) => [t.id, t]));

function usePicks() {
  const { state } = useUserState();
  const picks = state.tools.careers ?? [];
  const toggle = (id: string) => updateTool("careers", (v) => ((v ?? []).includes(id) ? (v ?? []).filter((x) => x !== id) : [...(v ?? []), id]));
  return { state, picks, toggle };
}

/** ☆ I'm interested, saved for the active child. */
export function StarButton({ id, name }: { id: string; name: string }) {
  const { picks, toggle } = usePicks();
  const on = picks.includes(id);
  return (
    <button className={`cstar${on ? " on" : ""}`} aria-pressed={on} onClick={() => toggle(id)} aria-label={`${on ? "Remove" : "Add"} ${name} ${on ? "from" : "to"} careers I like`}>
      <span aria-hidden="true">{on ? "★" : "☆"}</span> {on ? "Interested" : "I’m interested"}
    </button>
  );
}

/** Adds a career's activities (or the combined plan's) to the student's timeline. */
export function AddActs({ acts, label = "Add to my timeline", serverToday }: { acts: { title: string; k: string; yr: number; m: number; note?: string }[]; label?: string; serverToday: string }) {
  const { state } = useUserState();
  const today = useToday(serverToday);
  const [msg, setMsg] = useState("");
  const kid = activeProfile(state);
  const go = () => {
    const t = state.tools.timeline;
    const yearNow = yearFromProfile(kid?.year) || t?.yearNow || 0;
    if (!yearNow) { setMsg("Add your school year on your profile first, so we can place these in the right year."); return; }
    const route = /IB/.test(kid?.curriculum ?? "") ? "ib" : /AP/.test(kid?.curriculum ?? "") ? "us" : "igcse-alevel";
    const { timeline, added } = addToTimeline(t, acts, { yearNow, route, today });
    updateTool("timeline", () => timeline);
    setMsg(added ? `Added ${added} mark${added > 1 ? "s" : ""} to your timeline.` : "These are already on your timeline.");
  };
  return (
    <div className="caddrow">
      <button className="pri" onClick={go}>{label}</button>
      <span className="note" role="status">{msg}{msg.startsWith("Add your") ? <> <Link className="lnk" href="/profile">Open profile</Link></> : msg ? <> <Link className="lnk" href="/tools/timeline">Open timeline</Link></> : null}</span>
    </div>
  );
}

/** Career cards with cluster filter and the ☆ toggle. */
export function CareerGrid() {
  const { picks } = usePicks();
  const [cl, setCl] = useState("all");
  const [q, setQ] = useState("");
  const list = CAREERS.filter((c) => (cl === "all" || (cl === "mine" ? picks.includes(c.id) : c.cluster === cl)) && (!q || `${c.name} ${c.what} ${c.skills.join(" ")}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <div className="cgridwrap">
      <div className="cfilters">
        <input type="search" placeholder="Search careers or skills" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search careers" />
        <div className="cchips" role="group" aria-label="Filter">
          {[["all", "All"], ...CLUSTERS.map((c) => [c.k, c.name]), ["mine", `★ Mine (${picks.length})`]].map(([k, n]) => (
            <button key={k} className="chip" aria-pressed={cl === k} onClick={() => setCl(k)}>{n}</button>
          ))}
        </div>
      </div>
      {list.length ? (
        <ul className="cgrid">
          {list.map((c) => (
            <li key={c.id} className={`ccard${picks.includes(c.id) ? " on" : ""}`}>
              <Link href={`/careers/${c.id}`} className="ccard-link">
                <span className="cicon" aria-hidden="true">{c.icon}</span>
                <b>{c.name}</b>
                <span className="note">{CLUSTERS.find((x) => x.k === c.cluster)?.name}</span>
                <span className="cwhat">{c.what.split(". ")[0]}.</span>
              </Link>
              <StarButton id={c.id} name={c.name} />
            </li>
          ))}
        </ul>
      ) : <p className="note">{cl === "mine" ? "No careers picked yet. Tap “I’m interested” on any career." : "No careers match."}</p>}
    </div>
  );
}

/** The combined plan for every career the student picked: subjects, activities, tests, books, summer schools. */
export function CareerPlan({ serverToday }: { serverToday: string }) {
  const { state, picks, toggle } = usePicks();
  const today = useToday(serverToday);
  const kid = activeProfile(state);
  const list = picks.map(careerById).filter(Boolean) as Career[];
  const plan = useMemo(() => subjectPlan(list), [list.map((c) => c.id).join()]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!list.length) return (
    <div className="panel cplan-empty" id="plan">
      <h2>Your plan</h2>
      <p style={{ margin: 0 }}>Tap <b>☆ I’m interested</b> on the careers you like. Pick one or several: we’ll show the subjects to choose and the activities to do for all of them together.</p>
    </div>
  );
  const mine = kid?.subjects ?? [];
  const acts = sortActs(list.flatMap((c) => (c.activities as Act[]).map((a) => ({ ...a, for: c.name }))))
    .filter((a, i, arr) => arr.findIndex((b) => b.t === a.t) === i)
    .map((a) => ({ ...a, for: list.filter((c) => c.activities.some((b) => b.t === a.t)).map((c) => c.name) }));
  const testIds = [...new Set(list.flatMap((c) => c.tests))];
  const books = [...new Set(list.flatMap((c) => c.books))].map((id) => reading.books.find((b) => b.id === id)).filter(Boolean);
  const camps = [...new Map(list.flatMap(campsFor).map((x) => [x.n, x])).values()];
  const pickGroups = list.filter((c) => c.subjects.pickN > 0);
  const ib = /IB/.test(kid?.curriculum ?? "");
  const yearNow = yearFromProfile(kid?.year);
  return (
    <div className="panel cplan" id="plan">
      <div className="cplan-head">
        <h2>Your plan{kid ? ` for ${kid.name}` : ""}</h2>
        <div className="cpicked">{list.map((c) => <span key={c.id} className="cpick"><Link href={`/careers/${c.id}`}>{c.icon} {c.name}</Link><button className="mini" onClick={() => toggle(c.id)} aria-label={`Remove ${c.name}`}>×</button></span>)}</div>
      </div>

      <section className="csec">
        <h3>Subjects to choose {ib ? "(IB)" : "(A-Level or IB HL)"}</h3>
        <p className="note" style={{ margin: 0 }}>Universities set these. Always check the course page for the exact university you want.{mine.length ? " ✓ = already on your profile." : ""}</p>
        <table className="csubj">
          <thead><tr><th scope="col">Subject</th><th scope="col">Why</th></tr></thead>
          <tbody>{plan.all.map((s) => (
            <tr key={s.name} className={s.must.length ? "must" : ""}>
              <th scope="row">{hasSubject(mine, s.name) ? <span className="cok" aria-label="On your profile">✓ </span> : null}{s.name}</th>
              <td><div className="cneeds">
                {s.must.length ? <span className="cneed req">Required for {s.must.join(", ")}</span> : null}
                {s.pick.length ? <span className="cneed one">One option for {s.pick.join(", ")}</span> : null}
                {s.good.length ? <span className="cneed use">Useful for {s.good.join(", ")}</span> : null}
              </div></td>
            </tr>
          ))}</tbody>
        </table>
        {pickGroups.length ? <ul className="cpickrules">{pickGroups.map((c) => <li key={c.id}><b>{c.name}:</b> {c.subjects.must.length ? `${c.subjects.must.join(" and ")} plus ` : ""}at least {c.subjects.pickN} of {c.subjects.pick.join(", ")}.</li>)}</ul> : null}
        <p style={{ margin: 0 }}><b>IGCSE:</b> {plan.igcse.join(", ")}.</p>
      </section>

      <section className="csec">
        <h3>Activities to do</h3>
        <ol className="cacts">{acts.map((a) => (
          <li key={a.t}>
            <span className="cwhen">{actPassed(a, yearNow, today) ? <>Start now<small>was {YR(a.yr)} · {MON[a.m]}</small></> : `${YR(a.yr)} · ${MON[a.m]}`}</span>
            <div><b>{a.t}</b> <span className="ctag">{ACT_NAMES[a.k]}</span><p>{a.d} {a.url ? <a className="lnk" href={a.url} target="_blank" rel="noopener noreferrer">Official page ↗</a> : null}</p><span className="note">For {a.for.join(", ")}</span></div>
          </li>
        ))}</ol>
        <AddActs serverToday={serverToday} label="Add all to my timeline" acts={acts.map((a) => ({ title: a.t, k: a.k, yr: a.yr, m: a.m, note: a.d }))} />
      </section>

      {testIds.length ? (
        <section className="csec">
          <h3>Admissions tests</h3>
          <ul className="clinks">{testIds.map((id) => TEST[id] && <li key={id}><b>{TEST[id].name}</b> · {TEST[id].full}. <Link className="lnk" href="/tools/admissions-tests">Dates and who asks for it →</Link></li>)}</ul>
        </section>
      ) : null}

      <div className="ctwo">
        {books.length ? (
          <section className="csec">
            <h3>Books to start with</h3>
            <ul className="clinks">{books.map((b) => b && <li key={b.id}><Link className="lnk" href="/reading">{b.title}</Link> <span className="note">{b.author}</span></li>)}</ul>
          </section>
        ) : null}
        {camps.length ? (
          <section className="csec">
            <h3>Summer schools</h3>
            <ul className="clinks">{camps.map((x) => <li key={x.n}><a className="lnk" href={x.url} target="_blank" rel="noopener noreferrer">{x.n} ↗</a> <span className="note">{x.org}{x.a ? ` · ages ${x.a[0] || "up"} to ${x.a[1]}` : ""}</span></li>)}</ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}

/** Small "careers I like" card for /my. */
export function MyCareers() {
  const { picks } = usePicks();
  const list = picks.map(careerById).filter(Boolean) as Career[];
  return (
    <div className="panel" style={{ gap: 10 }}>
      <h2 style={{ fontSize: 20 }}>Careers I like</h2>
      {list.length ? <p style={{ margin: 0 }}>{list.map((c) => `${c.icon} ${c.name}`).join(" · ")}</p> : <p className="note" style={{ margin: 0 }}>Not picked yet. Explore careers to see which subjects and activities suit them.</p>}
      <Link className="lnk" href={list.length ? "/careers#plan" : "/careers"}>{list.length ? "See my subject and activity plan →" : "Explore careers →"}</Link>
      {!list.length && <Link className="lnk" href="/careers/quiz">Take the career quiz →</Link>}
    </div>
  );
}
