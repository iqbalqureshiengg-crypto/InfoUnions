import type { Metadata } from "next";
import Link from "next/link";
import { X } from "lucide-react";
import { Container } from "@/components/ui/Layout";
import { SearchReward } from "@/components/account/SearchReward";
import { MarketplaceSearchBar } from "@/components/marketplace/SearchBar";
import { VendorCard } from "@/components/marketplace/VendorCard";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { buttonClasses } from "@/components/ui/Button";
import { getVendorCategories, getVendorLocations, searchVendors } from "@/lib/data/marketplace";
import { isProgrammeOn } from "@/lib/rewards/server";
import { VENDOR_CATEGORY_GROUPS } from "@/lib/reference-data";
import { firstParam, toInt } from "@/lib/utils";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const category = firstParam(sp.category);
  const categories = await getVendorCategories();
  const cat = categories.find((c) => c.slug === category);
  return {
    title: cat ? `${cat.name} solution providers` : "Search technology providers",
    description: cat
      ? `Discover companies offering ${cat.name} solutions on the InfoUnions Marketplace.`
      : "Search technology providers by solution, category, company or keyword.",
    alternates: { canonical: cat ? `/marketplace/search?category=${cat.slug}` : "/marketplace/search" },
    robots: firstParam(sp.q) ? { index: false } : undefined,
  };
}

export default async function SearchPage({ searchParams }: Props) {
  const sp = await searchParams;
  const q = firstParam(sp.q)?.slice(0, 100) ?? "";
  const category = firstParam(sp.category);
  const location = firstParam(sp.location);
  const sort = firstParam(sp.sort) === "recent" ? "recent" : "alphabetical";
  const page = toInt(firstParam(sp.page), 1);

  const [categories, locations, results, rewards] = await Promise.all([
    getVendorCategories(),
    getVendorLocations(),
    searchVendors({ q, category, location, sort, page, pageSize: 12 }),
    isProgrammeOn(),
  ]);
  const activeCategory = categories.find((c) => c.slug === category);
  const selectCls = "w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm focus:border-ink focus:outline-none";
  const heading = activeCategory ? activeCategory.name : q ? `Results for “${q}”` : "All technology providers";

  return (
    <>
      <section className="border-b border-line bg-paper">
        <Container className="py-10">
          <nav className="text-xs text-muted" aria-label="Breadcrumb">
            <Link href="/marketplace" className="hover:text-ink">Marketplace</Link> <span aria-hidden>/</span> Search
          </nav>
          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">{heading}</h1>
          <div className="mt-6 max-w-3xl">
            <MarketplaceSearchBar defaultValue={q} size="md" hidden={{ category, location, sort: sort === "recent" ? "recent" : undefined }} />
          </div>
        </Container>
      </section>

      <Container className="grid gap-10 py-12 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <form method="get" action="/marketplace/search" className="space-y-5 rounded-2xl border border-line bg-white p-5 lg:sticky lg:top-28">
            <h2 className="font-display text-sm font-bold uppercase tracking-wider">Filters</h2>
            {q && <input type="hidden" name="q" value={q} />}
            <div>
              <label htmlFor="f-category" className="mb-1.5 block text-xs font-semibold text-muted">Technology category</label>
              <select id="f-category" name="category" defaultValue={category ?? ""} className={selectCls}>
                <option value="">All categories</option>
                {VENDOR_CATEGORY_GROUPS.map((g) => (
                  <optgroup key={g} label={g}>
                    {categories.filter((c) => c.groups[0] === g).map((c) => (
                      <option key={c.slug} value={c.slug}>{c.name}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="f-location" className="mb-1.5 block text-xs font-semibold text-muted">Location</label>
              <select id="f-location" name="location" defaultValue={location ?? ""} className={selectCls}>
                <option value="">All locations</option>
                {locations.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="f-sort" className="mb-1.5 block text-xs font-semibold text-muted">Sort by</label>
              <select id="f-sort" name="sort" defaultValue={sort} className={selectCls}>
                <option value="alphabetical">Alphabetical (A–Z)</option>
                <option value="recent">Recently added</option>
              </select>
            </div>
            <button className={buttonClasses("dark", "md", "w-full")}>Apply filters</button>
            {(category || location || q || sort === "recent") && (
              <Link href="/marketplace/search" className="flex items-center justify-center gap-1 text-xs font-semibold text-muted hover:text-brand">
                <X className="h-3.5 w-3.5" /> Clear all
              </Link>
            )}
          </form>
        </aside>

        <div className="lg:col-span-9">
          <p className="mb-6 text-sm text-muted" aria-live="polite">
            {results.total === 1 ? "1 provider found" : `${results.total} providers found`}
            {location ? ` in ${location}` : ""}
            {rewards && (q || category) && results.total > 0 && <SearchReward key={`${q}|${category ?? ""}`} query={q} category={category ?? ""} />}
          </p>
          {results.items.length ? (
            <div className="grid gap-6 md:grid-cols-2">
              {results.items.map((v) => (
                <VendorCard key={v.id} vendor={v} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No providers match your search yet"
              description="Try a broader keyword or another category. New providers are added after review, so check back soon."
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Link href="/marketplace" className={buttonClasses("outline", "sm")}>Browse categories</Link>
                  <Link href="/contact" className={buttonClasses("primary", "sm")}>Tell us what you need</Link>
                </div>
              }
            />
          )}
          <Pagination page={results.page} totalPages={results.totalPages} basePath="/marketplace/search" params={{ q: q || undefined, category, location, sort: sort === "recent" ? "recent" : undefined }} />
        </div>
      </Container>
    </>
  );
}
