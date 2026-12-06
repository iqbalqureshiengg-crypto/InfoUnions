import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CoverImage } from "@/components/ui/Media";
import { SampleBadge } from "@/components/ui/Badge";
import type { Article } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

export function ArticleMeta({ article, className }: { article: Article; className?: string }) {
  return (
    <p className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted", className)}>
      <span className="font-medium text-ink-soft">{article.authorName}</span>
      <span aria-hidden>·</span>
      <time dateTime={article.publishedAt ?? undefined}>{formatDate(article.publishedAt)}</time>
      <span aria-hidden>·</span>
      <span>{article.readingMinutes} min read</span>
    </p>
  );
}

export function ArticleCard({ article, priority }: { article: Article; priority?: boolean }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-line bg-white shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-card-hover">
      <Link href={`/news/${article.slug}`} className="block" tabIndex={-1} aria-hidden>
        <CoverImage
          src={article.featuredImageUrl}
          alt={article.featuredImageAlt ?? article.title}
          label={article.category?.name}
          className="aspect-[16/9]"
          priority={priority}
        />
      </Link>
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center gap-2">
          {article.category && (
            <Link href={`/news?category=${article.category.slug}`} className="text-xs font-semibold uppercase tracking-wider text-brand hover:text-brand-dark">
              {article.category.name}
            </Link>
          )}
          {article.isSample && <SampleBadge />}
        </div>
        <h3 className="mt-3 text-lg font-bold leading-snug">
          <Link href={`/news/${article.slug}`} className="hover:text-brand">
            {article.title}
          </Link>
        </h3>
        {article.excerpt && <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted">{article.excerpt}</p>}
        <div className="mt-auto pt-5">
          <ArticleMeta article={article} />
          <Link href={`/news/${article.slug}`} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-ink hover:text-brand">
            Read More <ArrowUpRight className="h-4 w-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            <span className="sr-only">: {article.title}</span>
          </Link>
        </div>
      </div>
    </article>
  );
}

export function ArticleListItem({ article, index }: { article: Article; index?: number }) {
  return (
    <article className="group flex gap-4 border-b border-line py-4 last:border-0">
      {index !== undefined && <span className="font-display text-2xl font-bold text-brand/80">{String(index + 1).padStart(2, "0")}</span>}
      <div>
        <div className="flex items-center gap-2">
          {article.category && <span className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted">{article.category.name}</span>}
          {article.isSample && <SampleBadge />}
        </div>
        <h3 className="mt-1 text-[0.95rem] font-semibold leading-snug">
          <Link href={`/news/${article.slug}`} className="hover:text-brand">
            {article.title}
          </Link>
        </h3>
        <p className="mt-1 text-xs text-muted">{formatDate(article.publishedAt)}</p>
      </div>
    </article>
  );
}
