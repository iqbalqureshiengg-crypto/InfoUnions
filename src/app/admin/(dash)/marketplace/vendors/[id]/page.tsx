import { notFound } from "next/navigation";
import { AdminHeader, ConfigWarning } from "@/components/admin/AdminUI";
import { VendorPortalAccess } from "@/components/admin/VendorPortalAccess";
import { VendorPlanPanel } from "@/components/admin/VendorPlanPanel";
import { VendorForm } from "@/components/admin/VendorForm";
import { requireAdminPage } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { deleteVendor, saveVendor } from "@/app/admin/actions/marketplace";

export const metadata = { title: "Edit vendor" };

export default async function EditVendor({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; approved?: string }> }) {
  await requireAdminPage("marketplace");
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = await createSessionClient();
  const [{ data: v }, { data: priv }, { data: links }, { data: sols }, { data: cats }] = await Promise.all([
    db.from("vendors").select("*").eq("id", id).maybeSingle(),
    db.from("vendor_private").select("*").eq("vendor_id", id).maybeSingle(),
    db.from("vendor_category_links").select("category_id").eq("vendor_id", id),
    db.from("vendor_solutions").select("name, description, category:vendor_categories(slug)").eq("vendor_id", id).order("sort_order"),
    db.from("vendor_categories").select("id, name, slug, groups").order("sort_order"),
  ]);
  if (!v) notFound();
  return (
    <>
      <AdminHeader
        title={v.name}
        back={{ href: "/admin/marketplace/vendors", label: "Vendors" }}
        actions={<>
          {v.status === "approved" && <a href={`/marketplace/vendors/${v.slug}`} target="_blank" className="rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold">View profile</a>}
          <form action={deleteVendor.bind(null, id)}><button className="rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold text-muted hover:text-brand">Delete</button></form>
        </>}
      />
      {sp.approved && <ConfigWarning>Application approved and the vendor profile is now live. Review the details below.</ConfigWarning>}
      {sp.saved && <ConfigWarning>Vendor created.</ConfigWarning>}
      <VendorForm
        action={saveVendor.bind(null, id)}
        categories={cats ?? []}
        values={{
          ...v,
          ...(priv ?? {}),
          categoryIds: (links ?? []).map((l) => l.category_id),
          solutionsText: (sols ?? []).map((s) => [s.name, s.description ?? "", (s.category as { slug: string } | null)?.slug ?? ""].join(" | ").replace(/( \| )+$/, "")).join("\n"),
        }}
      />
      {v.status === "approved" && !v.is_sample && <><VendorPlanPanel vendorId={id} /><VendorPortalAccess vendorId={id} /></>}
    </>
  );
}
