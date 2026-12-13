"use client";
import { useState } from "react";
import Link from "next/link";
import { daysBetween } from "@/lib/dates";
import { useToday, useUserState } from "@/lib/store";
import { TOOLS } from "@/lib/tools-meta";
import { MONTHS, upcoming } from "@/lib/timeline";
import { weekStats } from "@/lib/week";
import { ToolIcon } from "./ToolIcon";
import { TLink } from "../TLink";

const paths = [
  { goal: "Explore careers", steps: [
    ["Career quiz", "/careers/quiz", "Discover fields that match your interests."],
    ["Reading list", "/reading", "Pick a book to explore a subject."],
    ["Timeline", "/tools/timeline", "Plan when to explore your shortlist."],
  ] },
  { goal: "Plan my applications", steps: [
    ["Timeline", "/tools/timeline", "Map out your application year."],
    ["Application tracker", "/tools/applications", "Record each deadline."],
    ["My week", "/tools/my-week", "Schedule your next application task."],
  ] },
  { goal: "Prepare for exams", steps: [
    ["Grades vs offer", "/tools/grades", "Compare your predictions with your target."],
    ["Revision planner", "/tools/revision", "Work back from your exam date."],
    ["My week", "/tools/my-week", "Put revision sessions on your calendar."],
  ] },
] as const;

const sampleResults = {
  ABB: "Two B grades would need to rise to A.",
  AAB: "One B grade would need to rise to A.",
  AAA: "Your predicted grades meet this example offer.",
};

/** Tool cards with a live line from the active child's saved data. */
export function ToolsHub({ serverToday, testDeadline }: { serverToday: string; testDeadline: string }) {
  const today = useToday(serverToday);
  const [path, setPath] = useState<(typeof paths)[number]>(paths[1]);
  const [prediction, setPrediction] = useState<keyof typeof sampleResults>("AAB");
  const { state } = useUserState();
  const t = state.tools;
  const status: Record<string, string> = {};
  const apps = (t.apps ?? []).filter((a) => a.due >= today).sort((a, b) => a.due.localeCompare(b.due));
  status.applications = apps.length ? `${apps.length} on the list · next deadline in ${daysBetween(today, apps[0].due)} days` : "Nothing tracked yet";
  if (t.grade) status.grades = t.grade.mode === "ib" ? `IB target ${t.grade.target}` : t.grade.offer ? `A-Level offer ${t.grade.offer}` : "";
  const td = daysBetween(today, testDeadline);
  status["admissions-tests"] = td >= 0 ? `January test booking closes in ${td} days` : "";
  if (t.plan?.subs.length) { const w = Math.max(0, Math.ceil(daysBetween(today, t.plan.date) / 7)); status.revision = `${t.plan.subs.length} subjects · ${w} weeks to exams`; }
  const wk = weekStats(t, today);
  status["my-week"] = wk.of ? `${wk.pct}% of this week done` : "Plan your week";
  if (t.fly) status["before-you-fly"] = `${t.fly.done.length} steps done${t.fly.date ? ` · flight in ${Math.max(0, daysBetween(today, t.fly.date))} days` : ""}`;
  if (t.money) { const m = today.slice(0, 7), mn = t.money; const left = mn.income.reduce((s, x) => s + x.amt, 0) - mn.bills.reduce((s, x) => s + x.amt, 0) - mn.spend.filter((x) => x.date.startsWith(m)).reduce((s, x) => s + x.amt, 0); status.money = `${left < 0 ? "Over budget by" : "Left this month:"} ${Math.abs(Math.round(left)).toLocaleString("en-US")}`; }
  if (t.timeline) { const nx = upcoming(t.timeline, today, 6)[0]; status.timeline = nx ? `Next: ${nx.title} (${MONTHS[nx.m]} ${nx.y})` : `${t.timeline.events.length} marks`; } else status.timeline = "Make your plan";
  status["daily-question"] = t.daily?.[today] != null ? "Answered today ✓" : "Today’s question is waiting";
  return (
    <>
    <section className="panel goal-picker">
      <h2>What are you working on?</h2>
      <div className="row" role="group" aria-label="Study goal">{paths.map(option => (
        <button key={option.goal} type="button" className="chip" aria-pressed={path === option} onClick={() => setPath(option)}>{option.goal}</button>
      ))}</div>
      <ol key={path.goal} aria-label={path.goal}>{path.steps.map(([name, href, detail]) => (
        <li key={href}><Link className="lnk" href={href}>{name}</Link><p>{detail}</p></li>
      ))}</ol>
      <Link className="btn" href={path.steps[0][1]}>Start with {path.steps[0][0]} →</Link>
    </section>
    <div className="thub">
      {TOOLS.map((x) => x.slug === "grades" ? (
        <section className="tool" key={x.slug}>
          <ToolIcon d={x.icon} /><h2>{x.title}</h2>
          <label>Try an A-Level offer of AAA<br />Predicted grades{" "}
            <select value={prediction} onChange={event => setPrediction(event.target.value as keyof typeof sampleResults)}>
              {Object.keys(sampleResults).map(value => <option key={value}>{value}</option>)}
            </select>
          </label>
          <p aria-live="polite">{sampleResults[prediction]}</p>
          {status.grades && <span className="tstat">{status.grades}</span>}
          <Link className="lnk" href="/tools/grades">Check my A-Level or IB offer →</Link>
        </section>
      ) : (
        <TLink key={x.slug} href={`/tools/${x.slug}`} className="tool" style={{ viewTransitionName: `tc-${x.slug}` }}>
          <ToolIcon d={x.icon} name={`ti-${x.slug}`} />
          <h2 style={{ viewTransitionName: `tt-${x.slug}`, width: "fit-content" }}>{x.title}</h2>
          <p>{x.short}</p>
          {status[x.slug] && <span className="tstat">{status[x.slug]}</span>}
          <span className="tgo" aria-hidden="true">Open →</span>
        </TLink>
      ))}
    </div>
    </>
  );
}
