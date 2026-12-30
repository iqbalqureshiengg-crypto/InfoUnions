import Link from "next/link";
import { AdminHeader, FilterBar, StatusPill, Table, Td, filterInput } from "@/components/admin/AdminUI";
import { DemoLogins } from "@/components/admin/DemoLogins";
import { SampleBadge } from "@/components/ui/Badge";
import { requireAdminPage } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { planOf } from "@/lib/vendor-plan";
import { firstParam, formatDate, sanitizeSearchTerm } from "@/lib/utils";

export const metadata = { title: "Vendors" };

export default async function VendorsAdmin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage("marketplace");
  const sp = await searchParams;
  const q = sanitizeSearchTerm(firstParam(sp.q));
  const status = firstParam(sp.status);
  const db = await createSessionClient();
  let query = db.from("vendors").select("id, name, slug, status, city, is_sample, created_at, vendor_inquiries(count), vendor_category_links(count)").order("name").limit(500);
  if (q) query = query.ilike("name", `%${q}%`);
  if (status) query = query.eq("status", status);
  const [{ data }, { data: plans }] = await Promise.all([query, db.from("vendor_plans").select("vendor_id, plan, premium_until, requested_at")]);
  const plan = new Map((plans ?? []).map((p) => [p.vendor_id, planOf(p)]));
  return (
    <>
      <AdminHeader
        title="Vendors"
        description="Approved vendors are visible on the marketplace. Others are hidden."
        actions={<Link href="/admin/marketplace/vendors/new" className="rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white">Add vendor</Link>}
      />
      <FilterBar action="/admin/marketplace/vendors">
        <input name="q" defaultValue={q} placeholder="Search vendors…" className={filterInput} />
        <select name="status" defaultValue={status ?? ""} className={filterInput}>
          <option value="">All statuses</option>
          {["approved", "pending", "suspended", "rejected"].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </FilterBar>
      <Table head={["Vendor", "Location", "Categories", "Inquiries", "Plan", "Status", "Added"]} empty={!data?.length}>
        {(data ?? []).map((v) => (
          <tr key={v.id}>
            <Td><Link href={`/admin/marketplace/vendors/${v.id}`} className="font-semibold hover:text-brand">{v.name}</Link> {v.is_sample && <SampleBadge />}</Td>
            <Td className="text-xs">{v.city}</Td>
            <Td className="text-xs">{(v.vendor_category_links as unknown as Array<{ count: number }>)?.[0]?.count ?? 0}</Td>
            <Td><Link href={`/admin/inquiries?vendor=${v.id}`} className="text-xs font-semibold text-brand">{(v.vendor_inquiries as unknown as Array<{ count: number }>)?.[0]?.count ?? 0}</Link></Td>
            <Td className="text-xs">{plan.get(v.id)?.premium ? <strong>Premium</strong> : plan.get(v.id)?.requestedAt ? <StatusPill status="new" label="Wants Premium" /> : "Free"}</Td>
            <Td><StatusPill status={v.status} /></Td>
            <Td className="text-xs">{formatDate(v.created_at)}</Td>
          </tr>
        ))}
      </Table>
      <DemoLogins />
    </>
  );
}
