import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Thai, Mitr } from "next/font/google";
import { Reveal } from "@/components/Reveal";
import "./globals.css";

const mitr = Mitr({ subsets: ["latin", "thai"], weight: ["400", "500"], variable: "--font-mitr", display: "swap" });
const plex = IBM_Plex_Sans_Thai({ subsets: ["latin", "thai"], weight: ["400", "500", "600"], variable: "--font-plex", display: "swap" });

import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "InterPass · International School News", template: "%s · InterPass" },
  description: "Study abroad news and tools for international-school students, parents and teachers in Thailand: UK, US, Singapore, New Zealand, Australia and China.",
  openGraph: { siteName: "InterPass", type: "website", locale: "en_GB" },
};
export const viewport: Viewport = { themeColor: "#082449" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${mitr.variable} ${plex.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: "try{var t=localStorage.getItem('ip-theme-v2');if(t==='dark'||t==='light')document.documentElement.dataset.theme=t}catch(e){}" }} /></head>
      <body>{children}<Reveal /></body>
    </html>
  );
}
