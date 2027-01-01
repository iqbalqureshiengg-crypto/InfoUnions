import "server-only";
/**
 * Personal sign-up links for people who sent the old community form, so they
 * don't type the same details twice. The link opens the sign-up form with their
 * own answers in it. It doesn't create an account: they still give consent and
 * confirm their email address.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { BRAND } from "@/lib/brand";
import { siteUrl } from "@/lib/env";
import { createServiceClient, isServiceRoleConfigured } from "@/lib/supabase/service";
import { isWorkEmail } from "@/lib/utils";

const DAYS = 14;
const secret = () => process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const sign = (payload: string) => createHmac("sha256", secret()).update(`application-invite:${payload}`).digest("base64url");

type Application = { id: string; full_name: string; email: string; phone: string | null };

export function inviteLink(a: Pick<Application, "id" | "email">) {
  const payload = `${a.id}.${Math.floor(Date.now() / 1000) + DAYS * 86400}`;
  return `${siteUrl}/account/${isWorkEmail(a.email) ? "register" : "request-access"}?invite=${payload}.${sign(payload)}`;
}

/** Opens WhatsApp with the message written. The sender can still change it. */
export function whatsappInvite(a: Application, link: string) {
  const digits = (a.phone ?? "").replace(/\D/g, "").replace(/^0+/, "");
  const number = digits.length === 10 ? `91${digits}` : digits;
  const text = `Hello ${a.full_name}, thank you for joining ${BRAND.name}! To set up your member login, please open this link. Your details are already filled in, so you only need to check them and confirm your email: ${link}`;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

/** What the person told us before, or null if the link is wrong, old, or no longer approved. */
export async function readInvite(token: string | undefined) {
  const [id, expires, signature] = (token ?? "").split(".");
  if (!id || !expires || !signature || !secret() || !isServiceRoleConfigured()) return null;
  const expected = Buffer.from(sign(`${id}.${expires}`));
  const given = Buffer.from(signature);
  if (given.length !== expected.length || !timingSafeEqual(given, expected) || Number(expires) * 1000 < Date.now()) return null;
  const { data } = await createServiceClient().from("community_applications").select("full_name, email, phone, company, designation, city, linkedin_url").eq("id", id).eq("status", "approved").maybeSingle();
  return data && { fullName: data.full_name, email: data.email, phone: data.phone ?? "", company: data.company, designation: data.designation, city: data.city ?? "", linkedinUrl: data.linkedin_url ?? "" };
}
export type Invited = NonNullable<Awaited<ReturnType<typeof readInvite>>>;
