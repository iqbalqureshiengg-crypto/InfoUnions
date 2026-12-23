import "server-only";
import { createHmac } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/service";
import { marketingNotice } from "./consent";

type Purpose = "account" | "enquiry" | "meeting" | "event" | "vendor_listing" | "community" | "contact" | "newsletter" | "job";

/** Saves the evidence that someone agreed. The form itself is already saved, so a problem here is logged and never loses it. */
export async function recordConsent(c: { purpose: Purpose; email: string; notice: string; source: string; memberId?: string; reference?: string }) {
  const { error } = await createServiceClient().from("consent_records").insert({
    purpose: c.purpose, email: c.email.toLowerCase(), notice: c.notice, source: c.source, member_id: c.memberId, reference: c.reference, granted: true,
  });
  if (error) console.error("[consent] not recorded", c.purpose, error.message);
}

/** Saves a member's yes or no about events, community activities, offers and vendor services. Returns false if it couldn't be saved. */
export async function setMarketingConsent(memberId: string, granted: boolean, source: "sign_up" | "account") {
  const { error } = await createServiceClient().rpc("consent_set_marketing", { p_member: memberId, p_granted: granted, p_source: source, p_notice: marketingNotice(granted) });
  if (error) console.error("[consent] answer not saved", error.message);
  return !error;
}

/** Recognises an address that was deleted before, without keeping the address. */
export const deletedEmailHash = (email: string) =>
  createHmac("sha256", process.env.RATE_LIMIT_SALT || "infounions").update(`deleted-member:${email.toLowerCase()}`).digest("hex");
