import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HomePage } from "@/components/HomePage";
import { COUNTRY_KEYS, CTRY } from "@/lib/content";
import type { Country } from "@/lib/types";

export const revalidate = 3600;
export const dynamicParams = false;
export const generateStaticParams = () => COUNTRY_KEYS.map((k) => ({ k }));

type P = { params: Promise<{ k: Country }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { k } = await params;
  return { title: `Study in ${CTRY[k]}: news, visas and deadlines`, alternates: { canonical: `/country/${k}` } };
}

export default async function Page({ params }: P) {
  const { k } = await params;
  if (!COUNTRY_KEYS.includes(k)) notFound();
  return <HomePage country={k} />;
}
