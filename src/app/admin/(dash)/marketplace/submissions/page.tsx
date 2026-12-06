import Link from "next/link";
import { AdminHeader, StatusPill, Table, Td } from "@/components/admin/AdminUI";
import { requireAdminPage } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { cn, formatDateTime } from "@/lib/utils";

export const metadata = { title: "Vendor applications" };

export default async function Submissions({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdminPage("marketplace");
  const { status = "pending" } = await searchParams;
  const db = await createSessionClient();
  let q = db.from("vendor_submissions").select("id, company_name, contact_person, designation, business_email, headquarters, status, created_at").order("created_at", { ascending: false });
  if (status !== "all") q = q.eq("status", status);
  const { data } = await q;
  return (
    <>
      <AdminHeader title="Vendor applications" description="Applications from “List Your Company”. Nothing is published until you approve it." />
      <div className="mb-5 inline-flex rounded-lg border border-line bg-white p-1">
        {["pending", "approved", "rejected", "all"].map((s) => (
          <Link key={s} href={`/admin/marketplace/submissions?status=${s}`} className={cn("rounded-md px-4 py-1.5 text-sm font-semibold capitalize", status === s ? "bg-ink text-white" : "text-stone")}>{s}</Link>
        ))}
      </div>
      <Table head={["Company", "Contact", "Headquarters", "Submitted", "Status"]} empty={!data?.length}>
        {(data ?? []).map((s) => (
          <tr key={s.id}>
            <Td><Link href={`/admin/marketplace/submissions/${s.id}`} className="font-semibold hover:text-brand">{s.company_name}</Link></Td>
            <Td className="text-xs">{s.contact_person}, {s.designation}<br />{s.business_email}</Td>
            <Td className="text-xs">{s.headquarters}</Td>
            <Td className="whitespace-nowrap text-xs">{formatDateTime(s.created_at)}</Td>
            <Td><StatusPill status={s.status} /></Td>
          </tr>
        ))}
      </Table>
    </>
  );
}
