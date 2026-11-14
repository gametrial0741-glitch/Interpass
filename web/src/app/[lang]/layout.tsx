import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Thai, Mitr } from "next/font/google";
import { notFound } from "next/navigation";
import { LANGS, isLang } from "@/lib/i18n";
import "../globals.css";

const mitr = Mitr({ subsets: ["thai", "latin"], weight: ["400", "500"], variable: "--font-mitr", display: "swap" });
const plex = IBM_Plex_Sans_Thai({ subsets: ["thai", "latin"], weight: ["400", "500", "600"], variable: "--font-plex", display: "swap" });

export const generateStaticParams = () => LANGS.map((lang) => ({ lang }));
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return {
    title: { default: lang === "en" ? "InterPass — study-abroad news" : "InterPass ข่าวเด็กอินเตอร์", template: "%s · InterPass" },
    description: lang === "en"
      ? "Study-abroad news and tools for international-school students, parents and teachers in Thailand."
      : "ข่าวและเครื่องมือเรียนต่อต่างประเทศ สำหรับนักเรียนโรงเรียนนานาชาติ ผู้ปกครอง และครู",
    alternates: { languages: { th: "/th", en: "/en" } },
  };
}
export const viewport: Viewport = { themeColor: "#12355b" };

export default async function RootLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <html lang={lang} className={`${mitr.variable} ${plex.variable}`}>
      <body>{children}</body>
    </html>
  );
}
