import "server-only";
import type { VendorUser } from "@/lib/member-auth";
import { samplePortal } from "@/lib/sample-data";
import { createServiceClient } from "@/lib/supabase/service";
import { getVendorPlan, getViewStats, STATS_DAYS } from "@/lib/vendor-plan";

/** What the vendor portal pages show. Demo logins get made-up data and never touch real records. */
const sample = async (v: VendorUser) => (v.isDemo ? samplePortal((await getVendorPlan(v.vendorId)).premium) : null);

export async function getPortalMeetings(v: VendorUser) {
  const demo = await sample(v);
  if (demo) return demo.meetings;
  const { data } = await createServiceClient().from("vendor_meetings")
    .select("id, reference, topic, agenda, mode, preferred_times, scheduled_at, meeting_details, status, vendor_completed, cancel_reason, resolution_note, created_at, contact_shared_at, member:members(full_name, designation, company, email, phone, industry, company_size)")
    .eq("vendor_id", v.vendorId).order("created_at", { ascending: false }).limit(200);
  return data ?? [];
}

/** Only enquiries our team has released: buyers were promised a review before anything is shared. */
export async function getPortalEnquiries(v: VendorUser) {
  const demo = await sample(v);
  if (demo) return demo.enquiries;
  const { data } = await createServiceClient().from("enquiry_rewards")
    .select("inquiry_id, status, released_at, rejection_reason, resolution_note, member:members(industry, company_size), inquiry:vendor_inquiries(reference, buyer_name, buyer_designation, buyer_company, buyer_email, buyer_phone, solution_required, requirement, budget, timeline, contact_shared_at)")
    .eq("vendor_id", v.vendorId).not("released_at", "is", null).order("released_at", { ascending: false }).limit(200);
  return data ?? [];
}

export async function getPortalOverview(v: VendorUser) {
  const demo = await sample(v);
  if (demo) return { stats: demo.stats, enquiries: demo.enquiries.length, meetings: demo.meetings.length };
  const db = createServiceClient();
  const since = new Date(Date.now() - STATS_DAYS * 86400_000).toISOString();
  const [stats, { count: enquiries }, { count: meetings }] = await Promise.all([
    getViewStats(v.vendorId),
    db.from("enquiry_rewards").select("inquiry_id", { count: "exact", head: true }).eq("vendor_id", v.vendorId).gte("released_at", since),
    db.from("vendor_meetings").select("id", { count: "exact", head: true }).eq("vendor_id", v.vendorId).gte("created_at", since),
  ]);
  return { stats, enquiries: enquiries ?? 0, meetings: meetings ?? 0 };
}

/** The numbers next to the menu: items that need the vendor. */
export async function getPortalBadges(v: VendorUser) {
  const demo = await sample(v);
  if (demo) return { enquiries: demo.enquiries.filter((e) => e.status === "under_review").length, meetings: demo.meetings.filter((m) => m.status === "requested").length };
  const db = createServiceClient();
  const [{ count: enquiries }, { count: meetings }] = await Promise.all([
    db.from("enquiry_rewards").select("inquiry_id", { count: "exact", head: true }).eq("vendor_id", v.vendorId).eq("status", "under_review"),
    db.from("vendor_meetings").select("id", { count: "exact", head: true }).eq("vendor_id", v.vendorId).is("resolved_at", null)
      .or(`status.eq.requested,and(status.in.(scheduled,confirmed_by_member,disputed),vendor_completed.is.null,scheduled_at.lte.${new Date().toISOString()})`),
  ]);
  return { enquiries: enquiries ?? 0, meetings: meetings ?? 0 };
}
