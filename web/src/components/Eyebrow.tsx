import { Fragment } from "react";
import { todayBangkok } from "@/lib/dates";

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Small blue label above a page title: "TOOLS / TIMELINE / DEC 2026". */
export function Eyebrow({ trail, date = true, today }: { trail: string | string[]; date?: boolean; today?: string }) {
  const t = today ?? todayBangkok();
  const parts = [...[trail].flat(), ...(date ? [`${MON[Number(t.slice(5, 7)) - 1]} ${t.slice(0, 4)}`] : [])];
  return <p className="eyebrow">{parts.map((x, i) => <Fragment key={i}>{i > 0 && <span aria-hidden="true">/</span>}<span>{x}</span></Fragment>)}</p>;
}
