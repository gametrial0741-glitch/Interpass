import { ProfileBar } from "@/components/profile/ProfileBar";
import { Bookshelf } from "@/components/reading/Bookshelf";
import { PageShell } from "@/components/SiteNav";
import { ViewReady } from "@/components/TLink";
import { fmtDate } from "@/lib/dates";
import data from "../../../../data/reading-list.json";
import { Eyebrow } from "@/components/Eyebrow";

export const metadata = {
  title: "Reading list",
  description: "Books suggested on Oxford and Cambridge subject and college pages, with a short review of each and the kind of student it suits: medicine, law, economics, engineering, computer science, maths, sciences, PPE, psychology, English, Classics and linguistics.",
  alternates: { canonical: "/reading" },
};

export default function Page() {
  return (
    <PageShell current="reading">
      <header className="vhead band"><div className="wrap">
        <Eyebrow trail="Reading list" /><h1>Reading <em>list</em></h1>
        <p>{data.books.length} books suggested on Oxford and Cambridge subject and college pages. Hover over a cover, or tap it, to open the book and see what it’s about and who it suits.</p>
      </div></header>
      <section className="band"><div className="wrap" style={{ display: "grid", gap: 20 }}>
        <ProfileBar />
        <ViewReady />
        <div className="panel rtips">
          <div><b>Suggestions, not homework</b><p>{data.note}</p></div>
          <div><b>Depth beats length</b><p>Read one or two books you really enjoy and think about them. Being able to discuss one book well is worth more than a long list.</p></div>
          <div><b>Make notes as you go</b><p>Write down one idea you agree with and one you would question. That is what tutors like to talk about at interview.</p></div>
        </div>
        <Bookshelf />
        <details className="panel">
          <summary><b>Where these lists come from</b> <span className="note">· checked {fmtDate(data.checked)}</span></summary>
          <ul className="rsrc">{Object.values(data.sources).map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a></li>)}</ul>
          <p className="note" style={{ margin: 0 }}>Reviews are our own short summaries. Cover images come from <a href="https://openlibrary.org" target="_blank" rel="noopener noreferrer">Open Library</a> and belong to their publishers; they are shown only to help you find the book. Where Open Library has no cover, you see a cover designed by InterPass.</p>
        </details>
      </div></section>
    </PageShell>
  );
}
