import { HomePage } from "@/components/HomePage";
import type { Lang } from "@/lib/types";

export const revalidate = 3600; // ISR: countdowns also recompute on the client

export default async function Page({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  return <HomePage lang={lang} country="all" />;
}
