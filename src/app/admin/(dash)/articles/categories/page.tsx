import { AdminHeader, Panel } from "@/components/admin/AdminUI";
import { ActionForm, SubmitButton, TextField } from "@/components/forms/FormKit";
import { requireAdminPage } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { deleteArticleCategory, saveArticleCategory } from "@/app/admin/actions/articles";

export const metadata = { title: "Article categories" };

export default async function ArticleCategories() {
  await requireAdminPage("articles");
  const db = await createSessionClient();
  const { data } = await db.from("article_categories").select("id, name, slug, articles(count)").order("sort_order");
  return (
    <>
      <AdminHeader title="Article categories" back={{ href: "/admin/articles", label: "Articles" }} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Categories" className="lg:col-span-2">
          <ul className="divide-y divide-line">
            {(data ?? []).map((c) => {
              const n = (c.articles as unknown as Array<{ count: number }>)?.[0]?.count ?? 0;
              return (
                <li key={c.id} className="flex items-center justify-between py-3 text-sm">
                  <span><strong>{c.name}</strong> <span className="text-muted">/{c.slug} · {n} articles</span></span>
                  {n === 0 ? <form action={deleteArticleCategory.bind(null, c.id)}><button className="text-xs font-semibold text-muted hover:text-brand">Delete</button></form> : <span className="text-xs text-muted">In use</span>}
                </li>
              );
            })}
          </ul>
        </Panel>
        <Panel title="Add category">
          <ActionForm action={saveArticleCategory} spamProtection={false} className="space-y-4">
            <TextField name="name" label="Name" required />
            <SubmitButton variant="dark">Add category</SubmitButton>
          </ActionForm>
        </Panel>
      </div>
    </>
  );
}
