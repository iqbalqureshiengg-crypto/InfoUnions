import "server-only";
import { createServiceClient } from "@/lib/supabase/service";

/** Campaign and gift choices for the quiz form. Read with the service client because editors manage quizzes but not sponsors. */
export async function quizChoices() {
  const db = createServiceClient();
  const [{ data: campaigns }, { data: gifts }] = await Promise.all([
    db.from("reward_campaigns").select("id, name, sponsor:sponsors(name)").neq("status", "ended").order("starts_at", { ascending: false }),
    db.from("gift_items").select("id, name, stock").eq("is_active", true).order("name"),
  ]);
  return {
    campaigns: (campaigns ?? []).map((c) => ({ value: c.id, label: `${c.sponsor?.name}: ${c.name}` })),
    gifts: (gifts ?? []).map((g) => ({ value: g.id, label: `${g.name} (${g.stock} in stock)` })),
  };
}

export function quizState(q: { status: string; opens_at: string; closes_at: string }) {
  const now = new Date().getTime();
  if (q.status === "draft") return { pill: "draft", label: "Draft" };
  if (q.status === "cancelled") return { pill: "cancelled", label: "Cancelled" };
  if (q.status === "announced") return { pill: "closed", label: "Winners announced" };
  if (new Date(q.closes_at).getTime() <= now) return { pill: "new", label: "Choose winners" };
  return new Date(q.opens_at).getTime() > now ? { pill: "under_review", label: "Scheduled" } : { pill: "approved", label: "Open" };
}
