import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/env";
import { createSessionClient } from "@/lib/supabase/server";
import { createServiceClient, isServiceRoleConfigured } from "@/lib/supabase/service";
import type { Member } from "@/lib/rewards/config";

/** The signed-in person, verified with Supabase on every request. */
export const getSessionUser = cache(async () => {
  if (!isSupabaseConfigured()) return null;
  const {
    data: { user },
  } = await (await createSessionClient()).auth.getUser();
  return user;
});

/** The signed-in member, or null for visitors, vendors and team-only accounts. */
export const getCurrentMember = cache(async (): Promise<Member | null> => {
  const user = await getSessionUser();
  if (!user) return null;
  const { data } = await (await createSessionClient()).from("members").select("*").eq("id", user.id).maybeSingle();
  return data?.email_verified_at ? data : null;
});

/**
 * For account pages. People the team hasn't approved are sent to the page that
 * says so; pass `evenWaiting` for the few pages they may use.
 */
export async function requireMember(evenWaiting = false): Promise<Member> {
  const member = await getCurrentMember();
  if (!member) redirect("/account/login");
  if (!evenWaiting && isWaiting(member)) redirect("/account/review");
  return member;
}
export const isWaiting = (m: Member) => m.status === "pending" || m.status === "rejected";

export type VendorUser = { userId: string; vendorId: string; vendorName: string; email: string; fullName: string; /** A demo login: see samplePortal(). */ isDemo: boolean };

/** The signed-in vendor portal user. Read with the service client because vendors have no direct database access. */
export const getCurrentVendorUser = cache(async (): Promise<VendorUser | null> => {
  const user = await getSessionUser();
  if (!user || !isServiceRoleConfigured()) return null;
  const { data } = await createServiceClient()
    .from("vendor_users")
    .select("user_id, vendor_id, email, full_name, is_active, vendor:vendors(name, status, is_sample)")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!data?.is_active || !data.vendor || (data.vendor.status !== "approved" && !data.vendor.is_sample)) return null;
  return { userId: data.user_id, vendorId: data.vendor_id, vendorName: data.vendor.name, email: data.email, fullName: data.full_name, isDemo: data.vendor.is_sample };
});

export async function requireVendorUser(): Promise<VendorUser> {
  const vendor = await getCurrentVendorUser();
  if (!vendor) redirect("/vendor-portal/login");
  return vendor;
}

/** Only allows redirects to pages of this website. */
export function safeNext(value: unknown, fallback = "/account") {
  const v = typeof value === "string" ? value : "";
  return /^\/(?![/\\])[^\s\\]*$/.test(v) ? v : fallback;
}
