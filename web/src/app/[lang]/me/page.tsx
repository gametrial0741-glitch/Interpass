import { MePage } from "@/components/MePage";
import { SiteFooter, SiteNav } from "@/components/SiteNav";
import { getEvents, getPosts } from "@/lib/content";
import type { Lang } from "@/lib/types";

export const metadata = { title: "ของฉัน", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const posts = getPosts().map((p) => ({ id: p.id, slug: p.slug, t: p[lang].t }));
  return (
    <>
      <SiteNav lang={lang} current="me" />
      <main>
        <header className="vhead band"><div className="wrap"><h1>{lang === "th" ? "ของฉัน" : "Me"}</h1>
          <p>{lang === "th" ? "เดดไลน์ที่ติดตาม ข่าวที่บันทึก และแสตมป์ที่สะสม" : "Followed deadlines, saved stories and stamps"}</p></div></header>
        <section className="band"><div className="wrap"><MePage lang={lang} events={getEvents()} posts={posts} /></div></section>
        <section className="band alt" id="book"><div className="wrap stub">
          <h2>{lang === "th" ? "นัดปรึกษาฟรี 30 นาที" : "Free 30-minute consultation"}</h2>
          <p className="note">{lang === "th" ? "ฟอร์มนัดหมายจะเปิดเมื่อระบบรับ leads และแจ้งเตือนทีมพร้อม" : "Booking opens once the leads table and team notifications are live."}</p>
        </div></section>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
