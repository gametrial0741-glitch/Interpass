import { notFound } from "next/navigation";
import { PageShell, type View } from "@/components/SiteNav";

// Placeholder views until their roadmap phase (brief §10). The working UI for each lives in prototype/index.html.
const SECTIONS = {
  tools: { phase: 2, title: "Study abroad tools", text: "Track applications, check grades against offers, plan revision and practise one question a day." },
  parents: { phase: 2, title: "For parents", text: "Work out costs in Thai baht, check your child’s English scores and ask a counsellor directly." },
  seniors: { phase: 3, title: "Alumni stories", text: "Thai students studying abroad share how they adjusted, sat exams and applied to university. Every story is reviewed before publishing." },
} as const;
type Section = keyof typeof SECTIONS;

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(SECTIONS).map((section) => ({ section }));
export async function generateMetadata({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  return { title: SECTIONS[section as Section]?.title, robots: { index: false } };
}

export default async function Page({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!(section in SECTIONS)) notFound();
  const s = SECTIONS[section as Section];
  return (
    <PageShell current={section as View}>
      <header className="vhead band"><div className="wrap"><h1>{s.title}</h1><p>{s.text}</p></div></header>
      <section className="band"><div className="wrap prose"><div className="empty">Coming in phase {s.phase}.</div></div></section>
    </PageShell>
  );
}
