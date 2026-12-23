"use server";

/** Everything a signed-in member can do. Reward rules are enforced by the rewards_* database functions. */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { CONSENT } from "@/lib/consent";
import { deletedEmailHash, recordConsent, setMarketingConsent } from "@/lib/consent-server";
import { BRAND } from "@/lib/constants";
import { siteUrl } from "@/lib/env";
import { adminRecipients, sendEmail } from "@/lib/email/send";
import { accountNotice, adminGenericAlert } from "@/lib/email/templates";
import { getCurrentMember } from "@/lib/member-auth";
import { points, REWARDS, type Member } from "@/lib/rewards/config";
import { encryptBankDetails, isEncryptionConfigured } from "@/lib/rewards/crypto";
import { callRewards, failed, type CreditResult } from "@/lib/rewards/server";
import { rateLimit } from "@/lib/security";
import { createSessionClient } from "@/lib/supabase/server";
import { createServiceClient, isServiceRoleConfigured } from "@/lib/supabase/service";
import type { Json } from "@/lib/supabase/database.types";
import { bankDetailsSchema, deliverySchema, fieldErrors, formToObject, marketingAnswer, meetingRequestSchema, memberProfileSchema } from "@/lib/validation";
import type { FormState } from "@/lib/types";

const VALIDATION: FormState = { status: "error", message: "Please correct the highlighted fields." };
const uuid = (v: unknown) => (typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v) ? v : null);

/** Suspended members can still use their privacy rights: pass `evenSuspended` for those. */
async function asMember(limit: [name: string, max: number, seconds: number], fn: (member: Member) => Promise<FormState>, evenSuspended = false): Promise<FormState> {
  const member = await getCurrentMember();
  if (!member || !isServiceRoleConfigured()) return { status: "error", message: "Please sign in again." };
  if (member.status !== "active" && !evenSuspended) return { status: "error", message: "Your account is suspended. Please contact us." };
  if (!(await rateLimit(`${limit[0]}:${member.id}`, limit[1], limit[2]))) return { status: "error", message: "That's a lot in a short time. Please try again later." };
  return fn(member);
}
const refresh = () => revalidatePath("/account", "layout");

export async function saveProfile(_: FormState, fd: FormData): Promise<FormState> {
  return asMember(["profile", 30, 3600], async (member) => {
    const parsed = memberProfileSchema.safeParse(formToObject(fd));
    if (!parsed.success) return { ...VALIDATION, fieldErrors: fieldErrors(parsed.error) };
    const p = parsed.data;
    const { error } = await createServiceClient().from("members").update({
      full_name: p.fullName, phone: p.phone, company: p.company, designation: p.designation, leadership_role: p.leadershipRole,
      industry: p.industry, city: p.city, linkedin_url: p.linkedinUrl, leaderboard_visibility: p.leaderboardVisibility,
    }).eq("id", member.id);
    if (error) {
      console.error("[profile] save failed", error.message);
      return { status: "error", message: "Your profile couldn't be saved. Please try again." };
    }
    await callRewards("rewards_sync_member", { p_member: member.id });
    refresh();
    return { status: "success", message: "Profile saved." };
  });
}

/** Called by the search results page for signed-in members. The server repeats the search and decides. */
export async function claimSearch(query: string, category: string): Promise<{ points: number } | null> {
  const member = await getCurrentMember();
  if (!member || member.status !== "active" || typeof query !== "string" || typeof category !== "string") return null;
  if (!(await rateLimit(`search-claim:${member.id}`, 120, 3600))) return null;
  const res = await callRewards("rewards_claim_search", { p_member: member.id, p_query: query.slice(0, 100), p_category: category.slice(0, 100) });
  const credit = res.ok ? (res.data as CreditResult) : null;
  return credit?.awarded && credit.points ? { points: credit.points } : null;
}

export async function disputeEnquiry(inquiryId: string, _: FormState, fd: FormData): Promise<FormState> {
  return asMember(["dispute", 10, 86400], async (member) => {
    const res = await callRewards("rewards_dispute_enquiry", { p_inquiry: uuid(inquiryId), p_member: member.id, p_reason: String(fd.get("reason") ?? "").slice(0, 2000) });
    if (!res.ok) return failed(res);
    await sendEmail({ to: adminRecipients(), ...adminGenericAlert({ title: "Enquiry decision disputed", intro: "A member disputes a vendor's decision on their enquiry.", rows: [["Member", member.full_name]], adminUrl: `${siteUrl}/admin/rewards/review` }) });
    refresh();
    return { status: "success", message: "Thank you. Our team will review this and update the enquiry here." };
  });
}

