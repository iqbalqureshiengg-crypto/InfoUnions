import Link from "next/link";
import { AdminHeader, FilterBar, StatusPill, Table, Td, filterInput } from "@/components/admin/AdminUI";
import { SampleBadge } from "@/components/ui/Badge";
import { Pagination } from "@/components/ui/Pagination";
import { requireAdminPage } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { firstParam, formatDate, sanitizeSearchTerm, toInt } from "@/lib/utils";
import { deleteArticle, toggleArticleStatus } from "@/app/admin/actions/articles";

export const metadata = { title: "News & Articles" };

export default async function ArticlesAdmin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage("articles");
  const sp = await searchParams;
  const q = sanitizeSearchTerm(firstParam(sp.q));
  const status = firstParam(sp.status);
  const category = firstParam(sp.category);
  const page = toInt(firstParam(sp.page), 1);
  const db = await createSessionClient();
  let query = db.from("articles").select("id, title, slug, status, published_at, is_featured, is_trending, is_sample, category:article_categories(name)", { count: "exact" }).order("created_at", { ascending: false }).range((page - 1) * 25, page * 25 - 1);
  if (q) query = query.ilike("title", `%${q}%`);
  if (status === "draft" || status === "published") query = query.eq("status", status);
  if (category) query = query.eq("category_id", category);
  const [{ data, count }, { data: cats }] = await Promise.all([query, db.from("article_categories").select("id, name").order("sort_order")]);

  return (
    <>
      <AdminHeader
        title="News & Articles"
        description="Create, edit, publish and unpublish articles."
        actions={<>
          <Link href="/admin/articles/categories" className="rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold">Categories</Link>
          <Link href="/admin/articles/new" className="rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white">New article</Link>
        </>}
      />
      <FilterBar action="/admin/articles">
        <input name="q" defaultValue={q} placeholder="Search titles…" className={filterInput} />
        <select name="status" defaultValue={status ?? ""} className={filterInput}><option value="">All statuses</option><option value="published">Published</option><option value="draft">Draft</option></select>
        <select name="category" defaultValue={category ?? ""} className={filterInput}><option value="">All categories</option>{(cats ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      </FilterBar>
      <Table head={["Title", "Category", "Status", "Published", "Actions"]} empty={!data?.length}>
        {(data ?? []).map((a) => (
          <tr key={a.id}>
            <Td>
              <Link href={`/admin/articles/${a.id}`} className="font-semibold hover:text-brand">{a.title}</Link>
              <div className="mt-1 flex gap-1.5">{a.is_sample && <SampleBadge />}{a.is_featured && <StatusPill status="qualified" label="Featured" />}{a.is_trending && <StatusPill status="in_progress" label="Trending" />}</div>
            </Td>
            <Td className="text-xs">{(a.category as { name: string } | null)?.name ?? "—"}</Td>
            <Td><StatusPill status={a.status} /></Td>
            <Td className="text-xs">{formatDate(a.published_at)}</Td>
            <Td>
              <div className="flex flex-wrap gap-2 text-xs font-semibold">
                <Link href={`/admin/articles/${a.id}`} className="text-brand">Edit</Link>
                {a.status === "published" && <Link href={`/news/${a.slug}`} target="_blank" className="text-muted">View</Link>}
                <form action={toggleArticleStatus.bind(null, a.id, a.status !== "published")}><button className="text-ink">{a.status === "published" ? "Unpublish" : "Publish"}</button></form>
                <form action={deleteArticle.bind(null, a.id)}><button className="text-muted hover:text-brand" formNoValidate>Delete</button></form>
              </div>
            </Td>
          </tr>
        ))}
      </Table>
      <Pagination page={page} totalPages={Math.max(1, Math.ceil((count ?? 0) / 25))} basePath="/admin/articles" params={{ q, status, category }} />
    </>
  );
}
