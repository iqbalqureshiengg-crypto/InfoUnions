import { AdminHeader } from "@/components/admin/AdminUI";
import { VendorForm } from "@/components/admin/VendorForm";
import { requireAdminPage } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { saveVendor } from "@/app/admin/actions/marketplace";

export const metadata = { title: "Add vendor" };

export default async function NewVendor() {
  await requireAdminPage("marketplace");
  const db = await createSessionClient();
  const { data: cats } = await db.from("vendor_categories").select("id, name, slug, groups").order("sort_order");
  return (
    <>
      <AdminHeader title="Add vendor" back={{ href: "/admin/marketplace/vendors", label: "Vendors" }} />
      <VendorForm action={saveVendor.bind(null, null)} categories={cats ?? []} />
    </>
  );
}
