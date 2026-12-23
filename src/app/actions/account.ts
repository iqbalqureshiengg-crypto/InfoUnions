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
import { siteUrl } from "@/lib/env";
import { isEmailConfigured, sendEmail } from "@/lib/email/send";
import { accountNotice } from "@/lib/email/templates";
import { safeNext } from "@/lib/member-auth";
import { REWARDS } from "@/lib/rewards/config";
import { callRewards, getRewardsConfig } from "@/lib/rewards/server";
import { looksLikeSpam, rateLimit } from "@/lib/security";
import { createSessionClient } from "@/lib/supabase/server";
import { createServiceClient, isServiceRoleConfigured } from "@/lib/supabase/service";
import { email as emailSchema, fieldErrors, formToObject, isWorkEmail, memberRegistrationSchema, newPassword } from "@/lib/validation";
import { BRAND } from "@/lib/constants";
import type { FormState } from "@/lib/types";

const err = (message: string): FormState => ({ status: "error", message });
const TRY_LATER = err("Too many attempts. Please wait a while and try again.");
const NOT_READY = err("Accounts aren't available yet. (Website owner: the database, the rewards migrations and the email service must all be set up. See docs/REWARDS.md.)");

const linkTo = (type: "signup" | "recovery" | "invite", token: string, next = "") =>
  `${siteUrl}/account/set-password?type=${type}&token=${encodeURIComponent(token)}${next && `&next=${encodeURIComponent(next)}`}`;

/** Used only to spot several accounts created from one place. The address itself is never stored. */
async function ipHash() {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip");
  return ip ? createHash("sha256").update(`${process.env.RATE_LIMIT_SALT || "infounions"}:member:${ip}`).digest("hex").slice(0, 32) : null;
}

export async function registerMember(_: FormState, formData: FormData): Promise<FormState> {
  const config = await getRewardsConfig();
  if (!config || !isServiceRoleConfigured() || !isEmailConfigured()) return NOT_READY;
  if (looksLikeSpam(formData)) return err("We couldn't submit this form. Please wait a moment and try again.");
  if (!(await rateLimit("member-register", 6, 60 * 60))) return TRY_LATER;

  const parsed = memberRegistrationSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { status: "error", message: "Please correct the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  const input = parsed.data;
  if (config.settings.require_work_email && !isWorkEmail(input.email)) {
    return { status: "error", fieldErrors: { email: "Please use your official work email (not a personal address)." } };
  }

  // Where to go once the account is ready, for example the quiz that brought them here.
  const next = safeNext(formData.get("next"), "");
  const db = createServiceClient();
  // The answer is the same whether or not the address already has an account.
  const done: FormState = { status: "success", message: "Check your inbox.", data: { email: input.email } };

  const link = await db.auth.admin.generateLink({
    type: "signup",
    email: input.email,
    password: randomBytes(32).toString("base64url"),
    options: { data: { full_name: input.fullName } },
  });
  if (link.error || !link.data.user) {
    if (link.error?.code === "email_exists" || /already/i.test(link.error?.message ?? "")) {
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
    signup_ip_hash: await ipHash(),
    terms_accepted_at: new Date().toISOString(),
  });
  if (error) {
    console.error("[register] could not save member", error.message);
    return err("Something went wrong on our side. Please try again in a few minutes.");
  }
  await recordConsent({ purpose: "account", email: input.email, notice: CONSENT.account(REWARDS.programme), source: "sign_up", memberId: userId });
  // If this can't be saved the member counts as "not asked" and sees the question in their account.
  await setMarketingConsent(userId, input.marketing, "sign_up");
  // Someone who deleted an account and came back isn't a new referral.
  const { count: returning } = input.referralCode
    ? await db.from("members").select("id", { count: "exact", head: true }).eq("deleted_email_hash", deletedEmailHash(input.email))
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
      intro: `Hello ${input.fullName}, welcome to ${BRAND.name}. Confirm this is your email address and choose a password to finish creating your account.`,
      cta: { label: "Confirm and choose a password", href: linkTo("signup", link.data.properties.hashed_token, next) },
      footnote: "This link can be used once and expires soon. If you didn't register, you can ignore this email.",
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
    db.from("members").select("id").eq("email", parsed.data).maybeSingle(),
    db.from("vendor_users").select("user_id").eq("email", parsed.data).limit(1).maybeSingle(),
  ]);
  if (member || vendor) {
    const link = await db.auth.admin.generateLink({ type: "recovery", email: parsed.data });
    if (link.data?.properties) {
      await sendEmail({
        to: parsed.data,
        ...accountNotice({
          subject: `Reset your ${BRAND.name} password`,
          heading: "Choose a new password",
          intro: "Use the button below to choose a new password for your account.",
          cta: { label: "Choose a new password", href: linkTo("recovery", link.data.properties.hashed_token) },
          footnote: "This link can be used once and expires soon. If you didn't ask for it, you can ignore this email and your password stays the same.",
        }),
      });
    }
  }
  return { status: "success", message: "If that address has an account, a link to choose a new password is on its way." };
}

/** Where a signed-in person belongs. Creates the member profile when an existing login joins the community. */
async function openAccount(user: User, wanted: "member" | "vendor"): Promise<"member" | "vendor" | null> {
  const db = createServiceClient();
  const [{ data: member }, { data: vendor }] = await Promise.all([
    db.from("members").select("id, email_verified_at, status").eq("id", user.id).maybeSingle(),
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
    await db.from("members").update({ email_verified_at: new Date().toISOString() }).eq("id", user.id);
  }
  await callRewards("rewards_sync_member", { p_member: user.id });
  return "member";
}

export async function setPassword(_: FormState, formData: FormData): Promise<FormState> {
  if (!isServiceRoleConfigured()) return NOT_READY;
  if (!(await rateLimit("set-password", 15, 60 * 60))) return TRY_LATER;
  const type = String(formData.get("type") ?? "");
  const token = String(formData.get("token") ?? "");
  if (!["signup", "recovery", "invite"].includes(type) || !token) return err("This link isn't complete. Please open it again from the email.");
  const password = newPassword.safeParse(formData.get("password"));
  if (!password.success) return { status: "error", fieldErrors: { password: password.error.issues[0].message } };
  if (password.data !== formData.get("passwordConfirm")) return { status: "error", fieldErrors: { passwordConfirm: "The passwords don't match." } };

  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.verifyOtp({ type: type as "signup" | "recovery" | "invite", token_hash: token });
  if (error || !data.user) return err("This link has expired or was already used. Request a new one from “Forgot password”, or register again.");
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

export async function signInAccount(area: "member" | "vendor", _: FormState, formData: FormData): Promise<FormState> {
  if (!isServiceRoleConfigured()) return NOT_READY;
  if (!(await rateLimit("account-login", 10, 15 * 60))) return TRY_LATER;
  const email = emailSchema.safeParse(formData.get("email"));
  const password = String(formData.get("password") ?? "");
  if (!email.success || !password) return err("Enter your email and password.");
  if (!(await getRewardsConfig())) return NOT_READY;

  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.data, password });
  if (error || !data.user) return err("Incorrect email or password. New here? Confirm your email first using the link we sent you.");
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
