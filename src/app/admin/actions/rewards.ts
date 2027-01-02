"use server";

/**
 * Admin actions for the rewards programme. adminAction() checks the role; anything
 * that touches points or decisions goes through a rewards_* database function,
 * which applies the rules and writes the activity log.
 */
import { tellBuyerDetailsShared } from "@/lib/admin/sharing";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminAction, bool, isUuid, istToIso, optStr, revalidatePublic, str, uploadImage } from "@/lib/admin/helpers";
import type { AdminUser } from "@/lib/auth";
import { siteUrl } from "@/lib/env";
import { describeEmailResult, isEmailConfigured, sendEmail } from "@/lib/email/send";
import { accountNotice } from "@/lib/email/templates";
import { BRAND, DEMO_LOGINS, type AdminModule } from "@/lib/constants";
import { AUDIENCE_LEVELS, CAMPAIGN_CATEGORIES, MEETING_STATUS, outcomeText, points, PROFILE_FIELDS, REDEMPTION_STATUS, REWARDS, TIE_BREAKERS } from "@/lib/rewards/config";
import { decryptBankDetails, type BankDetails } from "@/lib/rewards/crypto";
import { applyChange, findMemberByEmail, REMINDER, requestEmailChange, sendMoveWarning, sendPersonalEmailReminders, usedByTeamOrVendor } from "@/lib/membership";
import { getVendorPlan } from "@/lib/vendor-plan";
import { callRewards, failed, type CreditResult, type RewardsFunction } from "@/lib/rewards/server";
import { createServiceClient } from "@/lib/supabase/service";
import { DEMO_COMPANY } from "@/lib/sample-data";
import { companyByEmailSchema, email as emailSchema, fieldErrors, formToObject, newPassword, personalEmailSchema, url as urlSchema } from "@/lib/validation";
import type { FormState } from "@/lib/types";

const err = (message: string, fieldErrors?: Record<string, string>): FormState => ({ status: "error", message, fieldErrors });
const ok = (message: string): FormState => ({ status: "success", message });
const FIX = "Please correct the highlighted fields.";

type Args<F extends RewardsFunction> = Parameters<typeof callRewards<F>>[1];

/** Runs one database function for a staff member and refreshes the admin pages. */
async function run<F extends RewardsFunction>(module: AdminModule, fn: F, args: (admin: AdminUser) => Args<F>, done: string | ((data: unknown) => string)): Promise<FormState> {
  return adminAction(module, async ({ admin }) => {
    const res = await callRewards(fn, args(admin));
    if (!res.ok) return failed(res);
    revalidatePath("/admin", "layout");
    return ok(typeof done === "string" ? done : done(res.data));
  });
}
const credited = (what: string) => (data: unknown) => {
  const r = data as CreditResult;
  return `${what} ${r.awarded ? `${points(r.points)} points were credited.` : `No points were credited: ${outcomeText(r.reason).toLowerCase()}.`}`;
};

/** Whole number from a form field. Empty is null; anything else that isn't a number in range is an error. */
function int(fd: FormData, key: string, errors: Record<string, string>, { min = 0, max = 10_000_000, required = false } = {}): number | null {
  const raw = str(fd, key).replace(/,/g, "");
  if (!raw) {
    if (required) errors[key] = "Enter a number.";
    return null;
  }
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min || n > max) {
    errors[key] = `Enter a whole number of ${min.toLocaleString("en-IN")} or more.`;
    return null;
  }
  return n;
}
function money(fd: FormData, key: string, errors: Record<string, string>): number | null {
  const raw = str(fd, key).replace(/,/g, "");
  if (!raw) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0 || n > 1e9) errors[key] = "Enter an amount in rupees.";
  return n;
}
const any = (e: Record<string, string>) => Object.keys(e).length > 0;

// ---------------------------------------------------------------------------
// Rules and settings
// ---------------------------------------------------------------------------
export async function saveProgramme(_: FormState, fd: FormData): Promise<FormState> {
  return adminAction("rewards", async ({ db }) => {
    const e: Record<string, string> = {};
    const values = {
      programme_enabled: bool(fd, "programme_enabled"),
      redemptions_open: bool(fd, "redemptions_open"),
      leaderboard_enabled: bool(fd, "leaderboard_enabled"),
      require_work_email: bool(fd, "require_work_email"),
      referral_requires_profile: bool(fd, "referral_requires_profile"),
      redemption_threshold: int(fd, "redemption_threshold", e, { min: 1, required: true })!,
      enquiry_min_profile_percent: int(fd, "enquiry_min_profile_percent", e, { max: 100, required: true })!,
      enquiry_duplicate_days: int(fd, "enquiry_duplicate_days", e, { max: 3650, required: true })!,
      enquiry_review_days: int(fd, "enquiry_review_days", e, { min: 1, max: 365, required: true })!,
      meeting_repeat_days: int(fd, "meeting_repeat_days", e, { max: 3650, required: true })!,
      search_repeat_hours: int(fd, "search_repeat_hours", e, { max: 8760, required: true })!,
      search_min_seconds: int(fd, "search_min_seconds", e, { max: 3600, required: true })!,
      virtual_min_minutes: int(fd, "virtual_min_minutes", e, { max: 1440, required: true })!,
      expiry_months: int(fd, "expiry_months", e, { min: 1, max: 240 }),
      // The field is only on the page once the database has this column.
      ...(fd.has("company_check_months") && { company_check_months: int(fd, "company_check_months", e, { min: 1, max: 60 }) }),
      profile_fields: fd.getAll("profile_fields").map(String).filter((f) => PROFILE_FIELDS.some((p) => p.key === f)),
      conversion_note: str(fd, "conversion_note"),
      processing_note: str(fd, "processing_note"),
    };
    if (!values.profile_fields.length) e.profile_fields = "Choose at least one field.";
    if (!values.conversion_note) e.conversion_note = "This note is shown wherever a value appears.";
    if (!values.processing_note) e.processing_note = "Tell members what to expect.";
    if (any(e)) return err(FIX, e);
    const { error } = await db.from("reward_settings").update(values).eq("id", true);
    if (error) return err(error.message);
    revalidatePublic();
    return ok("Settings saved.");
  });
}

