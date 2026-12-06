import { notFound } from "next/navigation";
import { AdminHeader, ConfigWarning } from "@/components/admin/AdminUI";
import { ArticleForm } from "@/components/admin/ArticleForm";
import { requireAdminPage } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { isoToIstInput } from "@/lib/admin/helpers";
import { saveArticle } from "@/app/admin/actions/articles";

export const metadata = { title: "Edit article" };

export default async function EditArticle({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireAdminPage("articles");
  const { id } = await params;
  const { saved } = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = await createSessionClient();
  const [{ data: a }, { data: cats }] = await Promise.all([
    db.from("articles").select("*").eq("id", id).maybeSingle(),
    db.from("article_categories").select("id, name").order("sort_order"),
  ]);
  if (!a) notFound();
  return (
    <>
      <AdminHeader title="Edit article" back={{ href: "/admin/articles", label: "Articles" }} actions={a.status === "published" ? <a href={`/news/${a.slug}`} target="_blank" className="rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold">View on site</a> : undefined} />
      {saved && <ConfigWarning>Article created.</ConfigWarning>}
      <ArticleForm action={saveArticle.bind(null, id)} categories={cats ?? []} values={{ ...a, publishedAtInput: isoToIstInput(a.published_at) }} />
    </>
  );
}
