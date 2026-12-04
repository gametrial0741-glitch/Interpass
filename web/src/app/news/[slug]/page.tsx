import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Art } from "@/components/Art";
import { ArticleBody } from "@/components/ArticleBody";
import { ArticleTools, SaveButton, Share, StaleWarning, StampOnRead } from "@/components/ArticleTools";
import { PageShell } from "@/components/SiteNav";
import { CATS, CTRY, checkedDate, correctionFor, getGlossary, getPost, getPosts } from "@/lib/content";
import { fmtDate, todayBangkok } from "@/lib/dates";
import { glossify } from "@/lib/glossary";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;
export const dynamicParams = true; // stories published from /admin appear without a rebuild
export const generateStaticParams = async () => (await getPosts()).map((p) => ({ slug: p.slug }));

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPost(slug);
  if (!p) return {};
  return {
    title: p.en.t, description: p.en.s, alternates: { canonical: `/news/${slug}` },
    openGraph: { type: "article", title: p.en.t, description: p.en.s, publishedTime: p.d, modifiedTime: checkedDate(p), images: p.img ? [p.img] : undefined },
  };
}

export default async function ArticlePage({ params }: P) {
  const { slug } = await params;
  const p = await getPost(slug);
  if (!p) notFound();
  const x = p.en, cat = CATS[p.c].label, country = CTRY[p.k], fix = correctionFor(p.id), checked = checkedDate(p);
  const gl = getGlossary();
  const segs = glossify([...x.body, x.why], gl);

  const jsonLd = {
    "@context": "https://schema.org", "@type": "NewsArticle", headline: x.t, description: x.s,
    datePublished: p.d, dateModified: checked, inLanguage: "en",
    author: { "@type": "Organization", name: "InterPass editorial team" },
    publisher: { "@type": "Organization", name: "InterPass" }, citation: p.src.map((s) => s.url),
    ...(p.img ? { image: new URL(p.img, SITE_URL).href } : {}),
  };

  return (
    <PageShell current="news">
      <div className="band">
        <article className="article">
          <Link className="crumb" href="/">← Back to news</Link>
          <Art post={p} uid="a" className="hero-img" />
          {p.img && p.imgCredit && <p className="note" style={{ marginTop: -6 }}>Photo: {p.imgCredit}</p>}
          <span className="tags" style={{ "--k": CATS[p.c].color } as React.CSSProperties}>
            <span className="tag">{cat}</span><span className="ctry">{country} · <time dateTime={p.d}>{fmtDate(p.d)}</time></span>
          </span>
          <h1>{x.t}</h1>
          <p className="by">By the InterPass editorial team · fact-checked <time dateTime={checked}>{fmtDate(checked)}</time></p>
          <StaleWarning published={p.d} label={fmtDate(p.d)} serverToday={todayBangkok()} />
          <p className="lede">{x.s}</p>
          <ArticleTools post={{ id: p.id, k: p.k, c: p.c, img: p.img, imgAlt: p.imgAlt }} body={x} kicker={`${cat} · ${country}`} />
          <div className="keys"><h2 className="sub" style={{ marginTop: 0 }}>Key points</h2><ul>{x.pts.map((t, i) => <li key={i}>{t}</li>)}</ul></div>
          <ArticleBody paras={segs.slice(0, -1)} why={segs[segs.length - 1]} defs={gl} />
          <h2 className="sub">What to do</h2>
          <ul className="todo">{x.todo.map((t, i) => <li key={i}>{t}</li>)}</ul>
          <details className="teach"><summary>For teachers: discussion questions</summary><ol>{x.q.map((t, i) => <li key={i}>{t}</li>)}</ol></details>
          {fix && <div className="fix"><b>Correction</b> · {fix}</div>}
          <Share path={`/news/${slug}`} />
          {p.src.length > 0 && <div className="src">Sources: {p.src.map((s, i) => (
            <span key={s.url}>{i > 0 && " · "}<a href={s.url} target="_blank" rel="noopener">{s.name} ↗</a></span>
          ))}</div>}
          <div className="end"><StampOnRead postId={p.id} serverToday={todayBangkok()} /><SaveButton postId={p.id} /></div>
        </article>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      </div>
    </PageShell>
  );
}
