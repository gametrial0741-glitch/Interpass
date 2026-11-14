import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Art } from "@/components/Art";
import { ArticleBody } from "@/components/ArticleBody";
import { ArticleTools, SaveButton, StampOnRead } from "@/components/ArticleTools";
import { SiteFooter, SiteNav } from "@/components/SiteNav";
import { CATS, CAT_EN, CTRY, getGlossary, getPost, getPosts } from "@/lib/content";
import { fmtDate } from "@/lib/dates";
import { glossify, type Seg } from "@/lib/glossary";
import { ARTICLE } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

export const dynamicParams = false;
export const generateStaticParams = () => getPosts().map((p) => ({ slug: p.slug }));

type P = { params: Promise<{ lang: Lang; slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, slug } = await params;
  const p = getPost(slug);
  if (!p) return {};
  return {
    title: p[lang].t, description: p[lang].s,
    alternates: { languages: { th: `/th/news/${slug}`, en: `/en/news/${slug}` } },
    openGraph: { type: "article", title: p[lang].t, description: p[lang].s, publishedTime: p.d },
  };
}

export default async function ArticlePage({ params }: P) {
  const { lang, slug } = await params;
  const p = getPost(slug);
  if (!p) notFound();
  const x = p[lang], T = ARTICLE[lang], other = lang === "th" ? "en" : "th";
  const cat = lang === "th" ? CATS[p.c].th : CAT_EN[p.c];
  const country = p.k === "glo" && lang === "en" ? "Global" : CTRY[p.k];
  const [d, m, y] = fmtDate(p.d, lang);

  // Glossary definitions are Thai, so terms are only linked in Thai mode (brief §3.1).
  const gl = getGlossary();
  const segs: Seg[][] = lang === "th" ? glossify([...x.body, x.why], gl) : [...x.body, x.why].map((s) => [s]);
  const defs = Object.fromEntries(gl.map((g) => [g.term, g.def]));

  const jsonLd = {
    "@context": "https://schema.org", "@type": "NewsArticle", headline: x.t, description: x.s, datePublished: p.d,
    inLanguage: lang, publisher: { "@type": "Organization", name: "InterPass" }, citation: p.src.map((s) => s.url),
  };

  return (
    <>
      <SiteNav lang={lang} current="news" />
      <main className="band">
        <article className="article">
          <Link className="crumb" href={`/${lang}`}>{T.back}</Link>
          <Art post={p} uid="a" className="hero-img" />
          <span className="tags" style={{ "--k": CATS[p.c].color } as React.CSSProperties}>
            <span className="tag">{cat}</span><span className="ctry">{country} · <time dateTime={p.d}>{d} {m} {y}</time></span>
          </span>
          <h1>{x.t}</h1>
          <p className="lede">{x.s}</p>
          <ArticleTools post={{ id: p.id, k: p.k, c: p.c }} body={x} lang={lang} otherHref={`/${other}/news/${slug}`} kicker={`${cat} · ${country}`} />
          <div className="keys"><h2 className="sub" style={{ marginTop: 0 }}>{T.pts}</h2><ul>{x.pts.map((t, i) => <li key={i}>{t}</li>)}</ul></div>
          <ArticleBody paras={segs.slice(0, -1)} why={segs[segs.length - 1]} whyTitle={T.why} defs={defs} />
          <h2 className="sub">{T.todo}</h2>
          <ul className="todo">{x.todo.map((t, i) => <li key={i}>{t}</li>)}</ul>
          <details className="teach"><summary>{T.q}</summary><ol>{x.q.map((t, i) => <li key={i}>{t}</li>)}</ol></details>
          {p.src.length > 0 && <div className="src">{T.src}: {p.src.map((s, i) => (
            <span key={s.url}>{i > 0 && " · "}<a href={s.url} target="_blank" rel="noopener">{s.name} ↗</a></span>
          ))}</div>}
          <div className="end"><StampOnRead postId={p.id} lang={lang} /><SaveButton postId={p.id} lang={lang} /></div>
        </article>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
