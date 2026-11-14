import { notFound } from "next/navigation";
import { SiteFooter, SiteNav, type View } from "@/components/SiteNav";
import { UI } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

// Placeholder views until their roadmap phase (brief §10). The working UI for each lives in prototype/index.html.
const SECTIONS = {
  tools: { phase: 2, th: "ติดตามใบสมัคร คำนวณเกรด วางตารางทบทวน และคำถามประจำวัน", en: "Application tracker, grade calculator, revision planner and daily question" },
  parents: { phase: 2, th: "คำนวณค่าใช้จ่ายเป็นเงินบาท สรุปรายสัปดาห์ทาง LINE และเทียบคะแนน IELTS", en: "Cost calculator in baht, weekly LINE digest and IELTS checker" },
  explore: { phase: 3, th: "ค่ายซัมเมอร์ โรงเรียนประจำ UK/NZ ทุน และการแข่งขัน", en: "Summer camps, UK/NZ boarding schools, scholarships and competitions" },
  seniors: { phase: 3, th: "เรื่องเล่าจากรุ่นพี่ ผ่านการตรวจโดยทีมงานก่อนเผยแพร่", en: "Stories from Thai students abroad, reviewed before publishing" },
} as const;
type Section = keyof typeof SECTIONS;

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(SECTIONS).map((section) => ({ section }));

export default async function Page({ params }: { params: Promise<{ lang: Lang; section: string }> }) {
  const { lang, section } = await params;
  if (!(section in SECTIONS)) notFound();
  const s = SECTIONS[section as Section], title = UI[lang].nav[section as Section];
  return (
    <>
      <SiteNav lang={lang} current={section as View} />
      <main>
        <header className="vhead band"><div className="wrap"><h1>{title}</h1><p>{s[lang]}</p></div></header>
        <section className="band"><div className="wrap stub">
          <div className="empty">{lang === "th" ? `ส่วนนี้กำลังพัฒนา (Phase ${s.phase})` : `Coming in phase ${s.phase}`}</div>
        </div></section>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