export async function saveTerms(_: FormState, fd: FormData): Promise<FormState> {
  return adminAction("rewards", async ({ db }) => {
    const { error } = await db.from("reward_settings").update({ terms_markdown: optStr(fd, "terms_markdown") }).eq("id", true);
    if (error) return err(error.message);
    revalidatePublic();
    return ok("Terms saved.");
  });
}

export async function saveActivity(key: string, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("rewards", async ({ db }) => {
    const e: Record<string, string> = {};
    const values = {
      points: int(fd, "points", e, { min: 1, max: 1_000_000, required: true })!,
      daily_limit: int(fd, "daily_limit", e, { min: 1, max: 1000 }),
      monthly_limit: int(fd, "monthly_limit", e, { min: 1, max: 10000 }),
      enabled: bool(fd, "enabled"),
    };
    if (any(e)) return err(FIX, e);
    const { error } = await db.from("reward_activities").update(values).eq("key", key);
    if (error) return err(error.message);
    revalidatePublic();
    return ok("Saved. New awards use these values; past points don't change.");
  });
}

export async function saveOption(key: string, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("rewards", async ({ db }) => {
    const e: Record<string, string> = {};
    const rate = Number(str(fd, "rupees_per_point"));
    if (!str(fd, "rupees_per_point") || !Number.isFinite(rate) || rate < 0 || rate > 1000) e.rupees_per_point = "Enter the value of one point in rupees.";
    const label = str(fd, "label");
    if (!label) e.label = "Enter a name.";
    const values = {
      label,
      description: str(fd, "description"),
      enabled: bool(fd, "enabled"),
      rupees_per_point: rate,
      rate_is_final: bool(fd, "rate_is_final"),
      min_points: int(fd, "min_points", e, { required: true })!,
      points_step: int(fd, "points_step", e, { min: 1, required: true })!,
    };
    if (any(e)) return err(FIX, e);
    const { error } = await db.from("redemption_options").update(values).eq("key", key);
    if (error) return err(error.message);
    revalidatePublic();
    return ok("Saved.");
  });
}

export async function saveBadge(key: string, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("rewards", async ({ db }) => {
    const e: Record<string, string> = {};
    const values = { name: str(fd, "name"), description: str(fd, "description"), threshold: int(fd, "threshold", e, { min: 1, required: true })!, enabled: bool(fd, "enabled") };
    if (!values.name) e.name = "Enter a name.";
    if (any(e)) return err(FIX, e);
    const { error } = await db.from("reward_badges").update(values).eq("key", key);
    if (error) return err(error.message);
    revalidatePath("/admin/rewards/settings");
    return ok("Saved.");
  });
}

export async function expirePoints(_: FormState, fd: FormData): Promise<FormState> {
  if (!bool(fd, "confirm")) return err("Tick the box to confirm.");
  return run("rewards", "rewards_expire_points", (a) => ({ p_actor: a.id }), (d) => {
    const r = d as { members: number; points: number };
    return `${points(r.points)} points expired for ${r.members} member${r.members === 1 ? "" : "s"}.`;
  });
}

// ---------------------------------------------------------------------------
// Members
// ---------------------------------------------------------------------------
export async function adjustPoints(memberId: string, key: string, _: FormState, fd: FormData): Promise<FormState> {
  const n = Number(str(fd, "points").replace(/,/g, ""));
  if (!Number.isInteger(n) || n === 0) return err(FIX, { points: "Enter a whole number, for example 500 or -500." });
  return run("rewards", "rewards_adjust", (a) => ({ p_member: memberId, p_points: n, p_reason: str(fd, "reason"), p_actor: a.id, p_key: key }), `Adjusted by ${points(n)} points.`);
}
export async function reverseTransaction(id: string, _: FormState, fd: FormData): Promise<FormState> {
  return run("rewards", "rewards_reverse", (a) => ({ p_transaction: id, p_reason: str(fd, "reason"), p_actor: a.id }), "Points reversed.");
}
export async function setMemberStatus(memberId: string, status: "active" | "suspended", _: FormState, fd: FormData): Promise<FormState> {
  return run("rewards", "rewards_set_member_status", (a) => ({ p_member: memberId, p_actor: a.id, p_status: status, p_reason: str(fd, "reason") }), status === "active" ? "Account reactivated." : "Account suspended.");
}

/** Lets in, or turns down, someone who asked to join without an official address. */
export async function decideAccess(memberId: string, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("rewards", async ({ admin }) => {
    const decision = str(fd, "decision");
    if (decision !== "yes" && decision !== "no") return err("Choose a decision.");
    const approve = decision === "yes";
    const note = str(fd, "note");
    const res = await callRewards("members_decide_access", { p_member: memberId, p_actor: admin.id, p_approve: approve, p_note: note });
    if (!res.ok) return failed(res);
    if (approve) await callRewards("rewards_sync_member", { p_member: memberId });
    const { data: m } = await createServiceClient().from("members").select("full_name, email").eq("id", memberId).single();
    const sent = m && await sendEmail({
      to: m.email,
      ...accountNotice(approve ? {
        subject: `Welcome to ${BRAND.name}: you're approved`, heading: "Your account is open",
        intro: `Hello ${m.full_name}, our team has approved your request. Sign in with this email address and the password you chose.`,
        cta: { label: "Sign in", href: `${siteUrl}/account/login` },
      } : {
        subject: `Your ${BRAND.name} request`, heading: "We couldn't approve your request",
        intro: `Hello ${m.full_name}, thank you for your interest in ${BRAND.name}. We couldn't approve your request this time.`,
        rows: [["Reason", note]], footnote: "If you think this is a mistake, please reply to this email.",
      }),
    });
    revalidatePath("/admin", "layout");
    return ok(`${approve ? "Approved." : "Declined."} ${sent?.ok ? "They have been emailed." : "The email to them couldn't be sent, so please tell them yourself."}`);
  });
}

