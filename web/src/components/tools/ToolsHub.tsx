"use client";
import { daysBetween } from "@/lib/dates";
import { useToday, useUserState } from "@/lib/store";
import { TOOLS } from "@/lib/tools-meta";
import { MONTHS, upcoming } from "@/lib/timeline";
import { weekStats } from "@/lib/week";
import { ToolIcon } from "./ToolIcon";
import { TLink } from "../TLink";

/** Tool cards with a live line from the active child's saved data. */
export function ToolsHub({ serverToday, testDeadline }: { serverToday: string; testDeadline: string }) {
  const today = useToday(serverToday);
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
    <div className="thub">
      {TOOLS.map((x) => (
        <TLink key={x.slug} href={`/tools/${x.slug}`} className="tool" style={{ viewTransitionName: `tc-${x.slug}` }}>
          <ToolIcon d={x.icon} name={`ti-${x.slug}`} />
          <h2 style={{ viewTransitionName: `tt-${x.slug}`, width: "fit-content" }}>{x.title}</h2>
          <p>{x.short}</p>
          {status[x.slug] && <span className="tstat">{status[x.slug]}</span>}
          <span className="tgo" aria-hidden="true">Open →</span>
        </TLink>
      ))}
    </div>
  );
}
