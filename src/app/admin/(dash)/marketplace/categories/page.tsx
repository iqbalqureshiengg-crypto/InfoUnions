import { AdminHeader, Panel } from "@/components/admin/AdminUI";
import { ActionForm, CheckboxField, SubmitButton, TextField } from "@/components/forms/FormKit";
import { requireAdminPage } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { deleteVendorCategory, saveVendorCategory } from "@/app/admin/actions/marketplace";

export const metadata = { title: "Marketplace categories" };

export default async function VendorCategoriesAdmin() {
  await requireAdminPage("marketplace");
  const db = await createSessionClient();
  const { data } = await db.from("vendor_categories").select("id, name, slug, groups, is_active, vendor_category_links(count)").order("sort_order").order("name");
  return (
    <>
      <AdminHeader title="Marketplace categories" description="Groups decide where a category appears (first group is the main one). Inactive categories are hidden from the website." />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-3 xl:col-span-2">
          {(data ?? []).map((c) => {
            const n = (c.vendor_category_links as unknown as Array<{ count: number }>)?.[0]?.count ?? 0;
            return (
              <details key={c.id} className="rounded-xl border border-line bg-white">
                <summary className="flex cursor-pointer items-center justify-between px-5 py-3 text-sm">
                  <span><strong>{c.name}</strong> <span className="text-muted">· {c.groups.join(", ")} · {n} vendors{!c.is_active && " · inactive"}</span></span>
                  <span className="text-xs font-semibold text-brand">Edit</span>
                </summary>
                <div className="border-t border-line p-5">
                  <ActionForm action={saveVendorCategory.bind(null, c.id)} spamProtection={false} resetOnSuccess={false} className="grid gap-4 sm:grid-cols-2">
                    <TextField name="name" label="Name" required defaultValue={c.name} />
                    <TextField name="groups" label="Groups (comma-separated)" defaultValue={c.groups.join(", ")} />
                    <CheckboxField name="isActive" label="Active (visible on website)" defaultChecked={c.is_active} />
                    <div className="flex items-center gap-4"><SubmitButton variant="dark">Save</SubmitButton></div>
                  </ActionForm>
                  {n === 0 && <form action={deleteVendorCategory.bind(null, c.id)} className="mt-3"><button className="text-xs font-semibold text-muted hover:text-brand">Delete category</button></form>}
                </div>
              </details>
            );
          })}
        </div>
        <Panel title="Add category">
          <ActionForm action={saveVendorCategory.bind(null, null)} spamProtection={false} className="space-y-4">
            <TextField name="name" label="Name" required />
            <TextField name="groups" label="Groups (comma-separated)" placeholder="Cybersecurity" />
            <SubmitButton variant="dark">Add category</SubmitButton>
          </ActionForm>
        </Panel>
      </div>
    </>
  );
}
