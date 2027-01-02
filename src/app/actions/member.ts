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
import { getCurrentMember, isWaiting } from "@/lib/member-auth";
import { applyChange, changeForToken, openChanges, requestEmailChange, sendChangeNotice } from "@/lib/membership";
import { companyHint, points, REWARDS, type Member } from "@/lib/rewards/config";
import { encryptBankDetails, isEncryptionConfigured } from "@/lib/rewards/crypto";
import { callRewards, failed, type CreditResult } from "@/lib/rewards/server";
import { offeredTimesText, readOfferedTimes } from "@/lib/meeting-times";
import { rateLimit } from "@/lib/security";
import { createSessionClient } from "@/lib/supabase/server";
import { createServiceClient, isServiceRoleConfigured } from "@/lib/supabase/service";
import type { Json } from "@/lib/supabase/database.types";
import { bankDetailsSchema, companyByEmailSchema, companyByReviewSchema, companyFactsSchema, deliverySchema, fieldErrors, formToObject, isWorkEmail, marketingAnswer, meetingRequestSchema, memberProfileSchema, personalEmailSchema } from "@/lib/validation";
import type { FormState } from "@/lib/types";

const VALIDATION: FormState = { status: "error", message: "Please correct the highlighted fields." };
const uuid = (v: unknown) => (typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v) ? v : null);

/** Suspended members can still use their privacy rights: pass `evenSuspended` for those. */
async function asMember(limit: [name: string, max: number, seconds: number], fn: (member: Member) => Promise<FormState>, evenSuspended = false): Promise<FormState> {
  const member = await getCurrentMember();
  if (!member || !isServiceRoleConfigured()) return { status: "error", message: "Please sign in again." };
  if (member.status !== "active" && !evenSuspended) return { status: "error", message: isWaiting(member) ? "Your account is waiting for approval." : "Your account is suspended. Please contact us." };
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
      full_name: p.fullName, phone: p.phone,
      // Once set, the company changes only under Company & email, where the new employer is checked.
      ...(!(member.company && member.company_confirmed_at) && { company: p.company }), designation: p.designation, leadership_role: p.leadershipRole,
      industry: p.industry, ...(member.company_size !== undefined && { company_size: p.companySize }), city: p.city, ...(member.gender !== undefined && { gender: p.gender }), linkedin_url: p.linkedinUrl, leaderboard_visibility: p.leaderboardVisibility,
    }).eq("id", member.id);
    if (error) {
      console.error("[profile] save failed", error.message);
      return { status: "error", message: "Your profile couldn't be saved. Please try again." };
    }
    await callRewards("rewards_sync_member", { p_member: member.id });
    if (member.company_confirmed_at) await callRewards("members_flag_duplicates", { p_member: member.id });
    refresh();
    return { status: "success", message: "Profile saved." };
  });
}

// ---------------------------------------------------------------------------
// Company and email addresses
// ---------------------------------------------------------------------------
/** Asked again before anything that changes who can get into the account. */
async function passwordIsRight(member: Member, fd: FormData) {
  const { data, error } = await (await createSessionClient()).auth.signInWithPassword({ email: member.email, password: String(fd.get("password") ?? "") });
  return !error && data.user?.id === member.id;
}
const WRONG_PASSWORD: FormState = { ...VALIDATION, fieldErrors: { password: "That password isn't right." } };

export async function addPersonalEmail(_: FormState, fd: FormData): Promise<FormState> {
  return asMember(["change-email", 10, 3600], async (member) => {
    const parsed = personalEmailSchema(member.approved_at ? null : member.email).safeParse(formToObject(fd));
    if (!parsed.success) return { ...VALIDATION, fieldErrors: fieldErrors(parsed.error) };
    if (!(await passwordIsRight(member, fd))) return WRONG_PASSWORD;
    const res = await requestEmailChange(member, { kind: "personal_email", email: parsed.data.email });
    if (!res.ok) return { status: "error", message: res.message };
    refresh();
    return { status: "success", message: `We've sent a link to ${parsed.data.email}. Open it to confirm the address.` };
  });
}

/** Only for the address that is already waiting, so it needs no password. */
export async function resendPersonalLink(_: FormState): Promise<FormState> {
  void _;
  return asMember(["change-email", 10, 3600], async (member) => {
    const email = (await openChanges(member.id)).find((c) => c.kind === "personal_email")?.email;
    if (!email) return { status: "error", message: "There is no address waiting to be confirmed. Please reload the page." };
    const res = await requestEmailChange(member, { kind: "personal_email", email });
    if (!res.ok) return { status: "error", message: res.message };
    refresh();
    return { status: "success", message: `We've sent a new link to ${email}.` };
  });
}

