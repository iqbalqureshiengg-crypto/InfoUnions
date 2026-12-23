import "server-only";
import { sendEmail } from "@/lib/email/send";
import { inquirySharedNotice } from "@/lib/email/templates";
import { createServiceClient } from "@/lib/supabase/service";

/**
 * Tells the person behind an inquiry, once, that their details have now gone to
 * the vendor. The result is written to the inquiry's history. Returns a sentence
 * for the team member, or an empty string if the person had already been told.
 */
export async function tellBuyerDetailsShared(inquiryId: string): Promise<string> {
  const db = createServiceClient();
  const [{ data: inq }, { count: told }] = await Promise.all([
    db.from("vendor_inquiries").select("reference, vendor_name_snapshot, buyer_name, buyer_email, buyer_phone, buyer_company, buyer_designation").eq("id", inquiryId).maybeSingle(),
    db.from("inquiry_events").select("id", { count: "exact", head: true }).eq("inquiry_id", inquiryId).eq("event_type", "email_sent").eq("details->>email", "details_shared_notice"),
  ]);
  if (!inq || told) return "";
  const sent = await sendEmail({
    to: inq.buyer_email,
    ...inquirySharedNotice({
      reference: inq.reference, vendorName: inq.vendor_name_snapshot, buyerName: inq.buyer_name, buyerEmail: inq.buyer_email,
      buyerPhone: inq.buyer_phone, buyerCompany: inq.buyer_company, buyerDesignation: inq.buyer_designation,
    }),
  });
  await db.from("inquiry_events").insert({
    inquiry_id: inquiryId, actor_name: "System", event_type: sent.ok ? "email_sent" : "email_failed",
    details: { email: "details_shared_notice", result: sent.ok ? "sent" : sent.reason },
  });
  return sent.ok ? " The buyer has been told by email." : " We couldn't email the buyer to tell them, so please let them know.";
}
