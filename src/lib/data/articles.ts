import "server-only";
import { readFailed } from "./read-error";
import { cache } from "react";
import { articleCover } from "@/lib/article-covers";
import { isSupabaseConfigured } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";
import { DEFAULT_ARTICLE_CATEGORIES } from "@/lib/reference-data";
import { SAMPLE_ARTICLES } from "@/lib/sample-data";
import { sanitizeSearchTerm } from "@/lib/utils";
import type { Article, ArticleCategory, Paginated } from "@/lib/types";

const ARTICLE_SELECT =
  "id, title, slug, excerpt, content, featured_image_url, featured_image_alt, author_name, published_at, reading_minutes, is_featured, is_trending, is_sample, seo_title, seo_description, category:article_categories(id, name, slug)";

type ArticleRow = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  featured_image_url: string | null;
  featured_image_alt: string | null;
  author_name: string;
  published_at: string | null;
  reading_minutes: number;
  is_featured: boolean;
  is_trending: boolean;
  is_sample: boolean;
  seo_title: string | null;
  seo_description: string | null;
  category: { id: string; name: string; slug: string } | null;
};

function mapArticle(row: ArticleRow): Article {
  const cover = row.featured_image_url ? null : articleCover(row.slug);
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt,
    content: row.content,
    featuredImageUrl: row.featured_image_url ?? cover?.url ?? null,
    featuredImageAlt: row.featured_image_alt ?? cover?.alt ?? null,
    category: row.category,
    authorName: row.author_name,
    publishedAt: row.published_at,
    readingMinutes: row.reading_minutes,
    isFeatured: row.is_featured,
    isTrending: row.is_trending,
    isSample: row.is_sample,
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
  };
}

export const getArticleCategories = cache(async (): Promise<ArticleCategory[]> => {
  if (!isSupabaseConfigured()) return DEFAULT_ARTICLE_CATEGORIES;
  const { data, error } = await createPublicClient()
    .from("article_categories")
    .select("id, name, slug, description")
    .order("sort_order");
  if (error) {
    readFailed("articles", error);
    return [];
  }
  return data ?? [];
});

export async function getArticles(opts: {
  page?: number;
  pageSize?: number;
  categorySlug?: string;
  q?: string;
}): Promise<Paginated<Article>> {
  const page = Math.max(1, opts.page ?? 1);
  const pageSize = opts.pageSize ?? 9;
  const q = sanitizeSearchTerm(opts.q);

  if (!isSupabaseConfigured()) {
    let items = SAMPLE_ARTICLES;
    if (opts.categorySlug) items = items.filter((a) => a.category?.slug === opts.categorySlug);
    if (q) {
      const needle = q.toLowerCase();
      items = items.filter((a) => `${a.title} ${a.excerpt} ${a.content}`.toLowerCase().includes(needle));
    }
    const total = items.length;
    return {
      items: items.slice((page - 1) * pageSize, page * pageSize),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  const supabase = createPublicClient();
  let query = supabase
    .from("articles")
    .select(opts.categorySlug ? ARTICLE_SELECT.replace("category:article_categories(", "category:article_categories!inner(") : ARTICLE_SELECT, { count: "exact" })
    .order("published_at", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1);
  if (opts.categorySlug) query = query.eq("category.slug", opts.categorySlug);
  if (q) query = query.or(`title.ilike.%${q}%,excerpt.ilike.%${q}%,content.ilike.%${q}%`);

  const { data, count, error } = await query;
  if (error) {
    readFailed("articles", error);
    return { items: [], total: 0, page, pageSize, totalPages: 1 };
  }
  const total = count ?? 0;
  return {
    items: ((data ?? []) as unknown as ArticleRow[]).map(mapArticle),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getLatestArticles(limit = 3): Promise<Article[]> {
  return (await getArticles({ page: 1, pageSize: limit })).items;
}

export async function getFeaturedArticle(): Promise<Article | null> {
  if (!isSupabaseConfigured()) return SAMPLE_ARTICLES.find((a) => a.isFeatured) ?? SAMPLE_ARTICLES[0] ?? null;
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("articles")
    .select(ARTICLE_SELECT)
    .eq("is_featured", true)
    .order("published_at", { ascending: false })
    .limit(1);
  if (error) {
    readFailed("articles", error);
    return null;
  }
  if (data?.[0]) return mapArticle(data[0] as unknown as ArticleRow);
  return (await getLatestArticles(1))[0] ?? null;
}

export async function getTrendingArticles(limit = 5): Promise<Article[]> {
  if (!isSupabaseConfigured()) return SAMPLE_ARTICLES.filter((a) => a.isTrending).slice(0, limit);
  const { data, error } = await createPublicClient()
    .from("articles")
    .select(ARTICLE_SELECT)
    .eq("is_trending", true)
    .order("published_at", { ascending: false })
    .limit(limit);
  if (error) {
    readFailed("articles", error);
    return [];
  }
  return ((data ?? []) as unknown as ArticleRow[]).map(mapArticle);
}

export const getArticleBySlug = cache(async (slug: string): Promise<Article | null> => {
  if (!isSupabaseConfigured()) return SAMPLE_ARTICLES.find((a) => a.slug === slug) ?? null;
  const { data, error } = await createPublicClient()
    .from("articles")
    .select(ARTICLE_SELECT)
    .eq("slug", slug)
    .maybeSingle();
  if (error) {
    readFailed("articles", error);
    return null;
  }
  return data ? mapArticle(data as unknown as ArticleRow) : null;
});

export async function getRelatedArticles(article: Article, limit = 3): Promise<Article[]> {
  if (!isSupabaseConfigured()) {
    const same = SAMPLE_ARTICLES.filter((a) => a.id !== article.id && a.category?.slug === article.category?.slug);
    const others = SAMPLE_ARTICLES.filter((a) => a.id !== article.id && !same.includes(a));
    return [...same, ...others].slice(0, limit);
  }
  const supabase = createPublicClient();
  const results: Article[] = [];
  if (article.category) {
    const { data } = await supabase
      .from("articles")
      .select(ARTICLE_SELECT)
      .eq("category_id", article.category.id)
      .neq("id", article.id)
      .order("published_at", { ascending: false })
      .limit(limit);
    results.push(...((data ?? []) as unknown as ArticleRow[]).map(mapArticle));
  }
  if (results.length < limit) {
    const { data } = await supabase
      .from("articles")
      .select(ARTICLE_SELECT)
      .neq("id", article.id)
      .order("published_at", { ascending: false })
      .limit(limit + results.length);
    for (const row of (data ?? []) as unknown as ArticleRow[]) {
      if (results.length >= limit) break;
      if (!results.some((r) => r.id === row.id)) results.push(mapArticle(row));
    }
  }
  return results;
}

export async function getAllArticleSlugs(): Promise<Array<{ slug: string; publishedAt: string | null }>> {
  if (!isSupabaseConfigured()) return SAMPLE_ARTICLES.map((a) => ({ slug: a.slug, publishedAt: a.publishedAt }));
  const { data } = await createPublicClient().from("articles").select("slug, published_at").limit(5000);
  return (data ?? []).map((r) => ({ slug: r.slug, publishedAt: r.published_at }));
}
