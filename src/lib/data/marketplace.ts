import "server-only";
import { readFailed } from "./read-error";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";
import { DEFAULT_VENDOR_CATEGORIES } from "@/lib/reference-data";
import { SAMPLE_VENDORS } from "@/lib/sample-data";
import type { Paginated, Vendor, VendorCategory } from "@/lib/types";

export const VENDOR_SELECT =
  "id, name, slug, logo_url, short_description, about, overview, website, headquarters, city, country, public_email, public_phone, is_sample, created_at, vendor_category_links(category:vendor_categories(id, name, slug, groups)), vendor_solutions(id, name, description, category_id, sort_order)";

type VendorRow = {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  short_description: string | null;
  about: string | null;
  overview: string | null;
  website: string | null;
  headquarters: string | null;
  city: string | null;
  country: string | null;
  public_email: string | null;
  public_phone: string | null;
  is_sample: boolean;
  created_at: string;
  vendor_category_links: Array<{ category: { id: string; name: string; slug: string; groups: string[] } | null }>;
  vendor_solutions: Array<{ id: string; name: string; description: string | null; category_id: string | null; sort_order: number }>;
};

export function mapVendor(r: VendorRow): Vendor {
  return {
    id: r.id,
    name: r.name,
    slug: r.slug,
    logoUrl: r.logo_url,
    shortDescription: r.short_description,
    about: r.about,
    overview: r.overview,
    website: r.website,
    headquarters: r.headquarters,
    city: r.city,
    country: r.country,
    publicEmail: r.public_email,
    publicPhone: r.public_phone,
    isSample: r.is_sample,
    createdAt: r.created_at,
    categories: (r.vendor_category_links ?? [])
      .map((l) => l.category)
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .sort((a, b) => a.name.localeCompare(b.name)),
    solutions: [...(r.vendor_solutions ?? [])]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((s) => ({ id: s.id, name: s.name, description: s.description, categoryId: s.category_id })),
  };
}

export const getVendorCategories = cache(async (): Promise<VendorCategory[]> => {
  if (!isSupabaseConfigured()) return DEFAULT_VENDOR_CATEGORIES;
  const { data, error } = await createPublicClient()
    .from("vendor_categories")
    .select("id, name, slug, groups, description")
    .order("sort_order")
    .order("name");
  if (error) {
    readFailed("marketplace", error);
    return DEFAULT_VENDOR_CATEGORIES;
  }
  return data ?? [];
});

export type VendorSearch = {
  q?: string;
  category?: string;
  location?: string;
  sort?: "alphabetical" | "recent";
  page?: number;
  pageSize?: number;
};

export async function searchVendors(params: VendorSearch): Promise<Paginated<Vendor>> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = params.pageSize ?? 12;
  const sort = params.sort === "recent" ? "recent" : "alphabetical";
  const q = (params.q ?? "").trim().slice(0, 100);
  const location = (params.location ?? "").trim().slice(0, 60);

  if (!isSupabaseConfigured()) {
    const needle = q.toLowerCase();
    let items = SAMPLE_VENDORS.filter((v) => {
      if (params.category && !v.categories.some((c) => c.slug === params.category)) return false;
      if (location && !`${v.headquarters} ${v.city} ${v.country}`.toLowerCase().includes(location.toLowerCase())) return false;
      if (!needle) return true;
      const hay = [v.name, v.shortDescription, v.about, ...v.categories.map((c) => c.name), ...v.solutions.flatMap((s) => [s.name, s.description])]
        .join(" ")
        .toLowerCase();
      return hay.includes(needle);
    });
    items = [...items].sort((a, b) => (sort === "recent" ? b.createdAt.localeCompare(a.createdAt) : a.name.localeCompare(b.name)));
    const total = items.length;
    return { items: items.slice((page - 1) * pageSize, page * pageSize), total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
  }

  const supabase = createPublicClient();
  const { data: hits, error } = await supabase.rpc("search_vendors", {
    p_query: q || undefined,
    p_category_slug: params.category || undefined,
    p_location: location || undefined,
    p_sort: sort,
    p_limit: pageSize,
    p_offset: (page - 1) * pageSize,
  });
  if (error) {
    readFailed("marketplace", error);
    return { items: [], total: 0, page, pageSize, totalPages: 1 };
  }
  const ids = (hits ?? []).map((h) => h.vendor_id);
  const total = Number(hits?.[0]?.total_count ?? 0);
  if (ids.length === 0) return { items: [], total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };

  const { data, error: e2 } = await supabase.from("vendors").select(VENDOR_SELECT).in("id", ids);
  if (e2) {
    readFailed("marketplace", e2);
    return { items: [], total: 0, page, pageSize, totalPages: 1 };
  }
  const byId = new Map(((data ?? []) as unknown as VendorRow[]).map((r) => [r.id, mapVendor(r)]));
  return {
    items: ids.map((id) => byId.get(id)).filter((v): v is Vendor => Boolean(v)),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export const getVendorBySlug = cache(async (slug: string): Promise<Vendor | null> => {
  if (!isSupabaseConfigured()) return SAMPLE_VENDORS.find((v) => v.slug === slug) ?? null;
  const { data, error } = await createPublicClient().from("vendors").select(VENDOR_SELECT).eq("slug", slug).maybeSingle();
  if (error) {
    readFailed("marketplace", error);
    return null;
  }
  return data ? mapVendor(data as unknown as VendorRow) : null;
});

export async function getRecentVendors(limit = 6) {
  return (await searchVendors({ sort: "recent", pageSize: limit })).items;
}

export async function getVendorLocations(): Promise<string[]> {
  const list = !isSupabaseConfigured()
    ? SAMPLE_VENDORS.map((v) => v.city)
    : ((await createPublicClient().from("vendors").select("city").limit(2000)).data ?? []).map((r) => r.city);
  return Array.from(new Set(list.filter((c): c is string => Boolean(c)))).sort();
}

/** Number of approved vendors per category slug (used on category tiles). */
export async function getCategoryVendorCounts(): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  if (!isSupabaseConfigured()) {
    for (const v of SAMPLE_VENDORS) for (const c of v.categories) counts[c.slug] = (counts[c.slug] ?? 0) + 1;
    return counts;
  }
  const { data } = await createPublicClient()
    .from("vendor_category_links")
    .select("category:vendor_categories(slug)")
    .limit(10000);
  for (const row of (data ?? []) as unknown as Array<{ category: { slug: string } | null }>) {
    if (row.category) counts[row.category.slug] = (counts[row.category.slug] ?? 0) + 1;
  }
  return counts;
}

export async function getAllVendorSlugs(): Promise<string[]> {
  if (!isSupabaseConfigured()) return SAMPLE_VENDORS.map((v) => v.slug);
  const { data } = await createPublicClient().from("vendors").select("slug").limit(5000);
  return (data ?? []).map((r) => r.slug);
}