export async function requestMeeting(_: FormState, fd: FormData): Promise<FormState> {
  return asMember(["meeting", 10, 86400], async (member) => {
    const parsed = meetingRequestSchema.safeParse(formToObject(fd));
    if (!parsed.success) return { ...VALIDATION, fieldErrors: fieldErrors(parsed.error) };
    const m = parsed.data;
    const res = await callRewards("rewards_request_meeting", { p_member: member.id, p_vendor: m.vendorId, p_topic: m.topic, p_agenda: m.agenda, p_mode: m.mode, p_preferred: m.preferredTimes });
    if (!res.ok) return failed(res);
    await recordConsent({ purpose: "meeting", email: member.email, notice: CONSENT.meeting, source: "meeting_form", memberId: member.id, reference: String(res.data) });
    const { data: contacts } = await createServiceClient().from("vendor_users").select("email").eq("vendor_id", m.vendorId).eq("is_active", true);
    const sent = await sendEmail({
      to: (contacts ?? []).map((c) => c.email),
      ...accountNotice({
        subject: `Meeting request from ${member.company ?? member.full_name}`,
        heading: "New meeting request",
        intro: `${member.full_name} would like to meet your team. Open the vendor portal to choose a time.`,
        rows: [["Name", member.full_name], ["Designation", member.designation], ["Company", member.company], ["Topic", m.topic], ["Preferred times", m.preferredTimes]],
        cta: { label: "Open vendor portal", href: `${siteUrl}/vendor-portal/meetings` },
      }),
    });
    refresh();
    return { status: "success", message: `${sent.ok ? "Request sent. The vendor has been emailed and will suggest a time." : "Request saved. The vendor will see it in their portal."} They can now see your name, designation, company, email and phone number.` };
  });
}

export async function cancelMeeting(meetingId: string, _: FormState, fd: FormData): Promise<FormState> {
  return asMember(["meeting-cancel", 20, 86400], async (member) => {
    const res = await callRewards("rewards_cancel_meeting", { p_meeting: uuid(meetingId), p_side: "member", p_actor: member.id, p_reason: String(fd.get("reason") ?? "").slice(0, 500) });
    if (!res.ok) return failed(res);
    refresh();
    return { status: "success", message: "Meeting cancelled." };
  });
}

export async function confirmMeeting(meetingId: string, _: FormState, fd: FormData): Promise<FormState> {
  return asMember(["meeting-confirm", 30, 86400], async (member) => {
    const answer = fd.get("completed");
    if (answer !== "yes" && answer !== "no") return { status: "error", message: "Choose an answer." };
    const res = await callRewards("rewards_confirm_meeting", { p_meeting: uuid(meetingId), p_side: "member", p_actor: member.id, p_completed: answer === "yes", p_note: String(fd.get("note") ?? "").slice(0, 1000) });
    if (!res.ok) return failed(res);
    refresh();
    return { status: "success", message: "Thank you, your answer is saved." };
  });
}

export async function startQuiz(quizId: string): Promise<void> {
  const res = await asMember(["quiz-start", 30, 3600], async (member) => {
    const r = await callRewards("rewards_start_quiz", { p_quiz: uuid(quizId), p_member: member.id });
    return r.ok ? { status: "success" } : failed(r);
  });
  redirect(`/account/quizzes/${quizId}${res.status === "error" ? `?error=${encodeURIComponent(res.message ?? "")}` : ""}`);
}

export async function submitQuiz(quizId: string, _: FormState, fd: FormData): Promise<FormState> {
  return asMember(["quiz-submit", 30, 3600], async (member) => {
    const answers: Record<string, number> = {};
    for (const [k, v] of fd.entries()) if (k.startsWith("q:") && uuid(k.slice(2)) && /^\d$/.test(String(v))) answers[k.slice(2)] = Number(v);
    const res = await callRewards("rewards_submit_quiz", { p_quiz: uuid(quizId), p_member: member.id, p_answers: answers });
    if (!res.ok) return failed(res);
    refresh();
    return { status: "success", message: "Submitted." };
  });
}

export async function savePrizeAddress(fulfilmentId: string, _: FormState, fd: FormData): Promise<FormState> {
  return asMember(["prize-address", 10, 3600], async (member) => {
    const parsed = deliverySchema.safeParse(formToObject(fd));
    if (!parsed.success) return { ...VALIDATION, fieldErrors: fieldErrors(parsed.error) };
    const { data, error } = await createServiceClient().from("gift_fulfilments")
      .update({ recipient_name: parsed.data.recipientName, phone: parsed.data.phone, address: parsed.data.address, status: "ready" })
      .eq("id", uuid(fulfilmentId) ?? "00000000-0000-0000-0000-000000000000").eq("member_id", member.id).in("status", ["awaiting_details", "ready"]).select("id");
    if (error || !data?.length) return { status: "error", message: "The address can't be changed any more. Please contact us." };
    refresh();
    return { status: "success", message: "Delivery details saved." };
  });
}

