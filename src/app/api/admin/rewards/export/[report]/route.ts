import { NextResponse, type NextRequest } from "next/server";
import { confirmedByTeamLink, getReport, queryMembers, reportRange } from "@/lib/admin/rewards";
import { AuthorizationError, requireAdminAction } from "@/lib/auth";
import { csvResponse, toCsv } from "@/lib/csv";
import { ENQUIRY_STATUS, genderLabel, MEETING_STATUS, meetingStatus, outcomeText, REDEMPTION_STATUS, TRANSACTION_KIND, verifiedBy } from "@/lib/rewards/config";
import { callRewards } from "@/lib/rewards/server";
import { createSessionClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const ist = (v: string | null) => (v ? new Date(v).toLocaleString("sv-SE", { timeZone: "Asia/Kolkata" }).slice(0, 16) : "");

/** Reads every row of a query, a page at a time, because Supabase returns at most 1,000 rows per request. */
async function all<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
  const rows: T[] = [];
  for (let from = 0; from < 100_000; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if ((data ?? []).length < 1000) break;
  }
  return rows;
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ report: string }> }) {
  try {
    await requireAdminAction("rewards");
  } catch (e) {
    if (e instanceof AuthorizationError) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    throw e;
  }
  const { report } = await params;
  const sp = request.nextUrl.searchParams;
  const range = reportRange(sp.get("from") ?? undefined, sp.get("to") ?? undefined);
  const db = await createSessionClient();
  let head: string[];
  let rows: unknown[][];

  if (report === "transactions") {
    head = ["Reference", "Date (IST)", "Member", "Email", "Type", "Activity", "Description", "Points", "Funded by", "Campaign"];
    rows = (await all((f, t) => db.from("reward_transactions").select("reference, created_at, kind, activity_key, description, points, funding_source, member:members(full_name, email), campaign:reward_campaigns(name)").gte("created_at", range.start).lt("created_at", range.end).order("created_at").order("id").range(f, t)))
      .map((r) => [r.reference, ist(r.created_at), r.member?.full_name, r.member?.email, TRANSACTION_KIND[r.kind], r.activity_key, r.description, r.points, r.funding_source, r.campaign?.name]);
  } else if (report === "redemptions") {
    head = ["Reference", "Requested (IST)", "Member", "Email", "Option", "Gift", "Points", "Rupees per point", "Value (INR)", "Rate final", "Status", "Completed (IST)", "Payment or order reference", "Rejection reason"];
    rows = (await all((f, t) => db.from("redemption_requests").select("*, member:members(full_name, email), option:redemption_options(label), gift:gift_items(name)").gte("created_at", range.start).lt("created_at", range.end).order("created_at").order("id").range(f, t)))
      .map((r) => [r.reference, ist(r.created_at), r.member?.full_name, r.member?.email, r.option?.label, r.gift?.name, r.points, r.rupees_per_point, r.value_inr, r.rate_was_final ? "Yes" : "No", REDEMPTION_STATUS[r.status], ist(r.completed_at), r.payout_reference, r.rejection_reason]);
  } else if (report === "enquiries") {
    head = ["Enquiry", "Date (IST)", "Member", "Company", "Vendor", "Status", "Result", "Points", "Vendor's reason", "Team decision"];
    rows = (await all((f, t) => db.from("enquiry_rewards").select("inquiry_id, created_at, status, outcome, rejection_reason, resolution_note, member:members(full_name, company), vendor:vendors(name), inquiry:vendor_inquiries(reference), transaction:reward_transactions(points)").gte("created_at", range.start).lt("created_at", range.end).order("created_at").order("inquiry_id").range(f, t)))
      .map((r) => [r.inquiry?.reference, ist(r.created_at), r.member?.full_name, r.member?.company, r.vendor?.name, ENQUIRY_STATUS[r.status], outcomeText(r.outcome), r.transaction?.points ?? 0, r.rejection_reason, r.resolution_note]);
  } else if (report === "meetings") {
    head = ["Meeting", "Requested (IST)", "Scheduled (IST)", "Member", "Company", "Vendor", "Topic", "Status", "Member said it happened", "Vendor said it happened", "Points"];
    const yn = (v: boolean | null) => (v === null ? "" : v ? "Yes" : "No");
    rows = (await all((f, t) => db.from("vendor_meetings").select("id, reference, created_at, scheduled_at, topic, status, member_completed, vendor_completed, member:members(full_name, company), vendor:vendors(name), transaction:reward_transactions(points)").gte("created_at", range.start).lt("created_at", range.end).order("created_at").order("id").range(f, t)))
      .map((r) => [r.reference, ist(r.created_at), ist(r.scheduled_at), r.member?.full_name, r.member?.company, r.vendor?.name, r.topic, MEETING_STATUS[meetingStatus(r)], yn(r.member_completed), yn(r.vendor_completed), r.transaction?.points ?? 0]);
  } else if (report === "attendance") {
    head = ["Event", "Date (IST)", "Name", "Email", "Mode", "Recorded by", "Minutes", "Status", "Result", "Points"];
    rows = (await all((f, t) => db.from("event_attendance").select("id, recorded_at, mode, method, minutes_attended, status, outcome, event:events(title), registration:event_registrations(full_name, email), transaction:reward_transactions(points)").gte("recorded_at", range.start).lt("recorded_at", range.end).order("recorded_at").order("id").range(f, t)))
      .map((r) => [r.event?.title, ist(r.recorded_at), r.registration?.full_name, r.registration?.email, r.mode, r.method, r.minutes_attended, r.status, outcomeText(r.outcome), r.transaction?.points ?? 0]);
  } else if (report === "campaigns") {
    const res = await callRewards("rewards_campaign_report", {} as never);
    head = ["Sponsor", "Campaign", "Type", "Status", "Starts (IST)", "Ends (IST)", "Points budget", "Points funded", "Budget (INR)", "Quizzes", "Participants", "Winners", "Gifts delivered", "Gift value (INR)"];
    rows = (res.ok ? res.data : []).map((c) => [c.sponsor, c.campaign, c.category, c.status, ist(c.starts_at), ist(c.ends_at), c.points_budget, c.points_funded, c.rupee_budget, c.quizzes, c.participants, c.winners, c.gifts_delivered, c.gift_value]);
  } else if (report === "members") {
    const members = await queryMembers({}, true);
    const teamLinks = await confirmedByTeamLink();
    head = ["Name", "Email", "Phone", "Company", "Designation", "City", "Gender", "Status", "Email verified", "Verified by", "May contact", "Joined (IST)", "Available", "Earned", "Redeemed or on hold", "Reversed", "Expired"];
    rows = members.rows.map((m) => [m.full_name, m.email, m.phone, m.company, m.designation, m.city, genderLabel(m.gender), m.status, m.email_verified_at ? "Yes" : "No", m.email_verified_at ? verifiedBy(m, teamLinks.has(m.id)) : "", m.marketing_consent === null ? "Not asked" : m.marketing_consent ? "Yes" : "No", ist(m.created_at), m.wallet?.available, m.wallet?.earned, m.wallet?.redeemed, m.wallet?.reversed, m.wallet?.expired]);
  } else if (report === "contact-list") {
    // The only list to use for calls and emails about events and offers. Always export it fresh, so people who said stop aren't on it.
    head = ["Name", "Email", "Phone", "Company", "Designation", "City", "Gender", "Agreed on (IST)"];
    rows = (await all((f, t) => db.from("members").select("id, full_name, email, phone, company, designation, city, gender, marketing_consent_at").eq("status", "active").eq("marketing_consent", true).not("email_verified_at", "is", null).order("marketing_consent_at").order("id").range(f, t)))
      .map((m) => [m.full_name, m.email, m.phone, m.company, m.designation, m.city, genderLabel(m.gender), ist(m.marketing_consent_at)]);
  } else if (report === "activities" || report === "months") {
    const r = await getReport(range);
    if (!r) return NextResponse.json({ error: "Report not available" }, { status: 503 });
    head = report === "activities" ? ["Activity", "Times awarded", "Members", "Points after reversals"] : ["Month", "Points issued", "Points redeemed or on hold", "Members who earned"];
    rows = report === "activities" ? r.by_activity.map((x) => [x.label, x.awards, x.members, x.points]) : r.by_month.map((x) => [x.month, x.issued, x.redeemed, x.members]);
  } else return NextResponse.json({ error: "Not found" }, { status: 404 });

  return csvResponse(`rewards-${report}-${range.from}-to-${range.to}.csv`, toCsv(head, rows));
}