/** A member who moved and can't share the new official address. */
export async function decideCompanyChange(changeId: string, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("rewards", async ({ admin }) => {
    const decision = str(fd, "decision");
    if (decision !== "yes" && decision !== "no") return err("Choose a decision.");
    const note = str(fd, "note");
    if (note.length < 10) return err(FIX, { note: "Write at least 10 characters." });
    const { data: change } = await createServiceClient().from("member_change_requests").select("*, member:members(*)").eq("id", changeId).eq("status", "review").maybeSingle();
    if (!change?.member) return err("This request is no longer open.");
    const { member, ...request } = change;
    if (member.id === admin.id) return err("You can't decide on your own request.");
    const approve = decision === "yes";
    const res = approve ? await applyChange(member, request, { id: admin.id, note }) : await callRewards("members_reject_change", { p_change: changeId, p_actor: admin.id, p_note: note });
    if (!res.ok) return err(res.message);
    const to = approve && "email" in res ? res.email : (member.personal_email ?? member.email);
    const sent = await sendEmail({
      to,
      ...accountNotice(approve ? {
        subject: "Your new company is confirmed", heading: `You're now at ${request.company}`,
        intro: `Hello ${member.full_name}, your account has moved with you, with your points, badges and history. From now on, sign in with this email address.`,
        cta: { label: "Open my account", href: `${siteUrl}/account` },
      } : {
        subject: "About your change of company", heading: "We couldn't confirm your new company",
        intro: `Hello ${member.full_name}, your account hasn't changed and works as before. You can send the request again.`,
        rows: [["Reason", note]], cta: { label: "Try again", href: `${siteUrl}/account/company` },
      }),
    });
    revalidatePath("/admin", "layout");
    return ok(`${approve ? "Approved. The account has moved to the new company." : "Declined."} ${sent.ok ? "They have been emailed." : "The email to them couldn't be sent, so please tell them yourself."}`);
  });
}

export async function remindPersonalEmail(_: FormState): Promise<FormState> {
  void _;
  return adminAction("rewards", async ({ admin }) => {
    if (!isEmailConfigured()) return err("The email service isn't set up, so nothing was sent.");
    const count = await sendPersonalEmailReminders(admin.id);
    revalidatePath("/admin/rewards", "layout");
    if (!count) return ok("No emails were sent. Nobody is due for a reminder right now.");
    return ok(`${count === 1 ? "1 member was" : `${count} members were`} reminded by email.${count >= REMINDER.perRun ? " Press again to remind more." : ""}`);
  });
}

/**
 * For a member who lost their office inbox and their password. Nothing changes until
 * the person opens the link at the new address and chooses a password.
 */
export async function sendAccountMove(memberId: string, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("rewards", async ({ admin }) => {
    if (!isUuid(memberId)) return err("This member doesn't exist.");
    const db = createServiceClient();
    const { data: member } = await db.from("members").select("*").eq("id", memberId).maybeSingle();
    if (!member?.email_verified_at || member.status !== "active") return err("Only an active account can be moved.");
    if (member.id === admin.id) return err("You can't move your own account here.");
    if ((await usedByTeamOrVendor([member.id])).size) return err("This login is also used for the team or vendor area, so its address can't be changed here.");
    // Password links already go to a personal address, so replacing only the official one wouldn't help.
    const work = str(fd, "kind") === "work_email" && !member.personal_email && !member.approved_at;
    const form = formToObject(fd);
    const parsed = work ? companyByEmailSchema.safeParse(form) : personalEmailSchema(member.approved_at ? null : member.email).safeParse(form);
    const note = str(fd, "note");
    const noteError = note.length < 10 ? { note: "Write at least 10 characters." } : null;
    if (!parsed.success || noteError) return err(FIX, { ...(!parsed.success && fieldErrors(parsed.error)), ...noteError });
    const { email } = parsed.data;
    const other = await findMemberByEmail(email);
    if (other?.id === member.id) return err(FIX, { email: "This address is already on this account." });
    if (other && (other.email_verified_at || other.email !== email)) return err(FIX, { email: `${other.full_name} already has an account with this address. If it's the same person, ask them to delete that account (My account → Privacy), or use another address of theirs.` });
    // Logged before the email goes out, so no link can exist without a name next to it.
    const { error } = await db.from("reward_audit_logs").insert({ actor_id: admin.id, actor_type: "staff", action: "account_move_started", entity_type: "members", entity_id: member.id, member_id: member.id, reason: note });
    if (error) return err("That couldn't be saved. Please try again.");
    const res = await requestEmailChange(member, { kind: work ? "work_email" : "personal_email", ...(parsed.data as { email: string; company?: string; designation?: string }) }, { id: admin.id, note });
    if (!res.ok) return err(res.message);
    const warned = await sendMoveWarning(member);
    revalidatePath("/admin/rewards", "layout");
    return ok(`We've sent a link to ${email}. The account moves when they open it and choose a password. ${warned.every((w) => w.ok) ? "We've also told the old address." : "The notice to the old address couldn't be sent."}`);
  });
}

/** For someone who asks by phone or email. The team can only stop contact, never agree for a member. */
export async function stopContactingMember(memberId: string, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("rewards", async ({ admin }) => {
    const reason = str(fd, "reason");
    if (reason.length < 5) return err(FIX, { reason: "Say how and when they asked." });
    const { error } = await createServiceClient().rpc("consent_set_marketing", { p_member: memberId, p_granted: false, p_source: "team", p_notice: reason, p_staff: admin.id });
    if (error) return err("That couldn't be saved. Please try again.");
    revalidatePath("/admin/rewards", "layout");
    return ok("Saved. This member is off the contact list and the newsletter.");
  });
}

// ---------------------------------------------------------------------------
// Reviews and disputes
// ---------------------------------------------------------------------------
const decision = (fd: FormData) => (str(fd, "decision") === "yes" ? true : str(fd, "decision") === "no" ? false : null);

