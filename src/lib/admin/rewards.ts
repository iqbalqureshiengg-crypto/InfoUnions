import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { createSessionClient } from "@/lib/supabase/server";
import { isGender } from "@/lib/rewards/config";
import { callRewards } from "@/lib/rewards/server";
import { FREE_EMAIL_DOMAINS, sanitizeSearchTerm } from "@/lib/utils";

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

export type MemberFilters = { q?: string; status?: string; city?: string; gender?: string; page?: number };
/** Shared by the members table and its export. */
export async function queryMembers(f: MemberFilters, all = false) {
  const db = await createSessionClient();
  const size = 25;
  const page = Math.max(1, f.page ?? 1);
  let q = db.from("members")
    .select("*, wallet:member_wallets(available, earned, redeemed, reversed, expired), flags:reward_flags(status)", { count: "exact" })
    .order("created_at", { ascending: false });
  if (f.status === "active" || f.status === "suspended") q = q.eq("status", f.status);
  if (f.status === "contactable") q = q.eq("status", "active").eq("marketing_consent", true).not("email_verified_at", "is", null);
  if (f.status === "unverified") q = q.is("email_verified_at", null);
  if (f.status === "waiting") q = q.eq("status", "pending").not("email_verified_at", "is", null);
  if (f.status === "manual") q = q.not("approved_at", "is", null);
  if (f.status === "nopersonal") q = q.eq("status", "active").not("email_verified_at", "is", null).is("personal_email", null).is("approved_at", null).filter("email", "not.match", `@(${[...FREE_EMAIL_DOMAINS].join("|").replace(/\./g, "[.]")})$`);
  if (f.status === "check") q = q.eq("status", "active").not("company_check_sent_at", "is", null);
  q = f.status === "deleted" ? q.eq("status", "deleted") : q.neq("status", "deleted");
  const city = sanitizeSearchTerm(f.city);
  if (city) q = q.ilike("city", `%${city}%`);
  if (isGender(f.gender)) q = q.eq("gender", f.gender);
  const term = sanitizeSearchTerm(f.q);
  if (term) q = q.or(`full_name.ilike.%${term}%,email.ilike.%${term}%,company.ilike.%${term}%,designation.ilike.%${term}%`);
  const { data, count, error } = await (all ? q.limit(10000) : q.range((page - 1) * size, page * size - 1));
  if (error) throw new Error(error.message);
  return { rows: data ?? [], total: count ?? 0, page, totalPages: Math.max(1, Math.ceil((count ?? 0) / size)) };
}

export type DuplicateMatch = { id: string; name: string; company: string | null; signs: string[] };
/** Turns the open "duplicate" flags of some members into names. Keyed by the flagged member. */
export async function duplicateMatches(memberIds: string[]) {
  const out = new Map<string, DuplicateMatch[]>();
  if (!memberIds.length) return out;
  const db = await createSessionClient();
  const { data: flags } = await db.from("reward_flags").select("member_id, details").eq("kind", "duplicate").eq("status", "open").in("member_id", memberIds);
  const parsed = (flags ?? []).map((f) => ({ member: f.member_id, matches: (f.details as { matches?: Array<{ id: string; signs: string[] }> }).matches ?? [] }));
  const ids = [...new Set(parsed.flatMap((p) => p.matches.map((m) => m.id)))];
  const { data: people } = ids.length ? await db.from("members").select("id, full_name, company").in("id", ids) : { data: [] };
  const byId = new Map((people ?? []).map((p) => [p.id, p]));
  for (const p of parsed) out.set(p.member, p.matches.map((m) => ({ id: m.id, signs: m.signs, name: byId.get(m.id)?.full_name ?? "Deleted member", company: byId.get(m.id)?.company ?? null })));
  return out;
}

/** Company changes waiting for a decision. Members' requests are server-only, so call this after the role check. */
export async function companyChanges(memberId?: string) {
  let q = createServiceClient().from("member_change_requests")
    .select("id, member_id, kind, status, company, designation, linkedin_url, note, previous_company, created_at, decided_at, member:members(id, full_name, email)").order("created_at", { ascending: false }).limit(100);
  q = memberId ? q.eq("member_id", memberId).neq("kind", "personal_email").in("status", ["review", "done", "rejected"]) : q.eq("status", "review");
  return (await q).data ?? [];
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

/** Members who confirmed with a link the team sent them, not one from their inbox. */
export async function confirmedByTeamLink(ids?: string[]) {
  const query = (await createSessionClient()).from("reward_audit_logs").select("member_id").eq("action", "confirmed_by_team_link");
  const { data } = await (ids ? query.in("member_id", ids) : query);
  return new Set((data ?? []).map((l) => l.member_id));
}
