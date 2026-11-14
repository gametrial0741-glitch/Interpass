import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HomePage } from "@/components/HomePage";
import { COUNTRY_KEYS, CTRY } from "@/lib/content";
import type { Country, Lang } from "@/lib/types";

export const revalidate = 3600;
export const dynamicParams = false;
export const generateStaticParams = () => COUNTRY_KEYS.map((k) => ({ k }));

type P = { params: Promise<{ lang: Lang; k: Country }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, k } = await params;
  return { title: lang === "th" ? `ข่าวเรียนต่อ ${CTRY[k]}` : `Study in ${CTRY[k]} news` };
}

export default async function Page({ params }: P) {
  const { lang, k } = await params;
  if (!COUNTRY_KEYS.includes(k)) notFound();
  return <HomePage lang={lang} country={k} />;
}
