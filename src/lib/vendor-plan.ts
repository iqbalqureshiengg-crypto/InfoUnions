import "server-only";
import { cache } from "react";
import { createServiceClient } from "@/lib/supabase/service";

/** Free or Premium. Anything unknown, including a missing table, counts as Free, so details are never shown by mistake. */
export type VendorPlan = { premium: boolean; until: string | null; requestedAt: string | null };

export function planOf(row: { plan: string; premium_until: string | null; requested_at: string | null } | null | undefined): VendorPlan {
  const today = new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10); // India time
  const premium = row?.plan === "premium" && (!row.premium_until || row.premium_until >= today);
  return { premium, until: premium ? row!.premium_until : null, requestedAt: row?.requested_at ?? null };
}

export const getVendorPlan = cache(async (vendorId: string): Promise<VendorPlan> => {
  const { data } = await createServiceClient().from("vendor_plans").select("plan, premium_until, requested_at").eq("vendor_id", vendorId).maybeSingle();
  return planOf(data);
});

export const STATS_DAYS = 30;
export type ViewStats = { days: Array<{ day: string; visitors: number }>; visitors: number; members: number };

/** Exact numbers. On the Free plan pass them through `withoutNumbers` before they reach the page. */
export async function getViewStats(vendorId: string): Promise<ViewStats | null> {
  const { data, error } = await createServiceClient().rpc("vendor_view_stats", { p_vendor: vendorId, p_days: STATS_DAYS });
  if (error) {
    console.error("[vendor-plan] statistics not available", error.message);
    return null;
  }
  return data as unknown as ViewStats;
}

/** `level` is the height of the bar from 0 to 100. `visitors` is there only on Premium. */
export type ChartDay = { day: string; level: number; visitors?: number };

/** The shape of the graph only. Heights are rounded to five steps, so counts can't be worked out from the page's code. */
export function withoutNumbers(days: ViewStats["days"]): ChartDay[] {
  const max = Math.max(1, ...days.map((d) => d.visitors));
  return days.map(({ day, visitors }) => ({ day, level: Math.ceil((visitors / max) * 5) * 20 }));
}

/** Hides email addresses, links, phone numbers and the given names in the short text a buyer typed. */
export function maskContact(text: string, known: Array<string | null | undefined>) {
  const hidden = "•••••";
  let out = text
    .replace(/\S+@\S+/g, hidden)
    .replace(/\b(?:https?:\/\/|www\.)\S+/gi, hidden)
    .replace(/\+?\d(?:[\s().-]*\d){7,}/g, hidden);
  const words = known.flatMap((k) => (k ? [k.trim(), ...k.trim().split(/\s+/)] : [])).filter((w) => w.length > 2).sort((a, b) => b.length - a.length);
  for (const w of words) out = out.replace(new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "giu"), hidden);
  return out;
}
