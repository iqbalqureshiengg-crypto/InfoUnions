"use server";

/**
 * Sign-up, sign-in and password actions for members and vendor portal users.
 *
 * Accounts are created with the server's secret key, so public sign-ups can stay
 * switched off in Supabase. Links are sent through our own email service, and a
 * password is only chosen after the person has opened the link in their inbox,
 * so nobody can prepare an account for an address they don't own.
 */
import { createHash, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { CONSENT } from "@/lib/consent";
import { deletedEmailHash, recordConsent, setMarketingConsent } from "@/lib/consent-server";
import { confirmLink, readConfirmLink } from "@/lib/confirm-link";
import { siteUrl } from "@/lib/env";
import { isEmailConfigured, sendEmail } from "@/lib/email/send";
import { accountNotice } from "@/lib/email/templates";
import { safeNext } from "@/lib/member-auth";
import { applyChange, findMemberByEmail, loginEmail, securityAddress, sendChangeNotice, sendSignupPersonalLink, teamMove, tellTeamAboutAccessRequest } from "@/lib/membership";
import { continuityReady, REWARDS } from "@/lib/rewards/config";
import { callRewards, getRewardsConfig } from "@/lib/rewards/server";
import { looksLikeSpam, rateLimit } from "@/lib/security";
import { createSessionClient } from "@/lib/supabase/server";
import { createServiceClient, isServiceRoleConfigured } from "@/lib/supabase/service";
import { email as emailSchema, fieldErrors, formToObject, isWorkEmail, accessRequestSchema, memberRegistrationSchema, newPassword } from "@/lib/validation";
import { BRAND, isDemoLogin } from "@/lib/constants";
import type { FormState } from "@/lib/types";

const err = (message: string): FormState => ({ status: "error", message });
const TRY_LATER = err("Too many attempts. Please wait a while and try again.");
const NOT_READY = err("Accounts aren't available yet. (Website owner: the database, the rewards migrations and the email service must all be set up. See docs/REWARDS.md.)");

const resetLink = (token: string) => `${siteUrl}/account/set-password?type=recovery&token=${encodeURIComponent(token)}`;

/** Used only to spot several accounts created from one place. The address itself is never stored. */
async function ipHash() {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip");
  return ip ? createHash("sha256").update(`${process.env.RATE_LIMIT_SALT || "infounions"}:member:${ip}`).digest("hex").slice(0, 32) : null;
}

/** Sign-up with an official address ("work"), or a request the team has to approve ("access"). */
export async function registerMember(route: "work" | "access", _: FormState, formData: FormData): Promise<FormState> {
  const config = await getRewardsConfig();
  if (!config || !isServiceRoleConfigured() || !isEmailConfigured()) return NOT_READY;
  if (looksLikeSpam(formData)) return err("We couldn't submit this form. Please wait a moment and try again.");
  if (!(await rateLimit("member-register", 6, 60 * 60))) return TRY_LATER;

  const ready = continuityReady(config.settings);
  const access = route === "access";
  if (access && !ready) return NOT_READY;

  const form = formToObject(formData);
  const parsed = access ? accessRequestSchema.safeParse(form) : memberRegistrationSchema.safeParse(form);
  if (!parsed.success) return { status: "error", message: "Please correct the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  const input = parsed.data;
  const linkedinUrl = "linkedinUrl" in input ? input.linkedinUrl : null;
  const personalEmail = ready && "personalEmail" in input ? input.personalEmail : null;
  if (!access && config.settings.require_work_email && !isWorkEmail(input.email)) {
    return { status: "error", fieldErrors: { email: "Please use your official work email. If you don't have one, use your personal email instead." } };
  }

  // Without one, a lost office inbox would lock the person out. The form marks it as required under the same condition.
  if (!access && ready && config.settings.require_work_email && !personalEmail) {
    return { status: "error", message: "Please correct the highlighted fields.", fieldErrors: { personalEmail: "Enter a personal email, such as your Gmail. It keeps your account yours when you change jobs." } };
  }

  // Where to go once the account is ready, for example the quiz that brought them here.
  const next = safeNext(formData.get("next"), "");
  const db = createServiceClient();
  // The answer is the same whether or not the address already has an account.
  const done: FormState = { status: "success", message: "Check your inbox.", data: { email: input.email } };

  // The address may already be somebody's personal address, which Supabase doesn't know about.
  const holder = await findMemberByEmail(input.email);
  const link = holder && holder.email !== input.email ? null : await db.auth.admin.generateLink({
    type: "signup",
    email: input.email,
    password: randomBytes(32).toString("base64url"),
    options: { data: { full_name: input.fullName } },
  });
  if (!link || link.error || !link.data.user) {
    if (!link || link.error?.code === "email_exists" || /already/i.test(link.error?.message ?? "")) {
      const sent = await sendEmail({
        to: input.email,
        ...accountNotice({
          subject: `You already have a ${BRAND.name} account`,
          heading: "You already have an account",
          intro: `Someone, probably you, tried to register with this email address. You already have a login, so just sign in with your existing password, or reset it if you've forgotten it.`,
          cta: { label: "Sign in", href: `${siteUrl}/account/login${next && `?next=${encodeURIComponent(next)}`}` },
          footnote: "If this wasn't you, you can ignore this email.",
        }),
      });
      return sent.ok ? done : err("We couldn't send the confirmation email. Please try again in a few minutes.");
    }
    console.error("[register] could not create account", link.error?.message);
    return err("Something went wrong on our side. Please try again in a few minutes.");
  }

  const userId = link.data.user.id;
  const { error } = await db.from("members").upsert({
    id: userId,
    email: input.email,
    full_name: input.fullName,
    phone: input.phone,
    company: input.company,
    designation: input.designation,
    city: input.city,
    signup_ip_hash: await ipHash(),
    terms_accepted_at: new Date().toISOString(),
    ...(ready && { status: access ? "pending" : "active" }),
    ...(linkedinUrl && { linkedin_url: linkedinUrl }),
  });
  if (error) {
    console.error("[register] could not save member", error.message);
    return err("Something went wrong on our side. Please try again in a few minutes.");
  }
  // Optional, so a problem here never stops a sign-up.
  const { error: genderError } = await db.from("members").update({ gender: input.gender }).eq("id", userId);
  if (genderError) console.error("[register] could not save gender", genderError.message);
  await recordConsent({ purpose: "account", email: input.email, notice: (access ? CONSENT.access : CONSENT.account)(REWARDS.programme) + (input.gender ? ` ${CONSENT.gender}` : ""), source: access ? "request_access" : "sign_up", memberId: userId });
  // Emailed once the official address is confirmed, so the form can't be used to send mail to strangers.
  if (personalEmail) {
    await callRewards("members_request_change", { p_member: userId, p_kind: "personal_email", p_email: personalEmail, p_company: null, p_designation: null, p_linkedin: null, p_note: null, p_token_hash: null, p_expires: null });
  }
  // If this can't be saved the member counts as "not asked" and sees the question in their account.
  await setMarketingConsent(userId, input.marketing, "sign_up");
  // Someone who deleted an account and came back isn't a new referral.
  const { count: returning } = input.referralCode
    ? await db.from("members").select("id", { count: "exact", head: true }).or(ready ? `deleted_email_hash.eq.${deletedEmailHash(input.email)},deleted_other_hashes.cs.{${deletedEmailHash(input.email)}}` : `deleted_email_hash.eq.${deletedEmailHash(input.email)}`)
    : { count: 0 };
  if (input.referralCode && !returning) {
    const { data: referrer } = await db.from("members").select("id").eq("referral_code", input.referralCode).eq("status", "active").not("email_verified_at", "is", null).maybeSingle();
    if (referrer && referrer.id !== userId) {
      await db.from("referrals").upsert({ referrer_id: referrer.id, referred_id: userId }, { onConflict: "referred_id", ignoreDuplicates: true });
    }
  }

  const sent = await sendEmail({
    to: input.email,
    ...accountNotice({
      subject: `Confirm your ${BRAND.name} account`,
      heading: "Confirm your email address",
      intro: `Hello ${input.fullName}, welcome to ${BRAND.name}. Confirm this is your email address and choose a password ${access ? "to send your request to our team. We'll email you when they have looked at it" : "to finish creating your account"}.`,
      cta: { label: "Confirm and choose a password", href: confirmLink({ id: userId, email: input.email }, { next }) },
      footnote: "This link works for 7 days and can be used once. If you didn't register, you can ignore this email.",
    }),
  });
  return sent.ok ? done : err("Your details were saved, but we couldn't send the confirmation email. Please submit the form again in a few minutes.");
}

export async function requestPasswordReset(_: FormState, formData: FormData): Promise<FormState> {
  if (!isServiceRoleConfigured() || !isEmailConfigured()) return NOT_READY;
  if (looksLikeSpam(formData)) return err("We couldn't submit this form. Please wait a moment and try again.");
  if (!(await rateLimit("password-reset", 5, 60 * 60))) return TRY_LATER;
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) return { status: "error", fieldErrors: { email: "Enter a valid email address." } };

  const db = createServiceClient();
  // Team logins are managed in Admin → Team, so this only serves members and vendors.
  const [{ data: member }, { data: vendor }] = await Promise.all([
    findMemberByEmail(parsed.data).then((data) => ({ data })),
    db.from("vendor_users").select("user_id").eq("email", parsed.data).limit(1).maybeSingle(),
  ]);
  if (!isDemoLogin(parsed.data) && (member || vendor)) {
    // Someone who never opened the first email is still joining, so "reset" would make no sense to them.
    const joining = member && !member.email_verified_at && (member.status === "active" || member.status === "pending");
    const login = member ? await loginEmail(member.id) : parsed.data;
    const link = login && !joining ? await db.auth.admin.generateLink({ type: "recovery", email: login }) : null;
    const href = joining ? confirmLink(member) : link?.data?.properties && resetLink(link.data.properties.hashed_token);
    if (href) {
      const sent = await sendEmail({
        // Never to an office inbox when there is a personal address: a former employer could open it.
        to: member ? securityAddress(member) : parsed.data,
        ...accountNotice({
          subject: joining ? `Confirm your ${BRAND.name} account` : `Reset your ${BRAND.name} password`,
          heading: joining ? "Confirm your email address" : "Choose a new password",
          intro: joining ? "Here is your new link. Use the button below to confirm this is your email address and choose a password." : "Use the button below to choose a new password for your account.",
          cta: { label: joining ? "Confirm and choose a password" : "Choose a new password", href },
          footnote: joining ? "This link works for 7 days and can be used once. If you didn't ask for it, you can ignore this email." : "This link can be used once and expires soon. If you didn't ask for it, you can ignore this email and your password stays the same.",
        }),
      });
      if (!sent.ok) return err("We couldn't send the email. Please try again in a few minutes.");
    }
  }
  return { status: "success", message: "If that address has an account, a link to choose a password is on its way. If you added a personal email address, the link goes there. If nothing arrives in a few minutes, check your spam folder." };
}

/** Where a signed-in person belongs. Creates the member profile when an existing login joins the community. */
async function openAccount(user: User, wanted: "member" | "vendor"): Promise<"member" | "vendor" | null> {
  if (wanted === "member" && isDemoLogin(user.email)) return null; // never a member, so never in reports
  const db = createServiceClient();
  const [{ data: member }, { data: vendor }] = await Promise.all([
    db.from("members").select("*").eq("id", user.id).maybeSingle(),
    db.from("vendor_users").select("is_active").eq("user_id", user.id).maybeSingle(),
  ]);
  if (wanted === "vendor") return vendor?.is_active ? "vendor" : null;
  if (!user.email || !user.email_confirmed_at) return null;
  if (member?.status === "deleted") {
    // The account was deleted but removing the login failed at the time, so finish it now.
    const { error } = await db.auth.admin.deleteUser(user.id, true);
    if (error) console.error("[account] login of a deleted account not removed", error.message);
    return null;
  }
  if (!member) {
    const { error } = await db.from("members").insert({
      id: user.id,
      email: user.email.toLowerCase(),
      email_verified_at: new Date().toISOString(),
      full_name: String(user.user_metadata?.full_name || user.email.split("@")[0]),
    });
    if (error) {
      console.error("[account] could not create member profile", error.message);
      return null;
    }
  } else if (!member.email_verified_at) {
    const { error } = await db.from("members").update({ email_verified_at: new Date().toISOString() }).eq("id", user.id);
    if (!error && member.status === "pending") await tellTeamAboutAccessRequest(member);
    if (!error && member.company_confirmed_at) await sendSignupPersonalLink(member);
  }
  await callRewards("rewards_sync_member", { p_member: user.id });
  if (!member || member.company_confirmed_at) await callRewards("members_flag_duplicates", { p_member: user.id });
  return "member";
}

export async function setPassword(_: FormState, formData: FormData): Promise<FormState> {
  if (!isServiceRoleConfigured()) return NOT_READY;
  if (!(await rateLimit("set-password", 15, 60 * 60))) return TRY_LATER;
  const type = String(formData.get("type") ?? "");
  const token = String(formData.get("token") ?? "");
  if (!["confirm", "signup", "recovery", "invite", "move"].includes(type) || !token) return err("This link isn't complete. Please open it again from the email.");
  const password = newPassword.safeParse(formData.get("password"));
  if (!password.success) return { status: "error", fieldErrors: { password: password.error.issues[0].message } };
  if (password.data !== formData.get("passwordConfirm")) return { status: "error", fieldErrors: { passwordConfirm: "The passwords don't match." } };

  if (type === "move") return finishTeamMove(token, password.data);

  const supabase = await createSessionClient();
  const expired = err("This link has expired or was already used. If you've chosen a password before, sign in with it. Otherwise get a new link from “Forgot password”.");
  const joining = type === "confirm" ? await readConfirmLink(token) : null;
  if (type === "confirm" && !joining) return expired;
  // Our own link is checked above. Supabase still needs one of its links to confirm the login.
  const own = joining ? await createServiceClient().auth.admin.generateLink({ type: "recovery", email: joining.email }) : null;
  const { data, error } = await supabase.auth.verifyOtp(own ? { type: "recovery", token_hash: own.data.properties?.hashed_token ?? "" } : { type: type as "signup" | "recovery" | "invite", token_hash: token });
  if (error || !data.user) return expired;
  if (joining?.staffId) {
    const { error: logError } = await createServiceClient().from("reward_audit_logs").insert({ actor_id: joining.staffId, actor_type: "staff", action: "confirmed_by_team_link", entity_type: "members", entity_id: joining.id, member_id: joining.id, reason: "The person used a link the team sent, not one from their inbox." });
    if (logError) console.error("[account] team link not logged", logError.message);
  }
  const changed = await createServiceClient().auth.admin.updateUserById(data.user.id, { password: password.data });
  if (changed.error) {
    await supabase.auth.signOut();
    return err("Your email is confirmed, but the password couldn't be saved. Use “Forgot password” to choose one.");
  }
  // Changing a password ends every session, including the one the link just opened.
  const signedIn = await supabase.auth.signInWithPassword({ email: data.user.email!, password: password.data });
  if (signedIn.error) redirect(type === "invite" ? "/vendor-portal/login" : "/account/login");
  const vendor = await openAccount(data.user, "vendor");
  if (type === "invite" || (vendor && type === "recovery")) redirect("/vendor-portal");
  redirect((await openAccount(data.user, "member")) ? safeNext(formData.get("next"), "/account?welcome=1") : "/account/login");
}

/**
 * The team moved the account of someone who couldn't open their old inbox. Having
 * the link proves the new address is theirs, so the account moves and gets the new
 * password in one go. The new password also ends every session on old devices.
 */
async function finishTeamMove(token: string, password: string): Promise<FormState> {
  const move = await teamMove(token);
  if (!move) return err("This link has expired or was already used. If you've chosen a new password, sign in with it. Otherwise please contact us for a new link.");
  const { member, change } = move;
  const res = await applyChange(member, change, move.staff);
  if (!res.ok) return err(res.message);
  if (change.kind === "personal_email") await recordConsent({ purpose: "account", email: change.email!, notice: CONSENT.personalEmail, source: "personal_email", memberId: member.id });
  await sendChangeNotice(member, change);
  const { error } = await createServiceClient().auth.admin.updateUserById(member.id, { password });
  if (error) return err("Your account was moved, but the password couldn't be saved. Use “Forgot password” with this email address to choose one.");
  const { data, error: signInError } = await (await createSessionClient()).auth.signInWithPassword({ email: res.email, password });
  if (signInError || !data.user || !(await openAccount(data.user, "member"))) redirect("/account/login");
  redirect(`/account/company?moved=${change.kind === "personal_email" ? "personal" : "work"}`);
}

export async function signInAccount(area: "member" | "vendor", _: FormState, formData: FormData): Promise<FormState> {
  if (!isServiceRoleConfigured()) return NOT_READY;
  if (!(await rateLimit("account-login", 10, 15 * 60))) return TRY_LATER;
  const email = emailSchema.safeParse(formData.get("email"));
  const password = String(formData.get("password") ?? "");
  if (!email.success || !password) return err("Enter your email and password.");
  if (!(await getRewardsConfig())) return NOT_READY;

  const supabase = await createSessionClient();
  // Members can use either of their addresses. Supabase only knows the main one.
  const owner = area === "member" ? await findMemberByEmail(email.data) : null;
  const login = owner && owner.email !== email.data ? await loginEmail(owner.id) : email.data;
  const { data, error } = await supabase.auth.signInWithPassword({ email: login ?? email.data, password });
  if (error || !data.user) return err("Incorrect email or password. If you haven't joined yet, create a free account first. If you joined but never chose a password, use “Send me a new link” below.");
  if (!(await openAccount(data.user, area))) {
    await supabase.auth.signOut();
    return err(area === "vendor" ? "This login doesn't have access to the vendor portal." : `This login can't open ${REWARDS.programme} right now.`);
  }
  redirect(area === "vendor" ? "/vendor-portal" : safeNext(formData.get("next")));
}

export async function signOutAccount(area: "member" | "vendor") {
  await (await createSessionClient()).auth.signOut({ scope: "local" });
  redirect(area === "vendor" ? "/vendor-portal/login" : "/account/login");
}
