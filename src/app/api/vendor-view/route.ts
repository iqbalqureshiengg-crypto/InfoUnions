import { createHash } from "node:crypto";
import { getSessionUser } from "@/lib/member-auth";
import { rateLimit } from "@/lib/security";
import { createServiceClient, isServiceRoleConfigured } from "@/lib/supabase/service";

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|monitor|curl|wget|python/i;

/** Counts one look at a provider's profile. Profile pages are cached, so the browser reports the visit. */
export async function POST(req: Request) {
  const done = new Response(null, { status: 204 });
  const agent = req.headers.get("user-agent") ?? "";
  if (!isServiceRoleConfigured() || !agent || BOT.test(agent) || !["same-origin", null].includes(req.headers.get("sec-fetch-site"))) return done;
  const { vendorId } = (await req.json().catch(() => ({}))) as { vendorId?: unknown };
  if (typeof vendorId !== "string" || !/^[0-9a-f-]{36}$/i.test(vendorId)) return done;
  // High enough for an office that shares one address.
  if (!(await rateLimit("vendor-view", 300, 3600))) return done;

  const user = await getSessionUser();
  const day = new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  const salt = process.env.RATE_LIMIT_SALT || process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  const visitor = createHash("sha256").update([salt, day, user?.id ?? `${ip}:${agent}`].join(":")).digest("hex").slice(0, 32);
  const { error } = await createServiceClient().rpc("vendor_record_view", { p_vendor: vendorId, p_visitor: visitor, ...(user && { p_user: user.id }) });
  if (error) console.error("[vendor-view] not counted", error.message);
  return done;
}
