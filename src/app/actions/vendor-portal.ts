"use server";

/** Everything a vendor portal user can do. The database checks that each item belongs to their company. */
import { revalidatePath } from "next/cache";
import { istToIso } from "@/lib/admin/helpers";
import { siteUrl } from "@/lib/env";
import { adminRecipients, sendEmail } from "@/lib/email/send";
import { accountNotice, adminGenericAlert } from "@/lib/email/templates";
import { getCurrentVendorUser, type VendorUser } from "@/lib/member-auth";
import { openTimes } from "@/lib/meeting-times";
import { callRewards, failed } from "@/lib/rewards/server";
import { rateLimit } from "@/lib/security";
import { createServiceClient } from "@/lib/supabase/service";
import type { FormState } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";

const uuid = (v: unknown) => (typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v) ? v : null);

async function asVendor(fn: (vendor: VendorUser) => Promise<FormState>): Promise<FormState> {
  const vendor = await getCurrentVendorUser();
  if (!vendor) return { status: "error", message: "Please sign in again." };
  if (vendor.isDemo) return { status: "error", message: "This is a demo, so nothing is saved or sent." };
  if (!(await rateLimit(`vendor-portal:${vendor.userId}`, 120, 3600))) return { status: "error", message: "That's a lot in a short time. Please try again later." };
  const result = await fn(vendor);
  if (result.status === "success") revalidatePath("/vendor-portal", "layout");
  return result;
}

export async function decideEnquiry(inquiryId: string, _: FormState, fd: FormData): Promise<FormState> {
  return asVendor(async (vendor) => {
    const decision = fd.get("decision");
    if (decision !== "valid" && decision !== "invalid") return { status: "error", fieldErrors: { decision: "Choose an answer." } };
    const valid = decision === "valid";
    const res = await callRewards("rewards_vendor_decide_enquiry", { p_inquiry: uuid(inquiryId), p_actor: vendor.userId, p_valid: valid, p_reason: String(fd.get("reason") ?? "").slice(0, 1000) });
    if (!res.ok) return failed(res);
    const { data } = await createServiceClient().from("enquiry_rewards").select("rejection_reason, member:members(email), inquiry:vendor_inquiries(reference)").eq("inquiry_id", inquiryId).maybeSingle();
    if (data?.member) {
      await sendEmail({
        to: data.member.email,
        ...accountNotice({
          subject: `Your enquiry ${data.inquiry?.reference}: ${valid ? "validated" : "not validated"}`,
          heading: valid ? "Your enquiry was validated" : "Your enquiry wasn't validated",
          intro: valid ? `${vendor.vendorName} confirmed that your enquiry is genuine and relevant.` : `${vendor.vendorName} didn't confirm your enquiry. If you disagree, you can ask our team to review it.`,
          rows: valid ? undefined : [["Reason given", data.rejection_reason]],
          cta: { label: "View your enquiries", href: `${siteUrl}/account/enquiries` },
        }),
      });
    }
    return { status: "success", message: "Thank you, your answer is saved." };
  });
}

/** Tells the member about a change to their meeting. Returns whether the email was really sent. */
async function emailMember(meetingId: string, vendor: VendorUser, change: "scheduled" | "cancelled", offered = false) {
  const { data: m } = await createServiceClient().from("vendor_meetings").select("reference, topic, scheduled_at, meeting_details, cancel_reason, member:members(email)").eq("id", meetingId).maybeSingle();
  if (!m?.member) return false;
  const sent = await sendEmail({
    to: m.member.email,
    ...accountNotice({
      subject: change === "scheduled" ? `Meeting with ${vendor.vendorName}: ${formatDateTime(m.scheduled_at)}` : `Meeting with ${vendor.vendorName} cancelled`,
      heading: change === "scheduled" ? "Your meeting is scheduled" : "Your meeting was cancelled",
      intro: offered ? `${vendor.vendorName} confirmed one of the times you offered.` : change === "scheduled" ? `${vendor.vendorName} set a time for your meeting. If it doesn't suit you, you can cancel it from your account.` : `${vendor.vendorName} cancelled this meeting.`,
      rows: [["Topic", m.topic], ["When", m.scheduled_at ? formatDateTime(m.scheduled_at) : null], change === "scheduled" ? ["Details", m.meeting_details] : ["Reason", m.cancel_reason]],
      cta: { label: "View your meetings", href: `${siteUrl}/account/meetings` },
    }),
  });
  return sent.ok;
}

