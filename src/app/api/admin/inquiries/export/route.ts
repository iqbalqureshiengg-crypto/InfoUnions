import { NextResponse, type NextRequest } from "next/server";
import { AuthorizationError, requireAdminAction } from "@/lib/auth";
import { queryInquiries } from "@/lib/admin/inquiries";
import { csvResponse, toCsv } from "@/lib/csv";
import { inquiryStatusLabel } from "@/lib/constants";

export const dynamic = "force-dynamic";

/** CSV export of inquiries. Admin/sales only — checked on the server and by database RLS. */
export async function GET(request: NextRequest) {
  try {
    await requireAdminAction("inquiries");
  } catch (e) {
    if (e instanceof AuthorizationError) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    throw e;
  }
  const p = request.nextUrl.searchParams;
  const { rows } = await queryInquiries(
    { q: p.get("q") ?? undefined, status: p.get("status") ?? undefined, vendor: p.get("vendor") ?? undefined, assigned: p.get("assigned") ?? undefined, from: p.get("from") ?? undefined, to: p.get("to") ?? undefined },
    { all: true },
  );
  const csv = toCsv(
    ["Inquiry ID", "Buyer Name", "Buyer Company", "Designation", "Email", "Phone", "Vendor Name", "Category", "Solution Required", "Requirement", "Budget", "Timeline", "Submission Date", "Inquiry Status", "Forwarded At", "Assigned To"],
    rows.map((r) => [
      r.reference, r.buyer_name, r.buyer_company, r.buyer_designation, r.buyer_email, r.buyer_phone, r.vendor_name_snapshot,
      (r.category as { name: string } | null)?.name ?? "", r.solution_required, r.requirement, r.budget, r.timeline, r.created_at,
      inquiryStatusLabel(r.status), r.forwarded_at, (r.assignee as { full_name: string | null; email: string } | null)?.full_name ?? (r.assignee as { email: string } | null)?.email ?? "",
    ]),
  );
  return csvResponse(`infounions-inquiries-${new Date().toISOString().slice(0, 10)}.csv`, csv);
}
