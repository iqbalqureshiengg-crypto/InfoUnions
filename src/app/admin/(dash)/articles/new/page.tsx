import { AdminHeader } from "@/components/admin/AdminUI";
import { ArticleForm } from "@/components/admin/ArticleForm";
import { requireAdminPage } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { saveArticle } from "@/app/admin/actions/articles";

export const metadata = { title: "New article" };

export default async function NewArticle() {
  await requireAdminPage("articles");
  const db = await createSessionClient();
  const { data: cats } = await db.from("article_categories").select("id, name").order("sort_order");
  return (
    <>
      <AdminHeader title="New article" back={{ href: "/admin/articles", label: "Articles" }} />
      <ArticleForm action={saveArticle.bind(null, null)} categories={cats ?? []} />
    </>
  );
}
