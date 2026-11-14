"use client";
import Link from "next/link";
import { useState } from "react";
import { Art } from "./Art";
import { daysBetween } from "@/lib/dates";
import { UI } from "@/lib/i18n";
import { useToday, useUserState } from "@/lib/store";
import type { Category, Country, Grade, Lang } from "@/lib/types";

export interface Tile { id: number; slug: string; c: Category; k: Country; g: Grade[]; d: string; t: string; s: string }

interface Props {
  lang: Lang; country: Country | "all"; tiles: Tile[]; serverToday: string;
  countries: Record<Country, string>; categories: Record<Category, string>; grades: Record<Grade, string>;
  children: React.ReactNode; // sidebar
}

export function NewsHome({ lang, country, tiles, serverToday, countries, categories, grades, children }: Props) {
  const [grade, setGrade] = useState<Grade | "all">("all");
  const { state } = useUserState();
  const today = useToday(serverToday), t = UI[lang];
  const base = `/${lang}`, other = lang === "th" ? "en" : "th";
  const path = country === "all" ? "" : `/country/${country}`;
  const xs = tiles.filter((p) => grade === "all" || p.g.includes(grade)); // already sorted & country-filtered on the server

  const tile = (p: Tile, cls = "") => (
    <Link key={p.id} className={`story ${cls}`} href={`${base}/news/${p.slug}`}>
      <Art post={p} />
      <h3>{p.t}</h3>
      {(cls === "lead" || cls === "mid") && <p>{p.s}</p>}
      <span className="sm">
        <span>{t.ago(daysBetween(p.d, today))}</span>
        <span className="k">{countries[p.k]}</span>
        {state.stamps.includes(`post:${p.id}`) && <span className="read">{t.read}</span>}
      </span>
    </Link>
  );

  const [L, ...more] = xs;
  const S = more.slice(0, 2), R = more.slice(2, 6), rest = more.slice(6);
  const groups = (Object.keys(categories) as Category[]).map((c) => [c, rest.filter((p) => p.c === c)] as const).filter(([, ps]) => ps.length);

  return (
    <>
      <div className="secbar"><div className="wrap">
        <Link className="stab" href={base} aria-current={country === "all" ? "page" : undefined}>{t.home}</Link>
        {(Object.keys(countries) as Country[]).filter((k) => k !== "glo").map((k) => (
          <Link key={k} className="stab" href={`${base}/country/${k}`} aria-current={country === k ? "page" : undefined}>{countries[k]}</Link>
        ))}
        <Link className="stab" href={`/${other}${path}`} hrefLang={other} style={{ marginLeft: "auto", fontWeight: 600 }} aria-label={lang === "th" ? "Switch to English" : "เปลี่ยนเป็นภาษาไทย"}>{t.switchLang}</Link>
        <select aria-label={lang === "th" ? "ระดับชั้น" : "Grade"} value={grade} onChange={(e) => setGrade(e.target.value as Grade | "all")}>
          <option value="all">{t.allGrades}</option>
          {(Object.entries(grades) as [Grade, string][]).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div></div>

      <section className="band"><div className="wrap">
        <div className="dateline"><h1>{t.todayNews}</h1><span className="note">{t.dateline}</span></div>
        {!L ? <div className="empty">{t.empty}</div> : (
          <>
            <div className="top">{tile(L, "lead")}<div className="side">{S.map((p) => tile(p))}</div></div>
            {R.length > 0 && <div className="row4">{R.map((p) => tile(p))}</div>}
          </>
        )}
        <div className="main2">
          <div>
            {groups.length ? groups.map(([c, ps]) => (
              <div key={c}><h2 className="shead">{categories[c]}</h2><div className="row3">{ps.map((p) => tile(p, "mid"))}</div></div>
            )) : (
              <>
                <h2 className="shead">{t.byCat}</h2>
                <div className="row">{(Object.keys(categories) as Category[]).map((k) => (
                  <span key={k} className="pill">{categories[k]} {xs.filter((p) => p.c === k).length}</span>
                ))}</div>
                <p className="note">{t.allShown}</p>
              </>
            )}
          </div>
          <aside className="side">{children}</aside>
        </div>
      </div></section>
    </>
  );
}