/** A new company with an official address. A waiting person can use this too, instead of waiting for the team. */
export async function changeCompany(_: FormState, fd: FormData): Promise<FormState> {
  const member = await getCurrentMember();
  return asMember(["change-email", 10, 3600], async (member) => {
    const parsed = companyByEmailSchema.safeParse(formToObject(fd));
    if (!parsed.success) return { ...VALIDATION, fieldErrors: fieldErrors(parsed.error) };
    if (!(await passwordIsRight(member, fd))) return WRONG_PASSWORD;
    const { company, designation, email } = parsed.data;
    if (email === member.email && isWorkEmail(member.email) && !member.approved_at && member.status === "active") {
      // Same address: the company was renamed, or its name was misspelt.
      const { error } = await createServiceClient().from("members").update({ company, designation, company_confirmed_at: new Date().toISOString(), company_check_sent_at: null }).eq("id", member.id);
      if (error) return { status: "error", message: "That couldn't be saved. Please try again." };
      refresh();
      return { status: "success", message: "Company details saved." };
    }
    const res = await requestEmailChange(member, { kind: "work_email", email, company, designation });
    if (!res.ok) return { status: "error", message: res.message };
    refresh();
    return { status: "success", message: `We've sent a link to ${email}. Your company changes when you open it.` };
  }, member?.status === "pending");
}

/** A new company without an official address. The team checks it first. */
export async function requestCompanyReview(_: FormState, fd: FormData): Promise<FormState> {
  return asMember(["change-email", 10, 3600], async (member) => {
    const parsed = companyByReviewSchema.safeParse(formToObject(fd));
    if (!parsed.success) return { ...VALIDATION, fieldErrors: fieldErrors(parsed.error) };
    if (!(await passwordIsRight(member, fd))) return WRONG_PASSWORD;
    const p = parsed.data;
    const res = await callRewards("members_request_change", { p_member: member.id, p_kind: "manual", p_email: null, p_company: p.company, p_designation: p.designation, p_linkedin: p.linkedinUrl, p_note: p.note, p_token_hash: null, p_expires: null });
    if (!res.ok) return failed(res);
    await recordConsent({ purpose: "account", email: member.email, notice: CONSENT.companyCheck, source: "company_change", memberId: member.id });
    await sendEmail({ to: adminRecipients(), ...adminGenericAlert({ title: `Company change to check: ${member.full_name}`, intro: "A member has moved and can't share an official email address. Please check their LinkedIn profile.", rows: [["Name", member.full_name], ["New company", p.company], ["Designation", p.designation], ["LinkedIn", p.linkedinUrl]], adminUrl: `${siteUrl}/admin/rewards/members/${member.id}` }) });
    refresh();
    return { status: "success", message: "Thank you. Our team will check this and email you. Until then your account works as before." };
  });
}

export async function confirmCompany(_: FormState): Promise<FormState> {
  void _;
  return asMember(["confirm-company", 20, 3600], async (member) => {
    const { error } = await createServiceClient().from("members").update({ company_confirmed_at: new Date().toISOString(), company_check_sent_at: null }).eq("id", member.id);
    if (error) return { status: "error", message: "That couldn't be saved. Please try again." };
    refresh();
    return { status: "success", message: "Thank you, that's confirmed." };
  });
}

