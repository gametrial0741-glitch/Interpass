import type { MetadataRoute } from "next";
import { COUNTRY_KEYS, checkedDate, getPosts } from "@/lib/content";
import { SITE_URL } from "@/lib/site";
import { TOOLS } from "@/lib/tools-meta";
import { CAREERS } from "@/lib/careers";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return [
    { url: SITE_URL, changeFrequency: "daily", priority: 1 },
    ...COUNTRY_KEYS.map((k) => ({ url: `${SITE_URL}/country/${k}`, changeFrequency: "daily" as const, priority: 0.8 })),
    ...(await getPosts()).map((p) => ({ url: `${SITE_URL}/news/${p.slug}`, lastModified: checkedDate(p), changeFrequency: "weekly" as const, priority: 0.7 })),
    { url: `${SITE_URL}/tools`, changeFrequency: "monthly", priority: 0.7 },
    ...TOOLS.map((t) => ({ url: `${SITE_URL}/tools/${t.slug}`, changeFrequency: "monthly" as const, priority: 0.6 })),
    { url: `${SITE_URL}/reading`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/careers`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/careers/quiz`, changeFrequency: "monthly", priority: 0.6 },
    ...CAREERS.map((c) => ({ url: `${SITE_URL}/careers/${c.id}`, changeFrequency: "monthly" as const, priority: 0.6 })),
    { url: `${SITE_URL}/parents`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/explore`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/editorial-policy`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
