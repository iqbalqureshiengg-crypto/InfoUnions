import "server-only";
import { createSessionClient } from "@/lib/supabase/server";
import { INQUIRY_STATUSES } from "@/lib/constants";
import { sanitizeSearchTerm } from "@/lib/utils";

export type InquiryFilters = { q?: string; status?: string; vendor?: string; assigned?: string; from?: string; to?: string; page?: number };

export const INQUIRY_LIST_SELECT =
  "id, reference, buyer_name, buyer_company, buyer_designation, buyer_email, buyer_phone, vendor_id, vendor_name_snapshot, solution_required, requirement, budget, timeline, status, created_at, forwarded_at, assigned_to, category:vendor_categories(name), assignee:admin_users!vendor_inquiries_assigned_to_fkey(full_name, email)";

/** Shared by the leads table and the CSV export so both always match. */
export async function queryInquiries(f: InquiryFilters, opts: { pageSize?: number; all?: boolean } = {}) {
  const db = await createSessionClient();
  const pageSize = opts.pageSize ?? 25;
  const page = Math.max(1, f.page ?? 1);
  let q = db.from("vendor_inquiries").select(INQUIRY_LIST_SELECT, { count: "exact" }).order("created_at", { ascending: false });
  if (f.status && INQUIRY_STATUSES.some((s) => s.value === f.status)) q = q.eq("status", f.status);
  if (f.vendor && /^[0-9a-f-]{36}$/.test(f.vendor)) q = q.eq("vendor_id", f.vendor);
  if (f.assigned && /^[0-9a-f-]{36}$/.test(f.assigned)) q = q.eq("assigned_to", f.assigned);
  else if (f.assigned === "none") q = q.is("assigned_to", null);
  if (f.from && /^\d{4}-\d{2}-\d{2}$/.test(f.from)) q = q.gte("created_at", `${f.from}T00:00:00+05:30`);
  if (f.to && /^\d{4}-\d{2}-\d{2}$/.test(f.to)) q = q.lte("created_at", `${f.to}T23:59:59+05:30`);
  const term = sanitizeSearchTerm(f.q);
  if (term) {
    q = q.or(
      `reference.ilike.%${term}%,buyer_name.ilike.%${term}%,buyer_company.ilike.%${term}%,buyer_email.ilike.%${term}%,vendor_name_snapshot.ilike.%${term}%,solution_required.ilike.%${term}%`,
    );
  }
  if (!opts.all) q = q.range((page - 1) * pageSize, page * pageSize - 1);
  else q = q.limit(10000);
  const { data, count, error } = await q;
  if (error) throw new Error(error.message);
  return { rows: data ?? [], total: count ?? 0, page, pageSize, totalPages: Math.max(1, Math.ceil((count ?? 0) / pageSize)) };
}
