import "server-only";
import { createSessionClient } from "@/lib/supabase/server";
import { callRewards } from "@/lib/rewards/server";
import { sanitizeSearchTerm } from "@/lib/utils";

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Dates chosen on the reports page, in India time. Defaults to the last 90 days. */
export function reportRange(from?: string, to?: string) {
  const ist = (ms: number) => new Date(ms + 5.5 * 3600_000).toISOString().slice(0, 10);
  const now = new Date().getTime();
  const t = to && DAY.test(to) ? to : ist(now);
  const f = from && DAY.test(from) ? from : ist(now - 89 * 86400_000);
  return { from: f, to: t, start: `${f}T00:00:00+05:30`, end: new Date(new Date(`${t}T00:00:00+05:30`).getTime() + 86400_000).toISOString() };
}

export type RewardsReport = {
  issued: number; reversed: number; expired: number; redeemed_completed: number; redeemed_value: number; active_members: number; total_members: number;
  outstanding_points: number; held_points: number; eligible_members: number; max_rate: number; reconciliation_errors: number;
  by_activity: Array<{ key: string; label: string; awards: number; points: number; members: number }>;
  by_funding: Array<{ source: string; sponsor: string | null; points: number }>;
  by_month: Array<{ month: string; issued: number; redeemed: number; members: number }>;
  activity: Record<"attendance_verified" | "searches" | "searches_rewarded" | "enquiries" | "enquiries_valid" | "meetings" | "meetings_verified" | "quiz_attempts" | "referrals_verified", number>;
  redemptions: Array<{ label: string; status: string; requests: number; points: number }>;
};
export async function getReport(range: { start: string; end: string }) {
  const res = await callRewards("rewards_report", { p_from: range.start, p_to: range.end });
  return res.ok ? (res.data as unknown as RewardsReport) : null;
}

export type MemberFilters = { q?: string; status?: string; page?: number };
/** Shared by the members table and its export. */
export async function queryMembers(f: MemberFilters, all = false) {
  const db = await createSessionClient();
  const size = 25;
  const page = Math.max(1, f.page ?? 1);
  let q = db.from("members")
    .select("id, full_name, email, phone, company, designation, status, email_verified_at, marketing_consent, created_at, wallet:member_wallets(available, earned, redeemed, reversed, expired), flags:reward_flags(status)", { count: "exact" })
    .order("created_at", { ascending: false });
  if (f.status === "active" || f.status === "suspended") q = q.eq("status", f.status);
  if (f.status === "contactable") q = q.eq("status", "active").eq("marketing_consent", true).not("email_verified_at", "is", null);
  if (f.status === "unverified") q = q.is("email_verified_at", null);
  q = f.status === "deleted" ? q.eq("status", "deleted") : q.neq("status", "deleted");
  const term = sanitizeSearchTerm(f.q);
  if (term) q = q.or(`full_name.ilike.%${term}%,email.ilike.%${term}%,company.ilike.%${term}%`);
  const { data, count, error } = await (all ? q.limit(10000) : q.range((page - 1) * size, page * size - 1));
  if (error) throw new Error(error.message);
  return { rows: data ?? [], total: count ?? 0, page, totalPages: Math.max(1, Math.ceil((count ?? 0) / size)) };
}

/** Names of team members and members for the activity log. */
export async function actorNames(ids: Array<string | null>) {
  const unique = [...new Set(ids.filter((v): v is string => Boolean(v)))];
  if (!unique.length) return new Map<string, string>();
  const db = await createSessionClient();
  const [{ data: team }, { data: members }, { data: vendors }] = await Promise.all([
    db.from("admin_users").select("id, full_name, email").in("id", unique),
    db.from("members").select("id, full_name").in("id", unique),
    db.from("vendor_users").select("user_id, full_name").in("user_id", unique),
  ]);
  return new Map<string, string>([
    ...(vendors ?? []).map((v) => [v.user_id, v.full_name] as [string, string]),
    ...(members ?? []).map((m) => [m.id, m.full_name] as [string, string]),
    ...(team ?? []).map((t) => [t.id, t.full_name || t.email] as [string, string]),
  ]);
}
