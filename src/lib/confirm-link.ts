import "server-only";
/**
 * Links that confirm a new account and let the person choose a password.
 *
 * Supabase's own links stop working after an hour, which is too short for people
 * who find the email late. These work for 7 days, only for the address they were
 * made for, and only until the account is confirmed.
 *
 * The team can also send one on WhatsApp when a company's mail system holds our
 * email back. Then nobody has proved that the inbox is theirs, so the link
 * carries who sent it and that is written to the activity log.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { siteUrl } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/service";

const DAYS = 7;
const secret = () => process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const sign = (payload: string, email: string) => createHmac("sha256", secret()).update(`confirm-link:${payload}:${email}`).digest("base64url");

export function confirmLink(member: { id: string; email: string }, options: { staffId?: string; next?: string } = {}) {
  const payload = `${member.id}.${Math.floor(Date.now() / 1000) + DAYS * 86400}.${options.staffId ?? ""}`;
  return `${siteUrl}/account/set-password?type=confirm&token=${payload}.${sign(payload, member.email)}${options.next ? `&next=${encodeURIComponent(options.next)}` : ""}`;
}

/** The unconfirmed member a link belongs to, or null if it is wrong, old or already used. */
export async function readConfirmLink(token: string) {
  const [id, expires, staffId, signature, ...rest] = token.split(".");
  if (!/^[0-9a-f-]{36}$/.test(id ?? "") || !expires || !signature || rest.length || !secret() || !(Number(expires) * 1000 > Date.now())) return null;
  const { data: member } = await createServiceClient().from("members").select("id, email, status").eq("id", id).is("email_verified_at", null).in("status", ["active", "pending"]).maybeSingle();
  if (!member) return null;
  const expected = Buffer.from(sign(`${id}.${expires}.${staffId}`, member.email));
  const given = Buffer.from(signature);
  return given.length === expected.length && timingSafeEqual(given, expected) ? { ...member, staffId: staffId || null } : null;
}