export async function resolveEnquiry(inquiryId: string, _: FormState, fd: FormData): Promise<FormState> {
  const d = decision(fd);
  if (d === null) return err("Choose a decision.");
  return run("rewards_review", "rewards_resolve_enquiry", (a) => ({ p_inquiry: inquiryId, p_actor: a.id, p_valid: d, p_note: str(fd, "note") }), d ? credited("Enquiry validated.") : "Enquiry rejected.");
}
export async function resolveMeeting(meetingId: string, _: FormState, fd: FormData): Promise<FormState> {
  const d = decision(fd);
  if (d === null) return err("Choose a decision.");
  return run("rewards_review", "rewards_resolve_meeting", (a) => ({ p_meeting: meetingId, p_actor: a.id, p_completed: d, p_note: str(fd, "note") }), d ? credited(`Meeting ${MEETING_STATUS.verified.toLowerCase()}.`) : "Meeting recorded as not completed.");
}
export async function releaseEnquiry(inquiryId: string, _: FormState): Promise<FormState> {
  void _;
  return adminAction("inquiries", async ({ admin }) => {
    const db = createServiceClient();
    const { data: e } = await db.from("enquiry_rewards").select("vendor_id, inquiry:vendor_inquiries(reference)").eq("inquiry_id", inquiryId).maybeSingle();
    if (!e) return err("Enquiry not found.");
    const { data: contacts } = await db.from("vendor_users").select("email").eq("vendor_id", e.vendor_id).eq("is_active", true);
    if (!contacts?.length) return err("This vendor has no portal login yet. Invite someone from the vendor's page first.");
    const res = await callRewards("rewards_release_enquiry", { p_inquiry: inquiryId, p_actor: admin.id });
    if (!res.ok) return failed(res);
    const sent = await sendEmail({
      to: contacts.map((c) => c.email),
      ...accountNotice({ subject: `New enquiry ${e.inquiry?.reference}`, heading: "You have a new enquiry", intro: `A member of the ${BRAND.name} community has sent you an enquiry. Open the vendor portal to read it and confirm whether it is genuine.`, cta: { label: "Open vendor portal", href: `${siteUrl}/vendor-portal/enquiries` } }),
    });
    const { premium } = await getVendorPlan(e.vendor_id);
    if (premium) await db.from("vendor_inquiries").update({ contact_shared_at: new Date().toISOString() }).eq("id", inquiryId).is("contact_shared_at", null);
    const told = premium ? await tellBuyerDetailsShared(inquiryId) : " This vendor is on the Free plan, so they see the industry, company size and solution needed, not who is asking.";
    revalidatePath("/admin", "layout");
    return ok((sent.ok ? "The vendor can now see this enquiry and has been emailed." : `The vendor can now see this enquiry in the portal. The email to them ${describeEmailResult(sent)}.`) + told);
  });
}
export async function reviewReferral(id: string, _: FormState, fd: FormData): Promise<FormState> {
  const d = decision(fd);
  if (d === null) return err("Choose a decision.");
  return run("rewards", "rewards_review_referral", (a) => ({ p_referral: id, p_actor: a.id, p_approve: d, p_note: str(fd, "note") }), d ? "Referral approved. Points are credited once the new member meets the requirements." : "Referral rejected.");
}
export async function reviewFlag(id: string, _: FormState, fd: FormData): Promise<FormState> {
  const d = decision(fd);
  if (d === null) return err("Choose a decision.");
  return run("rewards", "rewards_review_flag", (a) => ({ p_flag: id, p_actor: a.id, p_status: d ? "confirmed" : "cleared", p_note: str(fd, "note") }), d ? "Marked as misuse. Reverse points or suspend the account from the member's page if needed." : "Cleared.");
}

// ---------------------------------------------------------------------------
// Events: rules, check-in and attendance
// ---------------------------------------------------------------------------
export async function saveEventRule(eventId: string, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("events", async ({ db }) => {
    const e: Record<string, string> = {};
    const level = str(fd, "audience_level");
    if (!AUDIENCE_LEVELS.some((a) => a.value === level)) e.audience_level = "Choose who the event is for.";
    const values = {
      event_id: eventId,
      enabled: bool(fd, "enabled"),
      audience_level: level,
      points_override: int(fd, "points_override", e, { min: 1, max: 1_000_000 }),
      min_minutes: int(fd, "min_minutes", e, { max: 1440 }),
      requires_approval: bool(fd, "requires_approval"),
      campaign_id: isUuid(str(fd, "campaign_id")) ? str(fd, "campaign_id") : null,
    };
    if (any(e)) return err(FIX, e);
    const { error } = await db.from("event_reward_rules").upsert(values);
    if (error) return err(error.message);
    revalidatePublic();
    return ok("Event reward settings saved.");
  });
}

type Attendance = { status: string; already: boolean; outcome: string | null; name: string; needed_minutes: number | null };
export async function checkIn(registrationId: string, _: FormState): Promise<FormState> {
  void _;
  return run("registrations", "rewards_record_attendance", (a) => ({ p_registration: registrationId, p_method: "qr", p_mode: null, p_minutes: null, p_actor: a.id }), (d) => {
    const r = d as Attendance;
    if (r.already) return `${r.name} was already checked in.`;
    if (r.status === "pending") return `${r.name} is checked in. Points wait for approval.`;
    return `${r.name} is checked in.${r.outcome ? ` ${outcomeText(r.outcome)}.` : ""}`;
  });
}
export async function decideAttendance(id: string, approve: boolean, _: FormState): Promise<FormState> {
  void _;
  return run("registrations", "rewards_decide_attendance", (a) => ({ p_attendance: id, p_actor: a.id, p_approve: approve }), (d) => (approve ? `Attendance approved. ${outcomeText(d as string)}.` : "Attendance rejected."));
}

