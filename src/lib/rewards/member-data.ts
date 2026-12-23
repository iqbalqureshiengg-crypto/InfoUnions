import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { createSessionClient } from "@/lib/supabase/server";
import type { Member } from "./config";
import { callRewards } from "./server";

/**
 * Reads for the member dashboard. The wallet and ledger go through the member's
 * own login (database rules apply). The rest isn't readable by members directly,
 * so it uses the service client, always filtered by member and with only the
 * columns a member may see.
 */
export async function getWallet(memberId: string) {
  const [{ data: wallet }, held, pending] = await Promise.all([
    (await createSessionClient()).from("member_wallets").select("*").eq("member_id", memberId).maybeSingle(),
    createServiceClient().from("redemption_requests").select("points").eq("member_id", memberId).in("status", ["requested", "under_review", "approved", "processing"]),
    callRewards("rewards_pending", { p_member: memberId }),
  ]);
  const heldPoints = (held.data ?? []).reduce((n, r) => n + r.points, 0);
  const pendingItems = pending.ok ? pending.data : [];
  return {
    available: wallet?.available ?? 0,
    earned: wallet?.earned ?? 0,
    held: heldPoints,
    redeemed: (wallet?.redeemed ?? 0) - heldPoints,
    reversed: (wallet?.reversed ?? 0) + (wallet?.deducted ?? 0),
    expired: wallet?.expired ?? 0,
    pending: pendingItems.reduce((n, p) => n + p.points, 0),
    pendingItems,
  };
}

/** Ledger rows with the status a member would expect to see beside them. */
export async function getTransactions(memberId: string, page: number, pageSize: number) {
  const db = await createSessionClient();
  const { data, count } = await db.from("reward_transactions").select("id, reference, kind, points, description, source_id, created_at", { count: "exact" })
    .eq("member_id", memberId).order("created_at", { ascending: false }).order("reference", { ascending: false }).range((page - 1) * pageSize, page * pageSize - 1);
  const rows = data ?? [];
  const ids = rows.map((r) => r.id);
  const redemptions = rows.filter((r) => r.kind === "redemption" && r.source_id).map((r) => r.source_id!);
  const [{ data: reversals }, { data: requests }] = await Promise.all([
    ids.length ? db.from("reward_transactions").select("related_transaction_id").eq("kind", "reversal").in("related_transaction_id", ids) : { data: [] },
    redemptions.length ? createServiceClient().from("redemption_requests").select("id, status").eq("member_id", memberId).in("id", redemptions) : { data: [] },
  ]);
  const reversed = new Set((reversals ?? []).map((r) => r.related_transaction_id));
  const status = new Map((requests ?? []).map((r) => [r.id, r.status]));
  return {
    total: count ?? 0,
    rows: rows.map((r) => ({
      ...r,
      status: reversed.has(r.id) ? "reversed" : r.kind === "redemption" ? (status.get(r.source_id ?? "") ?? "requested") : r.points > 0 ? "credited" : "deducted",
    })),
  };
}

export async function getProfilePercent(memberId: string) {
  const r = await callRewards("rewards_profile_percent", { p_member: memberId });
  return r.ok ? (r.data ?? 0) : 0;
}

/** Events registered with any address the member has had. */
export async function getMemberEvents(member: Member) {
  const db = createServiceClient();
  const columns = "id, status, event:events(id, title, slug, starts_at, ends_at, timezone, city, venue, format, status), attendance:event_attendance(status, outcome, minutes_attended, transaction:reward_transactions(points))" as const;
  // Before the job-change migration there is only one address.
  const { data } = await (member.company_confirmed_at ? db.rpc("member_registrations", { p_member: member.id }).select(columns) : db.from("event_registrations").select(columns).eq("email", member.email))
    .order("created_at", { ascending: false }).limit(100);
  return (data ?? []).filter((r) => r.event);
}

export async function getOpenQuizzes(memberId: string) {
  const now = new Date().toISOString();
  const { data } = await createServiceClient().from("quizzes")
    .select("id, kind, title, description, opens_at, closes_at, time_limit_seconds, winner_count, prize_details, campaign:reward_campaigns(sponsor:sponsors(name, logo_url, website)), attempts:quiz_attempts(score, total, submitted_at, member_id)")
    .eq("status", "published").lte("opens_at", now).gte("closes_at", now).eq("attempts.member_id", memberId).order("closes_at");
  return data ?? [];
}
