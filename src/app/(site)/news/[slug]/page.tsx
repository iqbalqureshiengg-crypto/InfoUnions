import type { Metadata } from "next";
import { SHARE_IMAGE } from "@/lib/brand";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Container } from "@/components/ui/Layout";
import { CoverImage } from "@/components/ui/Media";
import { SampleBadge } from "@/components/ui/Badge";
import { CoverSpin } from "@/components/news/CoverSpin";
import { ArticleCard } from "@/components/news/ArticleCard";
import { Markdown } from "@/components/news/Markdown";
import { ShareButtons } from "@/components/news/ShareButtons";
import { getArticleBySlug, getRelatedArticles } from "@/lib/data/articles";
import { articleCover, COVER_FRAMES } from "@/lib/article-covers";
import { siteUrl } from "@/lib/env";
import { formatDate } from "@/lib/utils";

export const revalidate = 300;

// Pages are generated on first visit, then cached and refreshed every 5 minutes
// (or immediately when the content is edited in the admin dashboard).
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) return { title: "Article not found" };
  const title = article.seoTitle || article.title;
  const description = article.seoDescription || article.excerpt || undefined;
  return {
    title,
    description,
    alternates: { canonical: `/news/${article.slug}` },
    robots: article.isSample ? { index: false } : undefined,
    openGraph: {
      type: "article",
      title,
      description,
      publishedTime: article.publishedAt ?? undefined,
      authors: [article.authorName],
      images: [article.featuredImageUrl || SHARE_IMAGE],
    },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) notFound();
  const related = await getRelatedArticles(article, 3);
  const url = `${siteUrl}/news/${article.slug}`;
  const cover = articleCover(article.slug);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.excerpt,
    datePublished: article.publishedAt,
    author: { "@type": "Person", name: article.authorName },
    publisher: { "@type": "Organization", name: "InfoUnize" },
    mainEntityOfPage: url,
    ...(article.featuredImageUrl ? { image: [new URL(article.featuredImageUrl, siteUrl).href] } : {}),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <article>
        <header className="bg-paper pt-12">
          <Container className="max-w-4xl">
            <Link href="/news" className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
              <ChevronLeft className="h-4 w-4" /> News & Insights
            </Link>
            <div className="mt-6 flex flex-wrap items-center gap-2">
              {article.category && (
                <Link href={`/news?category=${article.category.slug}`} className="text-xs font-bold uppercase tracking-[0.18em] text-brand">
                  {article.category.name}
                </Link>
              )}
              {article.isSample && <SampleBadge />}
            </div>
            <h1 className="mt-4 text-3xl font-bold leading-tight sm:text-5xl sm:leading-[1.1]">{article.title}</h1>
            {article.excerpt && <p className="mt-5 text-lg leading-8 text-muted">{article.excerpt}</p>}
            <div className="mt-8 flex flex-col gap-4 border-t border-line py-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm">
                <p className="font-semibold text-ink">{article.authorName}</p>
                <p className="text-muted">
                  <time dateTime={article.publishedAt ?? undefined}>{formatDate(article.publishedAt, { month: "long" })}</time> · {article.readingMinutes} min read
                </p>
              </div>
              <ShareButtons url={url} title={article.title} />
            </div>
          </Container>
        </header>
        <Container className="max-w-5xl">
          <div className="relative -mt-1 touch-pan-y overflow-hidden rounded-2xl">
            <CoverImage
              src={article.featuredImageUrl}
              alt={article.featuredImageAlt ?? article.title}
              label={article.category?.name}
              className="aspect-[16/9] sm:aspect-[21/9]"
              priority
              sizes="(min-width: 1280px) 1216px, 100vw"
            />
            {cover && article.featuredImageUrl === cover.url && <CoverSpin folder={cover.frames} frames={COVER_FRAMES} />}
          </div>
        </Container>
        <Container className="max-w-3xl py-12">
          <Markdown>{article.content}</Markdown>
          <div className="mt-12 border-t border-line pt-6">
            <ShareButtons url={url} title={article.title} />
          </div>
        </Container>
      </article>

      {related.length > 0 && (
        <section className="bg-paper py-16">
          <Container>
            <h2 className="mb-8 text-2xl font-bold">Related articles</h2>
            <div className="grid gap-6 md:grid-cols-3">
              {related.map((a) => (
                <ArticleCard key={a.id} article={a} />
              ))}
            </div>
          </Container>
        </section>
      )}
    </>
  );
}