/** Virtual attendance: one "email, minutes" line per person, copied from the webinar tool's report. */
export async function importAttendance(eventId: string, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("registrations", async ({ admin, db }) => {
    const minutes = new Map<string, number>();
    const unreadable: string[] = [];
    for (const line of str(fd, "rows").split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
      const m = line.match(/^"?([^\s,;"]+@[^\s,;"]+)"?[\s,;]+"?(\d{1,4})"?\s*$/);
      // Webinar tools list one row per connection, so time for the same person is added up.
      if (m) minutes.set(m[1].toLowerCase(), (minutes.get(m[1].toLowerCase()) ?? 0) + Number(m[2]));
      else if (!/email/i.test(line)) unreadable.push(line.slice(0, 60));
    }
    if (!minutes.size) return err("Add one line per person: email, minutes. For example: name@company.com, 45");
    if (minutes.size > 2000) return err("Please import at most 2,000 people at a time.");
    const { data: regs } = await db.from("event_registrations").select("id, email").eq("event_id", eventId).limit(10000);
    const byEmail = new Map((regs ?? []).map((r) => [r.email.toLowerCase(), r.id]));
    const count = { verified: 0, pending: 0, insufficient: 0, already: 0 };
    const problems = new Set<string>();
    const missing: string[] = [];
    for (const [mail, mins] of minutes) {
      const reg = byEmail.get(mail);
      if (!reg) { missing.push(mail); continue; }
      const res = await callRewards("rewards_record_attendance", { p_registration: reg, p_method: "import", p_mode: "virtual", p_minutes: Math.min(mins, 1440), p_actor: admin.id });
      if (!res.ok) { problems.add(res.message); continue; }
      const r = res.data as Attendance;
      count[r.already ? "already" : (r.status as "verified" | "pending" | "insufficient")]++;
    }
    revalidatePath("/admin", "layout");
    const parts = [`${count.verified} verified`, `${count.insufficient} below the minimum time`, count.pending && `${count.pending} waiting for approval`, count.already && `${count.already} already recorded`].filter(Boolean).join(", ");
    const list = (l: string[]) => `${l.slice(0, 5).join(", ")}${l.length > 5 ? ` and ${l.length - 5} more` : ""}`;
    const message = [`${parts}.`, missing.length && `Not registered for this event: ${list(missing)}.`, unreadable.length && `Couldn't read: ${list(unreadable)}.`, ...problems].filter(Boolean).join(" ");
    return problems.size && !count.verified ? err(message) : ok(message);
  });
}

// ---------------------------------------------------------------------------
// Quizzes
// ---------------------------------------------------------------------------
export async function saveQuiz(id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("rewards_quizzes", async ({ db }) => {
    const e: Record<string, string> = {};
    const kind = str(fd, "kind") === "sponsored" ? "sponsored" : "daily";
    const opens = istToIso(str(fd, "opens_at"));
    const closes = istToIso(str(fd, "closes_at"));
    if (str(fd, "title").length < 5) e.title = "Enter a title of at least 5 characters.";
    if (!opens) e.opens_at = "Choose when it opens.";
    if (!closes) e.closes_at = "Choose when it closes.";
    if (opens && closes && closes <= opens) e.closes_at = "It must close after it opens.";
    const campaign = isUuid(str(fd, "campaign_id")) ? str(fd, "campaign_id") : null;
    const gift = isUuid(str(fd, "gift_item_id")) ? str(fd, "gift_item_id") : null;
    if (kind === "sponsored") {
      if (!campaign) e.campaign_id = "Choose the sponsor's campaign.";
      if (!gift && !str(fd, "prize_details")) e.prize_details = "Describe the gift, or choose one.";
    }
    const tie = str(fd, "tie_breaker");
    const values = {
      kind,
      title: str(fd, "title"),
      description: optStr(fd, "description"),
      opens_at: opens!,
      closes_at: closes!,
      time_limit_seconds: int(fd, "time_limit_seconds", e, { min: 30, max: 7200 }),
      winner_count: int(fd, "winner_count", e, { min: 1, max: 100, required: true })!,
      min_score_percent: int(fd, "min_score_percent", e, { max: 100, required: true })!,
      tie_breaker: TIE_BREAKERS.some((t) => t.value === tie) ? tie : "fastest",
      campaign_id: campaign,
      gift_item_id: kind === "sponsored" ? gift : null,
      prize_details: kind === "sponsored" ? optStr(fd, "prize_details") : null,
    };
    if (any(e)) return err(FIX, e);
    if (!id) {
      const { data, error } = await db.from("quizzes").insert(values).select("id").single();
      if (error) return err(error.message);
      redirect(`/admin/rewards/quizzes/${data.id}`);
    }
    const { data: updated, error } = await db.from("quizzes").update(values).eq("id", id).in("status", ["draft", "published"]).select("id");
    if (error) return err(error.message);
    if (!updated.length) return err("This quiz can no longer be changed.");
    revalidatePath(`/admin/rewards/quizzes/${id}`);
    return ok("Quiz saved.");
  });
}

