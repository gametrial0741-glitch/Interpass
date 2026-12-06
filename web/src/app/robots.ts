import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Indexable on purpose (brief §12: unlike BeBetter, which sets noindex).
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/me", "/profile", "/book", "/admin", "/api"] }, sitemap: `${SITE_URL}/sitemap.xml` };
}
