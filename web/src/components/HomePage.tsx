import Link from "next/link";
import { Calendar } from "./Calendar";
import { NextDeadline, Ticker } from "./Countdown";
import { NewsHome, type Tile } from "./NewsHome";
import { NewsQuiz } from "./NewsQuiz";
import { Passport } from "./Passport";
import { SiteFooter, SiteNav } from "./SiteNav";
import { CATS, CAT_EN, CTRY, EDITOR_PICKS, EVENT_FILTERS, GRADES, STAMPS, getEvents, getNewsQuiz, getPostById, getPosts, sortPosts } from "@/lib/content";
import { todayBangkok } from "@/lib/dates";
import { UI } from "@/lib/i18n";
import type { Category, Country, Lang } from "@/lib/types";

/** Server component: does the filtering/sorting and passes slim tiles to the client. */
export function HomePage({ lang, country }: { lang: Lang; country: Country | "all" }) {
  const t = UI[lang], serverToday = todayBangkok(), events = getEvents();
  const posts = sortPosts(getPosts().filter((p) => country === "all" || p.k === "glo" || p.k === country));
  const tiles: Tile[] = posts.map(({ id, slug, c, k, g, d, ...p }) => ({ id, slug, c, k, g, d, t: p[lang].t, s: p[lang].s }));
  const categories = Object.fromEntries((Object.keys(CATS) as Category[]).map((c) => [c, lang === "th" ? CATS[c].th : CAT_EN[c]])) as Record<Category, string>;
  const countries = { ...CTRY, glo: lang === "th" ? CTRY.glo : "Global" };
  const slugs = Object.fromEntries(getPosts().map((p) => [p.id, p.slug]));
  return (
    <>
      <SiteNav lang={lang} current="news" />
      <main>
        <Ticker events={events} lang={lang} serverToday={serverToday} />
        <NewsHome lang={lang} country={country} tiles={tiles} serverToday={serverToday} countries={countries} categories={categories} grades={GRADES}>
          <div className="widget">
            <h3>{t.picks}</h3>
            <ol className="picks">{EDITOR_PICKS.map((id) => getPostById(id)).filter((p) => !!p).map((p) => (
              <li key={p.id}><Link href={`/${lang}/news/${p.slug}`} style={{ fontWeight: 600, textDecoration: "none", display: "block", minHeight: 44, fontSize: 15 }}>{p[lang].t}</Link></li>
            ))}</ol>
            <span className="note">{t.picksNote}</span>
          </div>
          <NextDeadline events={events} lang={lang} serverToday={serverToday} />
          <Passport stamps={STAMPS} lang={lang} />
          <NewsQuiz quiz={getNewsQuiz()} slugs={slugs} lang={lang} />
        </NewsHome>
        <Calendar events={events} filters={EVENT_FILTERS} lang={lang} serverToday={serverToday} />
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