export async function saveQuestion(quizId: string, questionId: string | null, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("rewards_quizzes", async ({ db }) => {
    const lines = str(fd, "options").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const correct = lines.findIndex((l) => l.startsWith("*"));
    const e: Record<string, string> = {};
    if (str(fd, "question").length < 5) e.question = "Write the question.";
    if (lines.length < 2 || lines.length > 6) e.options = "Add 2 to 6 answers, one per line.";
    else if (correct < 0 || lines.filter((l) => l.startsWith("*")).length > 1) e.options = "Put a * in front of the one correct answer.";
    if (any(e)) return err(FIX, e);
    const values = { question: str(fd, "question"), options: lines.map((l) => l.replace(/^\*\s*/, "")), correct_index: correct, explanation: optStr(fd, "explanation") };
    const { data: last } = await db.from("quiz_questions").select("position").eq("quiz_id", quizId).order("position", { ascending: false }).limit(1).maybeSingle();
    const { error } = questionId
      ? await db.from("quiz_questions").update(values).eq("id", questionId).eq("quiz_id", quizId)
      : await db.from("quiz_questions").insert({ ...values, quiz_id: quizId, position: (last?.position ?? 0) + 1 });
    if (error) return err(error.message);
    revalidatePath(`/admin/rewards/quizzes/${quizId}`);
    return ok("Question saved.");
  });
}
export async function deleteQuestion(quizId: string, questionId: string, _: FormState): Promise<FormState> {
  void _;
  return adminAction("rewards_quizzes", async ({ db }) => {
    const { error } = await db.from("quiz_questions").delete().eq("id", questionId).eq("quiz_id", quizId);
    if (error) return err(error.message);
    revalidatePath(`/admin/rewards/quizzes/${quizId}`);
    return ok("Question removed.");
  });
}
export async function setQuizStatus(quizId: string, status: "published" | "draft" | "cancelled", _: FormState): Promise<FormState> {
  void _;
  return adminAction("rewards_quizzes", async ({ db }) => {
    if (status === "published") {
      const { count } = await db.from("quiz_questions").select("id", { count: "exact", head: true }).eq("quiz_id", quizId);
      if (!count) return err("Add at least one question first.");
    }
    if (status === "draft") {
      const { count } = await db.from("quiz_attempts").select("id", { count: "exact", head: true }).eq("quiz_id", quizId);
      if (count) return err("People have already taken this quiz, so it can't go back to draft. You can cancel it instead.");
    }
    const { data, error } = await db.from("quizzes").update({ status }).eq("id", quizId).in("status", ["draft", "published"]).select("id");
    if (error) return err(error.message);
    if (!data.length) return err("This quiz can no longer be changed.");
    revalidatePath(`/admin/rewards/quizzes/${quizId}`);
    return ok(status === "published" ? "Published. Members see it from its opening time." : status === "draft" ? "Moved back to draft." : "Quiz cancelled. Nobody wins.");
  });
}
export async function selectWinners(quizId: string, _: FormState): Promise<FormState> {
  void _;
  return run("rewards_quizzes", "rewards_select_winners", (a) => ({ p_quiz: quizId, p_actor: a.id }), (n) => (n ? `${n} winner${n === 1 ? "" : "s"} announced.` : "Announced without a winner: nobody reached the minimum score."));
}

// ---------------------------------------------------------------------------
// Redemptions and gift delivery
// ---------------------------------------------------------------------------
export async function updateRedemption(id: string, _: FormState, fd: FormData): Promise<FormState> {
  const status = str(fd, "status");
  if (!REDEMPTION_STATUS[status]) return err("Choose the next step.");
  return adminAction("rewards", async ({ admin }) => {
    const res = await callRewards("rewards_update_redemption", { p_redemption: id, p_actor: admin.id, p_status: status, p_reason: optStr(fd, "reason"), p_provider: optStr(fd, "provider"), p_payout_reference: optStr(fd, "payout_reference") });
    if (!res.ok) return failed(res);
    const { data: r } = await createServiceClient().from("redemption_requests").select("reference, points, rejection_reason, payout_reference, member:members(email)").eq("id", id).single();
    const sent = r?.member ? await sendEmail({
      to: r.member.email,
      ...accountNotice({
        subject: `Redemption ${r.reference}: ${REDEMPTION_STATUS[status]}`,
        heading: `Your redemption is ${REDEMPTION_STATUS[status].toLowerCase()}`,
        intro: status === "rejected" ? "We couldn't approve this request. Your points are back in your balance." : `Here is the latest on your request to redeem ${points(r.points)} ${REWARDS.currency}.`,
        rows: [["Reference", r.reference], ["Reason", status === "rejected" ? r.rejection_reason : null], ["Payment or order reference", status === "completed" ? r.payout_reference : null]],
        cta: { label: "View your redemptions", href: `${siteUrl}/account/redeem` },
      }),
    }) : null;
    revalidatePath("/admin", "layout");
    return ok(`Moved to ${REDEMPTION_STATUS[status]}. ${sent?.ok ? "The member has been emailed." : "The member wasn't emailed, but sees it in their account."}`);
  });
}

/** Shows the bank details once and records who looked. They are never part of the page itself. */
export async function revealBankDetails(id: string): Promise<{ details?: BankDetails; error?: string }> {
  let details: BankDetails | null = null;
  const res = await adminAction("rewards", async ({ admin }) => {
    const db = createServiceClient();
    const { data } = await db.from("redemption_payout_details").select("ciphertext, request:redemption_requests(member_id)").eq("redemption_id", id).maybeSingle();
    if (!data) return err("There are no bank details for this request.");
    const log = await callRewards("rewards_audit", { p_actor: admin.id, p_actor_type: "staff", p_action: "bank_details_viewed", p_entity_type: "redemption_requests", p_entity_id: id, p_member: data.request?.member_id ?? null, p_reason: null, p_details: {} });
    if (!log.ok) return failed(log);
    details = decryptBankDetails(data.ciphertext);
    return details ? ok("") : err("The details can't be opened. REWARDS_ENCRYPTION_KEY may have changed since they were saved.");
  });
  return details ? { details } : { error: res.message };
}

export async function updateFulfilment(id: string, status: "dispatched" | "delivered", _: FormState, fd: FormData): Promise<FormState> {
  return run("rewards", "rewards_update_fulfilment", (a) => ({ p_fulfilment: id, p_actor: a.id, p_status: status, p_courier: optStr(fd, "courier"), p_tracking: optStr(fd, "tracking") }), status === "dispatched" ? "Marked as dispatched." : "Marked as delivered.");
}

export async function saveGift(id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("rewards", async ({ db }) => {
    const e: Record<string, string> = {};
    const values = {
      name: str(fd, "name"),
      description: optStr(fd, "description"),
      campaign_id: isUuid(str(fd, "campaign_id")) ? str(fd, "campaign_id") : null,
      points_cost: int(fd, "points_cost", e, { min: 1 }),
      value_inr: money(fd, "value_inr", e),
      stock: int(fd, "stock", e, { max: 100000, required: true })!,
      redeemable: bool(fd, "redeemable"),
      is_active: bool(fd, "is_active"),
    };
    if (!values.name) e.name = "Enter a name.";
    if (values.redeemable && !values.points_cost && !e.points_cost) e.points_cost = "Set the points needed to redeem this gift.";
    if (any(e)) return err(FIX, e);
    const { error } = id ? await db.from("gift_items").update(values).eq("id", id) : await db.from("gift_items").insert(values);
    if (error) return err(error.message);
    revalidatePath("/admin/rewards/gifts");
    return ok("Gift saved.");
  });
}

