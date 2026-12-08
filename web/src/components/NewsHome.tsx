"use client";
import Link from "next/link";
import { useState } from "react";
import { Art } from "./Art";
import { ago, daysBetween } from "@/lib/dates";
import { activeProfile, useToday, useUserState } from "@/lib/store";
import type { Category, Country, Grade, Post } from "@/lib/types";
import { Eyebrow } from "./Eyebrow";

export type Tile = Pick<Post, "id" | "slug" | "c" | "k" | "g" | "d" | "img" | "imgAlt"> & { t: string; s: string };

interface Props {
  country: Country | "all"; tiles: Tile[]; serverToday: string; stats: string;
  countries: Record<Country, string>; categories: Record<Category, string>; grades: Record<Grade, string>;
  hub?: React.ReactNode; children: React.ReactNode; // hub box + sidebar are server-rendered
}

export function NewsHome({ country, tiles, serverToday, stats, countries, categories, grades, hub, children }: Props) {
  const [grade, setGrade] = useState<Grade | "all">("all");
  const { state } = useUserState();
  const today = useToday(serverToday);
  const xs = tiles.filter((p) => grade === "all" || p.g.includes(grade)); // already sorted & country-filtered on the server

  const tile = (p: Tile, cls = "") => (
    <Link key={p.id} className={`story ${cls}`} href={`/news/${p.slug}`}>
      <Art post={p} />
      <h3>{p.t}</h3>
      {(cls === "lead" || cls === "mid") && <p>{p.s}</p>}
      <span className="sm">
        <span>{ago(daysBetween(p.d, today))}</span>
        <span className="k">{countries[p.k]}</span>
        {state.stamps.includes(`post:${p.id}`) && <span className="read">Read</span>}
      </span>
    </Link>
  );

  // "For <child>": stories matching the active profile's countries and year group, unread first.
  const prof = activeProfile(state);
  const band: Grade | null = prof?.year ? (/G(6|7|8) /.test(prof.year) ? "low" : /G(9|10) /.test(prof.year) ? "mid" : "up") : null;
  const forYou = prof && country === "all" ? tiles
    .map((p) => ({ p, score: (prof.countries.includes(p.k) ? 2 : p.k === "glo" ? 1 : 0) + (band && p.g.includes(band) ? 1 : 0), read: state.stamps.includes(`post:${p.id}`) }))
    .filter((x) => x.score >= (prof.countries.length ? 2 : 1))
    .sort((a, b) => Number(a.read) - Number(b.read) || b.score - a.score || b.p.d.localeCompare(a.p.d))
    .slice(0, 4).map((x) => x.p) : [];

  const [L, ...more] = xs;
  const S = more.slice(0, 2), R = more.slice(2, 6), rest = more.slice(6);
  const groups = (Object.keys(categories) as Category[]).map((c) => [c, rest.filter((p) => p.c === c)] as const).filter(([, ps]) => ps.length);

  return (
    <>
      <div className="secbar"><div className="wrap">
        <Link className="stab" href="/" aria-current={country === "all" ? "page" : undefined}>Home</Link>
        {(Object.keys(countries) as Country[]).filter((k) => k !== "glo").map((k) => (
          <Link key={k} className="stab" href={`/country/${k}`} aria-current={country === k ? "page" : undefined}>{countries[k]}</Link>
        ))}
        <select aria-label="Year group" style={{ marginLeft: "auto" }} value={grade} onChange={(e) => setGrade(e.target.value as Grade | "all")}>
          <option value="all">All year groups</option>
          {(Object.entries(grades) as [Grade, string][]).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div></div>

      <section className="band"><div className="wrap">
        <div className="dateline"><div><Eyebrow trail={country === "all" ? "InterPass news" : ["News", countries[country]]} today={serverToday} /><h1>{country === "all" ? "Study abroad news today" : `Studying in ${countries[country]}`}</h1></div><span className="note">{stats}</span></div>
        {hub}
        {prof && country === "all" && (
          <div className="foryou">
            <div className="sec" style={{ marginBottom: 12 }}>
              <h2><span className="pav" aria-hidden="true">{prof.name.slice(0, 1).toUpperCase()}</span>For {prof.name}</h2>
              <span className="note">{[prof.countries.map((k) => countries[k as Country]).join(", "), prof.year].filter(Boolean).join(" · ") || "Add countries and year group to the profile"} · <Link href="/profile">Edit profile</Link></span>
            </div>
            {forYou.length ? <div className="row4">{forYou.map((p) => tile(p))}</div> : <p className="note">No stories match this profile yet. New stories for {prof.countries.map((k) => countries[k as Country]).join(", ") || "these countries"} will show here.</p>}
          </div>
        )}
        {!L ? <div className="empty">No stories in this section for the selected year group yet. Try “Home” or “All year groups”.</div> : (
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
                <h2 className="shead">Browse by topic</h2>
                <div className="row">{(Object.keys(categories) as Category[]).map((k) => (
                  <span key={k} className="pill">{categories[k]} {xs.filter((p) => p.c === k).length}</span>
                ))}</div>
                <p className="note">All stories for this filter are shown above.</p>
              </>
            )}
          </div>
          <aside className="side">{children}</aside>
        </div>
      </div></section>
    </>
  );
}
