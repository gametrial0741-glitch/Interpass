import Link from "next/link";
import { Calendar } from "./Calendar";
import { NextDeadline, Ticker } from "./Countdown";
import { Missions } from "./Missions";
import { NewsHome, type Tile } from "./NewsHome";
import { NewsQuiz } from "./NewsQuiz";
import { Passport } from "./Passport";
import { PageShell } from "./SiteNav";
import { CATS, CTRY, EDITOR_PICKS, EVENT_FILTERS, GRADES, LAST_CHECKED, STAMPS, getEvents, getHub, getNewsQuiz, getPosts, sortPosts, sourceStats } from "@/lib/content";
import { fmtDate, todayBangkok } from "@/lib/dates";
import type { Category, Country } from "@/lib/types";

/** Server component: filters/sorts and passes slim tiles to the client. */
export async function HomePage({ country }: { country: Country | "all" }) {
  const serverToday = todayBangkok(), events = getEvents(), quiz = getNewsQuiz();
  const all = await getPosts();
  const posts = sortPosts(all.filter((p) => country === "all" || p.k === "glo" || p.k === country));
  const tiles: Tile[] = posts.map(({ id, slug, c, k, g, d, img, imgAlt, en }) => ({ id, slug, c, k, g, d, img, imgAlt, t: en.t, s: en.s }));
  const categories = Object.fromEntries((Object.keys(CATS) as Category[]).map((c) => [c, CATS[c].label])) as Record<Category, string>;
  const slugs = Object.fromEntries(all.map((p) => [p.id, p.slug]));
  const st = sourceStats(all);
  const stats = `${st.stories} stories from ${st.sources} sources · every story fact-checked · updated ${fmtDate(st.updated)}`;
  const hubRows = country !== "all" ? getHub(country) : undefined;
  const hub = hubRows && (
    <div className="hub">
      <h2>Studying in {CTRY[country as Country]}: at a glance</h2>
      <dl>{hubRows.map((r) => <div key={r.label} style={{ display: "contents" }}><dt>{r.label}</dt><dd>{r.text}</dd></div>)}</dl>
      <span className="note">Summarised from the stories on this page · last checked {fmtDate(LAST_CHECKED)}</span>
    </div>
  );
  return (
    <PageShell current="news">
      <Ticker events={events} serverToday={serverToday} />
      <NewsHome country={country} tiles={tiles} serverToday={serverToday} stats={stats} countries={CTRY} categories={categories} grades={GRADES} hub={hub}>
        <div className="widget">
          <h3>Top stories this week</h3>
          <ol className="picks">{EDITOR_PICKS.map((id) => all.find((p) => p.id === id)).filter((p) => !!p).map((p) => (
            <li key={p.id}><Link href={`/news/${p.slug}`}>{p.en.t}</Link></li>
          ))}</ol>
          <span className="note">Picked by our editors</span>
        </div>
        <NextDeadline events={events} serverToday={serverToday} />
        <Passport stamps={STAMPS} serverToday={serverToday} />
        <Missions quizId={quiz.id} quizLength={quiz.items.length} serverToday={serverToday} />
        <NewsQuiz quiz={quiz} slugs={slugs} />
      </NewsHome>
      <Calendar events={events} filters={EVENT_FILTERS} serverToday={serverToday} />
    </PageShell>
  );
}