/** The button behind the link in the email. Only the signed-in owner of the account can use it. */
export async function confirmEmailChange(token: string, _: FormState): Promise<FormState> {
  void _;
  const current = await getCurrentMember();
  const result = await asMember(["confirm-email", 20, 3600], async (member) => {
    const change = await changeForToken(member, token);
    if (!change) return { status: "error", message: "This link has expired or was already used. Please ask for a new one under Company & email." };
    const res = await applyChange(member, change);
    if (!res.ok) return { status: "error", message: res.message };
    if (change.kind === "personal_email") await recordConsent({ purpose: "account", email: change.email!, notice: CONSENT.personalEmail, source: "personal_email", memberId: member.id });
    // A laptop at the old office may still be signed in.
    if (change.kind === "work_email") await (await createSessionClient()).auth.signOut({ scope: "others" });
    await sendChangeNotice(member, change);
    await callRewards("rewards_sync_member", { p_member: member.id });
    await callRewards("members_flag_duplicates", { p_member: member.id });
    refresh();
    return { status: "success" };
  }, current?.status === "pending");
  if (result.status !== "success") return result;
  redirect("/account/company?changed=1");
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
    const form = formToObject(fd);
    const parsed = meetingRequestSchema.safeParse(form);
    // Vendors on the Free plan are told these instead of the company's name.
    const facts = member.company_size === undefined || (member.industry && member.company_size) ? null : companyFactsSchema.safeParse(form);
    const offered = readOfferedTimes(fd);
    if (!parsed.success || facts?.success === false || "errors" in offered) return { ...VALIDATION, fieldErrors: { ...(!parsed.success && fieldErrors(parsed.error)), ...(facts?.success === false && fieldErrors(facts.error)), ...("errors" in offered && offered.errors) } };
    const m = parsed.data;
    if (facts?.success) await createServiceClient().from("members").update({ industry: facts.data.industry, company_size: facts.data.companySize }).eq("id", member.id);
    const hint = companyHint(facts?.success ? { industry: facts.data.industry, company_size: facts.data.companySize } : member);
    const res = await callRewards("rewards_request_meeting", { p_member: member.id, p_vendor: m.vendorId, p_topic: m.topic, p_agenda: m.agenda, p_mode: m.mode, p_preferred: offered.value });
    if (!res.ok) return failed(res);
    await recordConsent({ purpose: "meeting", email: member.email, notice: CONSENT.meeting, source: "meeting_form", memberId: member.id, reference: String(res.data) });
    const { data: contacts } = await createServiceClient().from("vendor_users").select("email").eq("vendor_id", m.vendorId).eq("is_active", true);
    const [{ data: request }, { data: vendor }] = await Promise.all([
      createServiceClient().from("vendor_meetings").select("contact_shared_at").eq("id", String(res.data)).maybeSingle(),
      createServiceClient().from("vendors").select("name").eq("id", m.vendorId).maybeSingle(),
    ]);
    // Providers on the Free plan learn only the industry and size of the company.
    const shared = Boolean(request?.contact_shared_at);
    const sent = await sendEmail({
      to: (contacts ?? []).map((c) => c.email),
      ...accountNotice({
        subject: shared ? `New lead: meeting request from ${member.company ?? member.full_name}` : `New lead: ${hint.replace(/^A/, "a")} wants to meet you`,
        heading: "You have a new lead",
        intro: shared ? `${member.full_name} would like to meet your team. Open the vendor portal to choose one of their times.` : `${hint} is interested in meeting you. Sign in to view the request. Premium shows who is asking and lets you arrange the meeting.`,
        rows: !shared ? undefined : [["Name", member.full_name], ["Designation", member.designation], ["Company", member.company], ["Topic", m.topic], ["Times offered", offeredTimesText(offered.value)]],
        cta: { label: "View your lead", href: `${siteUrl}/vendor-portal/meetings` },
      }),
    });
    await sendEmail({
      to: adminRecipients(),
      ...adminGenericAlert({
        title: `Meeting request for ${vendor?.name ?? "a vendor"}`,
        intro: shared ? "The vendor can see who is asking and can choose one of the times." : "This vendor is on the Free plan, so they see only the industry and company size and can't arrange the meeting yet.",
        rows: [["Member", [member.full_name, member.designation].filter(Boolean).join(", ")], ["Company", member.company], ["Vendor sees", shared ? "Full details" : hint], ["Topic", m.topic], ["Times offered", offeredTimesText(offered.value)]],
        adminUrl: `${siteUrl}/admin/meetings`,
      }),
    });
    refresh();
    if (!shared) return { status: "success", message: "Request saved. For now the vendor sees only your industry and company size. We'll share your contact details once they can arrange meetings here, and tell you by email." };
    return { status: "success", message: `${sent.ok ? "Request sent. The vendor has been emailed and can choose one of your times." : "Request saved. The vendor will see it in their portal."} They can now see your name, designation, company, email and phone number.` };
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

    // Listed first, because the applications they belong to are deleted with the account.
    const { data: cvs } = await createServiceClient().rpc("member_job_files", { p_member: member.id });
    const res = await callRewards("rewards_delete_member", {
      p_member: member.id, p_email_hash: deletedEmailHash(member.email), ...(member.personal_email && { p_other_hashes: [deletedEmailHash(member.personal_email)] }),
    });
    if (!res.ok) return failed(res);
    if (cvs?.length) {
      const { error } = await createServiceClient().storage.from("applications").remove(cvs);
      if (error) console.error("[account] CV files of a deleted account not removed", cvs.join(", "), error.message);
    }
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
