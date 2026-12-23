import type { MetadataRoute } from "next";
import { isProgrammeOn } from "@/lib/rewards/server";
import { siteUrl } from "@/lib/env";
import { getAllArticleSlugs } from "@/lib/data/articles";
import { getAllEventSlugs } from "@/lib/data/events";
import { getAllVendorSlugs, getVendorCategories } from "@/lib/data/marketplace";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [articles, events, vendors, categories, rewards] = await Promise.all([
    getAllArticleSlugs(),
    getAllEventSlugs(),
    getAllVendorSlugs(),
    getVendorCategories(),
    isProgrammeOn(),
  ]);
  const isSample = (slug: string) => slug.startsWith("sample-");
  const staticPages = ["", "/news", "/events", "/marketplace", "/marketplace/search", "/marketplace/list-your-company", "/community", "/about", "/careers", "/contact", "/partner", "/privacy", "/terms", ...(rewards ? ["/rewards", "/rewards/terms"] : [])];
  return [
    ...staticPages.map((p) => ({ url: `${siteUrl}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 })),
    ...categories.map((c) => ({ url: `${siteUrl}/marketplace/search?category=${c.slug}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...articles.filter((a) => !isSample(a.slug)).map((a) => ({ url: `${siteUrl}/news/${a.slug}`, lastModified: a.publishedAt ?? undefined, priority: 0.6 })),
    ...events.filter((s) => !isSample(s)).map((s) => ({ url: `${siteUrl}/events/${s}`, priority: 0.6 })),
    ...vendors.filter((s) => !isSample(s)).map((s) => ({ url: `${siteUrl}/marketplace/vendors/${s}`, priority: 0.6 })),
  ];
}