// ---------------------------------------------------------------------------
// Sponsors and campaigns
// ---------------------------------------------------------------------------
export async function saveSponsor(id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("rewards", async ({ db }) => {
    const e: Record<string, string> = {};
    const name = str(fd, "name");
    if (!name) e.name = "Enter the sponsor's name.";
    const website = str(fd, "website") ? urlSchema.safeParse(str(fd, "website")) : null;
    if (website && !website.success) e.website = "Enter a full web address.";
    const contact = str(fd, "contact_email") ? emailSchema.safeParse(str(fd, "contact_email")) : null;
    if (contact && !contact.success) e.contact_email = "Enter a valid email address.";
    if (any(e)) return err(FIX, e);
    let logo: string | undefined;
    try {
      logo = await uploadImage(db, fd.get("logo"), "rewards");
    } catch (x) {
      return err(FIX, { logo: x instanceof Error ? x.message : "This image couldn't be uploaded." });
    }
    const values = { name, website: website?.data ?? null, contact_email: contact?.data ?? null, is_active: bool(fd, "is_active"), ...(logo && { logo_url: logo }) };
    const { error } = id ? await db.from("sponsors").update(values).eq("id", id) : await db.from("sponsors").insert(values);
    if (error) return err(error.message);
    revalidatePublic();
    return ok("Sponsor saved.");
  });
}
export async function saveCampaign(id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("rewards", async ({ db }) => {
    const e: Record<string, string> = {};
    const starts = istToIso(str(fd, "starts_at"));
    const ends = istToIso(str(fd, "ends_at"));
    const values = {
      sponsor_id: str(fd, "sponsor_id"),
      name: str(fd, "name"),
      category: str(fd, "category"),
      description: optStr(fd, "description"),
      status: ["draft", "active", "ended"].includes(str(fd, "status")) ? str(fd, "status") : "draft",
      starts_at: starts!,
      ends_at: ends!,
      points_budget: int(fd, "points_budget", e, { max: 1_000_000_000 }),
      rupee_budget: money(fd, "rupee_budget", e),
    };
    if (!isUuid(values.sponsor_id)) e.sponsor_id = "Choose a sponsor.";
    if (!values.name) e.name = "Enter a name.";
    if (!CAMPAIGN_CATEGORIES.some((c) => c.value === values.category)) e.category = "Choose a type.";
    if (!starts) e.starts_at = "Choose a start.";
    if (!ends) e.ends_at = "Choose an end.";
    if (starts && ends && ends <= starts) e.ends_at = "It must end after it starts.";
    if (any(e)) return err(FIX, e);
    const { error } = id ? await db.from("reward_campaigns").update(values).eq("id", id) : await db.from("reward_campaigns").insert(values);
    if (error) return err(error.message);
    revalidatePublic();
    return ok("Campaign saved.");
  });
}

// ---------------------------------------------------------------------------
// Vendor portal logins
// ---------------------------------------------------------------------------
export async function inviteVendorUser(vendorId: string, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("marketplace", async ({ admin }) => {
    const mail = emailSchema.safeParse(str(fd, "email"));
    const fullName = str(fd, "full_name");
    if (!mail.success || !fullName) return err(FIX, { ...(!mail.success && { email: "Enter a valid email address." }), ...(!fullName && { full_name: "Enter their name." }) });
    if (!isEmailConfigured()) return err("Email isn't configured, so the invitation can't be sent.");
    const db = createServiceClient();
    const { data: vendor } = await db.from("vendors").select("name, status").eq("id", vendorId).maybeSingle();
    if (vendor?.status !== "approved") return err("Approve this vendor before inviting someone.");

    const invite = await db.auth.admin.generateLink({ type: "invite", email: mail.data, options: { data: { full_name: fullName } } });
    let userId = invite.data.user?.id;
    let href = invite.data.properties ? `${siteUrl}/account/set-password?type=invite&token=${encodeURIComponent(invite.data.properties.hashed_token)}` : "";
    if (!userId) {
      // They already have a login (for example as a member): they keep using it.
      const existing = await db.auth.admin.generateLink({ type: "recovery", email: mail.data });
      userId = existing.data.user?.id;
      href = `${siteUrl}/vendor-portal/login`;
      if (!userId) return err("The login couldn't be created. Please try again.");
    }
    const { data: other } = await db.from("vendor_users").select("vendor_id").eq("user_id", userId).maybeSingle();
    if (other && other.vendor_id !== vendorId) return err("This email already has access for another vendor.");
    const { error } = await db.from("vendor_users").upsert({ user_id: userId, vendor_id: vendorId, email: mail.data, full_name: fullName, is_active: true });
    if (error) return err(error.message);
    await callRewards("rewards_audit", { p_actor: admin.id, p_actor_type: "staff", p_action: "vendor_user_invited", p_entity_type: "vendor_users", p_entity_id: userId, p_member: null, p_reason: null, p_details: { vendor: vendor.name } });
    const sent = await sendEmail({
      to: mail.data,
      ...accountNotice({
        subject: `${BRAND.name} vendor portal access for ${vendor.name}`,
        heading: "You've been given access to the vendor portal",
        intro: `Hello ${fullName}, you can now review enquiries and meeting requests sent to ${vendor.name} on ${BRAND.name}.`,
        cta: { label: invite.data.user ? "Choose a password" : "Sign in", href },
        footnote: invite.data.user ? "This link can be used once and expires soon." : "Use the password you already have for this email address.",
      }),
    });
    revalidatePath(`/admin/marketplace/vendors/${vendorId}`);
    return sent.ok ? ok(`Invitation sent to ${mail.data}.`) : err(`The login was created, but the invitation email ${describeEmailResult(sent)}. Invite them again to resend it.`);
  });
}
export async function setVendorUserActive(vendorId: string, userId: string, active: boolean, _: FormState): Promise<FormState> {
  void _;
  return adminAction("marketplace", async ({ admin }) => {
    const { error } = await createServiceClient().from("vendor_users").update({ is_active: active }).eq("user_id", userId).eq("vendor_id", vendorId);
    if (error) return err(error.message);
    await callRewards("rewards_audit", { p_actor: admin.id, p_actor_type: "staff", p_action: active ? "vendor_user_enabled" : "vendor_user_disabled", p_entity_type: "vendor_users", p_entity_id: userId, p_member: null, p_reason: null, p_details: {} });
    revalidatePath(`/admin/marketplace/vendors/${vendorId}`);
    return ok(active ? "Access restored." : "Access removed.");
  });
}