export async function scheduleMeeting(meetingId: string, _: FormState, fd: FormData): Promise<FormState> {
  return asVendor(async (vendor) => {
    const id = uuid(meetingId);
    const { data: request } = id ? await createServiceClient().from("vendor_meetings").select("status, preferred_times").eq("id", id).eq("vendor_id", vendor.vendorId).maybeSingle() : { data: null };
    const times = request?.status === "requested" ? openTimes(request.preferred_times) : [];
    const picked = String(fd.get("time") ?? "");
    const offered = times.includes(picked);
    // A time from the list may have passed since the page was opened.
    if (!offered && picked !== "other" && (times.length || picked)) return { status: "error", fieldErrors: { time: picked ? "That time is no longer open. Reload the page and choose again." : "Choose one of the times." } };
    const at = offered ? picked : istToIso(String(fd.get("scheduledAt") ?? ""));
    if (!at) return { status: "error", fieldErrors: { scheduledAt: "Choose a date and time." } };
    const details = String(fd.get("details") ?? "").trim().slice(0, 1000);
    if (!details) return { status: "error", fieldErrors: { details: "Add the address or joining link." } };
    const res = await callRewards("rewards_schedule_meeting", { p_meeting: id, p_actor: vendor.userId, p_at: at, p_details: details });
    if (!res.ok) return failed(res);
    return { status: "success", message: (await emailMember(meetingId, vendor, "scheduled", offered)) ? "Meeting scheduled. The member has been emailed." : "Meeting scheduled. The member will see it in their account." };
  });
}

export async function cancelVendorMeeting(meetingId: string, _: FormState, fd: FormData): Promise<FormState> {
  return asVendor(async (vendor) => {
    const res = await callRewards("rewards_cancel_meeting", { p_meeting: uuid(meetingId), p_side: "vendor", p_actor: vendor.userId, p_reason: String(fd.get("reason") ?? "").slice(0, 500) });
    if (!res.ok) return failed(res);
    return { status: "success", message: (await emailMember(meetingId, vendor, "cancelled")) ? "Meeting cancelled. The member has been emailed." : "Meeting cancelled." };
  });
}

export async function confirmVendorMeeting(meetingId: string, _: FormState, fd: FormData): Promise<FormState> {
  return asVendor(async (vendor) => {
    const answer = fd.get("completed");
    if (answer !== "yes" && answer !== "no") return { status: "error", message: "Choose an answer." };
    const res = await callRewards("rewards_confirm_meeting", { p_meeting: uuid(meetingId), p_side: "vendor", p_actor: vendor.userId, p_completed: answer === "yes", p_note: String(fd.get("note") ?? "").slice(0, 1000) });
    if (!res.ok) return failed(res);
    return { status: "success", message: "Thank you, your answer is saved." };
  });
}

export async function requestPremium(_: FormState): Promise<FormState> {
  void _;
  return asVendor(async (vendor) => {
    const { error } = await createServiceClient().from("vendor_plans").upsert({ vendor_id: vendor.vendorId, requested_at: new Date().toISOString(), requested_by: `${vendor.fullName} (${vendor.email})` });
    if (error) {
      console.error("[vendor-plan] request failed", error.message);
      return { status: "error", message: "Your request couldn't be saved. Please try again." };
    }
    await sendEmail({ to: adminRecipients(), ...adminGenericAlert({ title: `${vendor.vendorName} wants Premium`, intro: "A provider asked for the Premium plan in the vendor portal. Agree the price with them, then switch it on from their page.", rows: [["Vendor", vendor.vendorName], ["Asked by", vendor.fullName], ["Email", vendor.email]], adminUrl: `${siteUrl}/admin/marketplace/vendors/${vendor.vendorId}` }) });
    return { status: "success", message: "Thank you. Our team will contact you." };
  });
}
