import Link from "next/link";
import { Download } from "lucide-react";
import { AdminHeader, FilterBar, StatusPill, Table, Td, filterInput } from "@/components/admin/AdminUI";
import { Pagination } from "@/components/ui/Pagination";
import { requireAdminPage } from "@/lib/auth";
import { queryInquiries } from "@/lib/admin/inquiries";
import { createSessionClient } from "@/lib/supabase/server";
import { INQUIRY_STATUSES, inquiryStatusLabel } from "@/lib/constants";
import { formatDateTime, firstParam, toInt } from "@/lib/utils";

export const metadata = { title: "Vendor Inquiries / Lead Management" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function InquiriesPage({ searchParams }: Props) {
  const admin = await requireAdminPage("inquiries");
  const sp = await searchParams;
  const f = {
    q: firstParam(sp.q),
    status: firstParam(sp.status),
    vendor: firstParam(sp.vendor),
    assigned: firstParam(sp.assigned),
    from: firstParam(sp.from),
    to: firstParam(sp.to),
  };
  const db = await createSessionClient();
  const [result, vendors, team] = await Promise.all([
    queryInquiries({ ...f, assigned: f.assigned === "me" ? admin.id : f.assigned, page: toInt(firstParam(sp.page), 1) }),
    db.from("vendors").select("id, name").order("name"),
    db.from("admin_users").select("id, full_name, email").eq("is_active", true).order("full_name"),
  ]);
  const exportParams = new URLSearchParams(Object.entries({ ...f, assigned: f.assigned === "me" ? admin.id : f.assigned }).filter(([, v]) => v) as [string, string][]);

  return (
    <>
      <AdminHeader
        title="Vendor Inquiries / Lead Management"
        description={`${result.total} ${result.total === 1 ? "inquiry" : "inquiries"} match your filters. Buyer details are private to the InfoUnions team.`}
        actions={
          <a href={`/api/admin/inquiries/export?${exportParams}`} className="inline-flex items-center gap-2 rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold hover:border-ink">
            <Download className="h-4 w-4" /> Export CSV
          </a>
        }
      />
      <FilterBar action="/admin/inquiries">
        <label className="text-xs font-semibold text-muted">Search<br /><input name="q" defaultValue={f.q} placeholder="ID, buyer, company, email…" className={`${filterInput} w-56`} /></label>
        <label className="text-xs font-semibold text-muted">Status<br />
          <select name="status" defaultValue={f.status ?? ""} className={filterInput}>
            <option value="">All statuses</option>
            {INQUIRY_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-muted">Vendor<br />
          <select name="vendor" defaultValue={f.vendor ?? ""} className={`${filterInput} max-w-48`}>
            <option value="">All vendors</option>
            {(vendors.data ?? []).map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-muted">Assigned to<br />
          <select name="assigned" defaultValue={f.assigned ?? ""} className={filterInput}>
            <option value="">Anyone</option>
            <option value="me">Me</option>
            <option value="none">Unassigned</option>
            {(team.data ?? []).map((t) => <option key={t.id} value={t.id}>{t.full_name || t.email}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-muted">From<br /><input type="date" name="from" defaultValue={f.from} className={filterInput} /></label>
        <label className="text-xs font-semibold text-muted">To<br /><input type="date" name="to" defaultValue={f.to} className={filterInput} /></label>
      </FilterBar>

      <Table
        head={["Inquiry ID", "Buyer", "Designation", "Contact", "Vendor", "Solution required", "Budget", "Timeline", "Submitted", "Status"]}
        empty={result.rows.length === 0}
      >
        {result.rows.map((r) => (
          <tr key={r.id} className="hover:bg-paper/50">
            <Td><Link href={`/admin/inquiries/${r.id}`} className="font-semibold text-brand hover:underline">{r.reference}</Link></Td>
            <Td><span className="font-medium">{r.buyer_name}</span><br /><span className="text-xs text-muted">{r.buyer_company}</span></Td>
            <Td className="text-xs">{r.buyer_designation}</Td>
            <Td className="text-xs">{r.buyer_email}<br />{r.buyer_phone}</Td>
            <Td className="text-xs">{r.vendor_name_snapshot}</Td>
            <Td className="max-w-48 text-xs">{r.solution_required}</Td>
            <Td className="text-xs">{r.budget ?? "—"}</Td>
            <Td className="text-xs">{r.timeline ?? "—"}</Td>
            <Td className="whitespace-nowrap text-xs">{formatDateTime(r.created_at)}</Td>
            <Td><StatusPill status={r.status} label={inquiryStatusLabel(r.status)} /></Td>
          </tr>
        ))}
      </Table>
      <Pagination page={result.page} totalPages={result.totalPages} basePath="/admin/inquiries" params={f} />
    </>
  );
}