/** Free or Premium. Going Premium opens the details of requests that are still open, and tells each person. */
export async function setVendorPlan(vendorId: string, _: FormState, fd: FormData): Promise<FormState> {
  return adminAction("marketplace", async ({ admin }) => {
    const plan = str(fd, "plan");
    const until = optStr(fd, "premium_until");
    if (plan !== "free" && plan !== "premium") return err("Choose a plan.");
    if (until && !/^\d{4}-\d{2}-\d{2}$/.test(until)) return err(FIX, { premium_until: "Choose a date." });
    const db = createServiceClient();
    const { data, error } = await db.rpc("vendor_set_plan", { p_vendor: vendorId, p_plan: plan, p_until: until as string, p_actor: admin.id });
    if (error) return err(error.message);
    const opened = data as { meetings: string[]; inquiries: string[] };
    let untold = 0;
    for (const id of opened.inquiries) if ((await tellBuyerDetailsShared(id)).includes("couldn't")) untold++;
    const { data: meetings } = opened.meetings.length ? await db.from("vendor_meetings").select("topic, member:members(email), vendor:vendors(name)").in("id", opened.meetings) : { data: [] };
    for (const m of meetings ?? []) {
      const sent = m.member && (await sendEmail({
        to: m.member.email,
        ...accountNotice({
          subject: `${m.vendor?.name} can now arrange your meeting`,
          heading: `${m.vendor?.name} can now arrange your meeting`,
          intro: "As you agreed when you asked for the meeting, they can now see your name, designation, company, email and phone number, and can choose one of your times. If you've changed your mind, you can cancel it from your account.",
          rows: [["Topic", m.topic]],
          cta: { label: "View your meetings", href: `${siteUrl}/account/meetings` },
        }),
      }));
      if (!sent || !sent.ok) untold++;
    }
    revalidatePath("/admin", "layout");
    const n = opened.meetings.length + opened.inquiries.length;
    return ok(`${plan === "premium" ? "Premium saved." : "This vendor is on the Free plan."}${n ? ` ${n} open ${n === 1 ? "request now shows" : "requests now show"} the full contact details.${untold ? ` ${untold} of the people couldn't be told by email.` : " The people have been told by email."}` : ""}`);
  });
}

/**
 * Creates or updates the two demo logins. Their vendors are samples that are never
 * approved, so the public can't see them, and the portal shows samplePortal() to them.
 */
export async function saveDemoLogins(_: FormState, fd: FormData): Promise<FormState> {
  return adminAction("marketplace", async ({ admin }) => {
    const password = newPassword.safeParse(String(fd.get("password") ?? ""));
    if (!password.success) return err(FIX, { password: password.error.issues[0].message });
    const db = createServiceClient();
    for (const d of DEMO_LOGINS) {
      const { data: vendor, error } = await db.from("vendors").upsert({ slug: d.slug, name: DEMO_COMPANY, status: "pending", is_sample: true, short_description: "Demo of the vendor portal. Not on the marketplace." }, { onConflict: "slug" }).select("id").single();
      if (error) return err(error.message);
      const { error: planError } = await db.from("vendor_plans").upsert({ vendor_id: vendor.id, plan: d.plan, premium_until: null, requested_at: null });
      if (planError) return err(planError.message);

      const made = await db.auth.admin.createUser({ email: d.email, password: password.data, email_confirm: true });
      let userId = made.data.user?.id;
      if (!userId) {
        // It exists already: find it and give it the new password.
        userId = (await db.auth.admin.generateLink({ type: "recovery", email: d.email })).data.user?.id;
        if (!userId) return err("The demo login couldn't be created. Please try again.");
        const { error: passwordError } = await db.auth.admin.updateUserById(userId, { password: password.data });
        if (passwordError) return err(passwordError.message);
      }
      const { error: userError } = await db.from("vendor_users").upsert({ user_id: userId, vendor_id: vendor.id, email: d.email, full_name: "Demo login", is_active: true });
      if (userError) return err(userError.message);
    }
    await callRewards("rewards_audit", { p_actor: admin.id, p_actor_type: "staff", p_action: "demo_logins_on", p_entity_type: "vendor_users", p_entity_id: "demo", p_member: null, p_reason: null, p_details: {} });
    revalidatePath("/admin/marketplace/vendors");
    return ok("The demo logins are ready.");
  });
}

export async function stopDemoLogins(_: FormState): Promise<FormState> {
  void _;
  return adminAction("marketplace", async ({ admin }) => {
    const { error } = await createServiceClient().from("vendor_users").update({ is_active: false }).in("email", DEMO_LOGINS.map((d) => d.email));
    if (error) return err(error.message);
    await callRewards("rewards_audit", { p_actor: admin.id, p_actor_type: "staff", p_action: "demo_logins_off", p_entity_type: "vendor_users", p_entity_id: "demo", p_member: null, p_reason: null, p_details: {} });
    revalidatePath("/admin/marketplace/vendors");
    return ok("The demo logins are switched off.");
  });
}