export async function requestRedemption(option: string, _: FormState, fd: FormData): Promise<FormState> {
  return asMember(["redeem", 10, 86400], async (member) => {
    const input = formToObject(fd);
    let details: Json = {};
    let amount: number | null = null;
    if (option !== "physical_gift") {
      amount = Number(input.points);
      if (!Number.isInteger(amount) || amount <= 0 || amount > 100_000_000) return { ...VALIDATION, fieldErrors: { points: "Enter a whole number of points." } };
    }
    if (option === "bank_transfer") {
      if (!isEncryptionConfigured()) return { status: "error", message: "Bank transfers aren't available yet." };
      const bank = bankDetailsSchema.safeParse(input);
      if (!bank.success) return { ...VALIDATION, fieldErrors: fieldErrors(bank.error) };
      const { accountName, accountNumber, ifsc, bankName } = bank.data;
      details = { ciphertext: encryptBankDetails({ accountName, accountNumber, ifsc, bankName }), last4: accountNumber.slice(-4) };
    } else if (option === "physical_gift") {
      if (!uuid(input.giftId)) return { ...VALIDATION, fieldErrors: { giftId: "Choose a gift." } };
      const d = deliverySchema.safeParse(input);
      if (!d.success) return { ...VALIDATION, fieldErrors: fieldErrors(d.error) };
      details = { recipient_name: d.data.recipientName, phone: d.data.phone, address: d.data.address };
    } else if (option === "gift_card") {
      details = { provider: String(input.provider ?? "").trim().slice(0, 80) };
    } else return { status: "error", message: "This option isn't available." };
    if (input.consent !== "on") return { ...VALIDATION, fieldErrors: { consent: "Please confirm to continue." } };

    const res = await callRewards("rewards_request_redemption", {
      p_member: member.id, p_option: option, p_points: amount, p_gift: uuid(input.giftId), p_note: String(input.note ?? "").trim().slice(0, 500) || null, p_details: details,
    });
    if (!res.ok) return failed(res);
    await sendEmail({ to: adminRecipients(), ...adminGenericAlert({ title: "New redemption request", intro: `A member has asked to redeem ${REWARDS.currency}.`, rows: [["Member", member.full_name], ["Points", amount ? points(amount) : "Gift"]], adminUrl: `${siteUrl}/admin/rewards/redemptions/${res.data}` }) });
    refresh();
    return { status: "success", message: "Request received. The points are now on hold while our team reviews it." };
  });
}

export async function cancelRedemption(redemptionId: string, _: FormState): Promise<FormState> {
  void _;
  return asMember(["redeem-cancel", 20, 86400], async (member) => {
    const res = await callRewards("rewards_cancel_redemption", { p_redemption: uuid(redemptionId), p_member: member.id });
    if (!res.ok) return failed(res);
    refresh();
    return { status: "success", message: "Request cancelled. Your points are back in your wallet." };
  });
}

// ---------------------------------------------------------------------------
// Privacy
// ---------------------------------------------------------------------------
export async function saveMarketingConsent(_: FormState, fd: FormData): Promise<FormState> {
  return asMember(["marketing-consent", 30, 3600], async (member) => {
    const answer = marketingAnswer.safeParse(fd.get("marketing") ?? undefined);
    if (!answer.success) return { status: "error", fieldErrors: { marketing: answer.error.issues[0].message } };
    if (!(await setMarketingConsent(member.id, answer.data, "account"))) return { status: "error", message: "Your answer couldn't be saved. Please try again." };
    refresh();
    return { status: "success", message: answer.data ? "Saved. We may contact you about events, community activities, offers and vendor services." : "Saved. We won't contact you about events, offers or vendor services, and you're off the newsletter." };
  }, true);
}

/** Can't be undone. The password is asked for again so an unattended screen isn't enough. */
export async function deleteAccount(_: FormState, fd: FormData): Promise<FormState> {
  const result = await asMember(["delete-account", 10, 3600], async (member) => {
    if (fd.get("confirm") !== "on") return { ...VALIDATION, fieldErrors: { confirm: "Please tick this to continue." } };
    const session = await createSessionClient();
    const check = await session.auth.signInWithPassword({ email: member.email, password: String(fd.get("password") ?? "") });
    if (check.error || check.data.user?.id !== member.id) return { ...VALIDATION, fieldErrors: { password: "That password isn't right." } };

    const res = await callRewards("rewards_delete_member", { p_member: member.id, p_email_hash: deletedEmailHash(member.email) });
    if (!res.ok) return failed(res);
    // The profile is gone at this point. "true" keeps an empty login entry, which the points ledger is attached to.
    const { error } = await createServiceClient().auth.admin.deleteUser(member.id, true);
    if (error) console.error("[account] login of a deleted account not removed", error.message); // finished at the next sign-in attempt
    await session.auth.signOut({ scope: "local" });
    await sendEmail({
      to: member.email,
      ...accountNotice({
        subject: `Your ${BRAND.name} account has been deleted`,
        heading: "Your account has been deleted",
        intro: `Hello ${member.full_name}, as you asked, your ${BRAND.name} account and personal details have been removed. This is the last email about it.`,
        footnote: "If you didn't ask for this, please reply to this email straight away.",
      }),
    });
    return { status: "success" };
  }, true);
  if (result.status !== "success") return result;
  redirect("/account/login?deleted=1");
}
