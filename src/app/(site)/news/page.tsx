import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { PageHero, Container } from "@/components/ui/Layout";
import { ArticleCard, ArticleListItem, ArticleMeta } from "@/components/news/ArticleCard";
import { CoverImage } from "@/components/ui/Media";
import { SampleBadge } from "@/components/ui/Badge";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { buttonClasses } from "@/components/ui/Button";
import { NewsletterForm } from "@/components/forms/NewsletterForm";
import { getArticleCategories, getArticles, getFeaturedArticle, getTrendingArticles } from "@/lib/data/articles";
import { cn, firstParam, toInt } from "@/lib/utils";

export const metadata: Metadata = {
  title: "News & Insights",
  description: "Technology and cybersecurity news, industry insights, interviews, expert opinions and reports for technology leaders.",
  alternates: { canonical: "/news" },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function NewsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const category = firstParam(sp.category);
  const q = firstParam(sp.q)?.slice(0, 100);
  const page = toInt(firstParam(sp.page), 1);
  const filtering = Boolean(category || q || page > 1);

  const [categories, featured, trending, list] = await Promise.all([
    getArticleCategories(),
    filtering ? Promise.resolve(null) : getFeaturedArticle(),
    getTrendingArticles(5),
    getArticles({ page, pageSize: 9, categorySlug: category, q }),
  ]);
  const activeCategory = categories.find((c) => c.slug === category);
  const items = featured ? list.items.filter((a) => a.id !== featured.id) : list.items;

  return (
    <>
      <PageHero
        eyebrow="News & Insights"
        title={activeCategory ? activeCategory.name : "Technology insight for leaders who decide"}
        description="Technology and cybersecurity news, industry insights, interviews, expert opinions and reports."
      >
        <form action="/news" method="get" role="search" className="flex max-w-xl gap-2">
          {category && <input type="hidden" name="category" value={category} />}
          <label htmlFor="news-q" className="sr-only">Search articles</label>
          <div className="flex flex-1 items-center gap-2 rounded-md bg-white px-3">
            <Search className="h-4 w-4 text-muted" />
            <input id="news-q" name="q" type="search" defaultValue={q} placeholder="Search articles…" maxLength={100} className="w-full py-3 text-ink focus:outline-none" />
          </div>
          <button className={buttonClasses("primary", "md")}>Search</button>
        </form>
      </PageHero>

      <div className="border-b border-line bg-white">
        <Container>
          <nav aria-label="Article categories" className="-mx-1 flex gap-1 overflow-x-auto py-3">
            <CategoryPill href="/news" active={!category}>All</CategoryPill>
            {categories.map((c) => (
              <CategoryPill key={c.slug} href={`/news?category=${c.slug}`} active={c.slug === category}>
                {c.name}
              </CategoryPill>
            ))}
          </nav>
        </Container>
      </div>

      <Container className="py-14">
        {featured && (
          <article className="group mb-14 grid overflow-hidden rounded-2xl border border-line bg-white shadow-card lg:grid-cols-2">
            <Link href={`/news/${featured.slug}`} tabIndex={-1} aria-hidden>
              <CoverImage src={featured.featuredImageUrl} alt={featured.featuredImageAlt ?? featured.title} label="Featured" className="aspect-[16/10] h-full w-full lg:aspect-auto" priority sizes="(min-width:1024px) 50vw, 100vw" />
            </Link>
            <div className="flex flex-col justify-center p-8 sm:p-12">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Featured · {featured.category?.name}</span>
                {featured.isSample && <SampleBadge />}
              </div>
              <h2 className="mt-4 text-2xl font-bold leading-tight sm:text-3xl">
                <Link href={`/news/${featured.slug}`} className="hover:text-brand">{featured.title}</Link>
              </h2>
              {featured.excerpt && <p className="mt-4 leading-7 text-muted">{featured.excerpt}</p>}
              <ArticleMeta article={featured} className="mt-6" />
              <Link href={`/news/${featured.slug}`} className={buttonClasses("dark", "md", "mt-8 self-start")}>Read More</Link>
            </div>
          </article>
        )}

        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <h2 className="mb-6 text-2xl font-bold">{q ? `Results for “${q}”` : activeCategory ? `Latest in ${activeCategory.name}` : "Latest news"}</h2>
            {items.length ? (
              <div className="grid gap-6 sm:grid-cols-2">
                {items.map((a) => (
                  <ArticleCard key={a.id} article={a} />
                ))}
              </div>
            ) : (
              <EmptyState
                title={q || category ? "No articles found" : "Our first articles are being prepared"}
                description={q || category ? "Try a different search or category." : "Subscribe to our newsletter and we'll let you know when they're out."}
                action={(q || category) && <Link href="/news" className={buttonClasses("outline", "sm")}>Clear filters</Link>}
              />
            )}
            <Pagination page={list.page} totalPages={list.totalPages} basePath="/news" params={{ category, q }} />
          </div>

          <aside className="space-y-8 lg:col-span-4">
            {trending.length > 0 && (
              <div className="rounded-2xl border border-line bg-white p-6">
                <h2 className="text-lg font-bold">Trending</h2>
                <div className="mt-2">
                  {trending.map((a, i) => (
                    <ArticleListItem key={a.id} article={a} index={i} />
                  ))}
                </div>
              </div>
            )}
            <div className="rounded-2xl border border-line bg-white p-6">
              <h2 className="text-lg font-bold">Categories</h2>
              <ul className="mt-4 space-y-1">
                {categories.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/news?category=${c.slug}`} className={cn("block rounded-md px-3 py-2 text-sm hover:bg-paper", c.slug === category ? "bg-paper font-semibold text-brand" : "text-ink-soft")}>
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl bg-ink p-6 text-white">
              <h2 className="text-lg font-bold text-white">Get insights by email</h2>
              <p className="mb-4 mt-2 text-sm text-white/70">The latest technology and cybersecurity insight for leaders.</p>
              <NewsletterForm source="news" dark />
            </div>
          </aside>
        </div>
      </Container>
    </>
  );
}

function CategoryPill({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn("shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition", active ? "bg-ink text-white" : "text-stone hover:bg-paper hover:text-ink")}
    >
      {children}
    </Link>
  );
}
