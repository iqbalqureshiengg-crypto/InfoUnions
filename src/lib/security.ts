import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createServiceClient, isServiceRoleConfigured } from "@/lib/supabase/service";

/**
 * Spam protection used by every public form:
 *  1. A hidden "honeypot" field that people never see. Bots that fill it in are rejected.
 *  2. A timestamp: forms submitted within 3 seconds of loading are almost always bots.
 *  3. A rate limit per visitor (IP address, stored only as an anonymous hash).
 */
export const HONEYPOT_FIELD = "website_url_confirm";
export const STARTED_AT_FIELD = "form_started_at";

export function looksLikeSpam(formData: FormData): boolean {
  const honeypot = formData.get(HONEYPOT_FIELD);
  if (typeof honeypot === "string" && honeypot.trim() !== "") return true;

  const startedAt = Number(formData.get(STARTED_AT_FIELD));
  if (!Number.isFinite(startedAt) || startedAt <= 0) return true;
  const elapsed = Date.now() - startedAt;
  if (elapsed < 3000) return true; // filled in faster than a human could
  if (elapsed > 1000 * 60 * 60 * 24) return true; // stale page / replayed form
  return false;
}

async function visitorFingerprint() {
  const h = await headers();
  const ip =
    h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  const salt = process.env.RATE_LIMIT_SALT || "infounions";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

/**
 * Returns true when the visitor is allowed to submit this form again.
 * Example: rateLimit("inquiry", 5, 3600) allows 5 inquiries per hour per visitor.
 */
export async function rateLimit(action: string, max: number, windowSeconds: number): Promise<boolean> {
  if (!isServiceRoleConfigured()) return true;
  const key = `${action}:${await visitorFingerprint()}`;
  const { data, error } = await createServiceClient().rpc("check_rate_limit", {
    p_key: key,
    p_max: max,
    p_window_seconds: windowSeconds,
  });
  if (error) {
    console.error("[rate-limit] check failed", error.message);
    return true; // fail open so genuine visitors are never blocked by a technical issue
  }
  return data === true;
}
