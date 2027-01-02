import "server-only";
/**
 * Keeps an account attached to the person rather than to their employer:
 * second (personal) address, confirming new addresses, moving to a new company,
 * and asking now and then whether the company is still right.
 *
 * The rules live in the members_* database functions. This file handles what a
 * database can't: links, emails and the Supabase login itself.
 */
import { createHash, randomBytes } from "node:crypto";
import { BRAND } from "@/lib/constants";
import { siteUrl } from "@/lib/env";
import { adminRecipients, isEmailConfigured, sendEmail } from "@/lib/email/send";
import { accountNotice, adminGenericAlert } from "@/lib/email/templates";
import type { Member } from "@/lib/rewards/config";
import { callRewards } from "@/lib/rewards/server";
import { createServiceClient, isServiceRoleConfigured } from "@/lib/supabase/service";
import { isWorkEmail } from "@/lib/utils";
import type { Database } from "@/lib/supabase/database.types";

export type ChangeRequest = Database["public"]["Tables"]["member_change_requests"]["Row"];
const LINK_HOURS = 48;

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
const newLink = () => {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token), expires: new Date(Date.now() + LINK_HOURS * 3600_000).toISOString() };
};

/** The member an address belongs to today, whether it is their main or their personal one. */
export async function findMemberByEmail(email: string): Promise<Member | null> {
  const db = createServiceClient();
  const { data } = await db.from("members").select("*").eq("email", email).maybeSingle();
  if (data) return data;
  // Before the migration this column doesn't exist; the query then returns nothing.
  return (await db.from("members").select("*").eq("personal_email", email).maybeSingle()).data;
}

/** The address Supabase knows the login by. */
export async function loginEmail(memberId: string) {
  return (await createServiceClient().auth.admin.getUserById(memberId)).data.user?.email ?? null;
}

/** Where password links and security notices go. A personal address wins, because an employer can open the other one. */
export const securityAddress = (m: Pick<Member, "email" | "personal_email">) => m.personal_email ?? m.email;

export async function openChanges(memberId: string) {
  const { data } = await createServiceClient().from("member_change_requests").select("*").eq("member_id", memberId).in("status", ["waiting", "review"]);
  return data ?? [];
}

async function sendConfirmLink(to: string, member: Member, kind: "personal_email" | "work_email", token: string) {
  const personal = kind === "personal_email";
  return sendEmail({
    to,
    ...accountNotice({
      subject: `Confirm this email address for ${BRAND.name}`,
      heading: "Confirm your email address",
      intro: `Hello ${member.full_name}, confirm that this is your ${personal ? "email address, so you can keep your account when you change jobs" : "official email address, and we'll move your account to your new company"}. You'll be asked to sign in first.`,
      cta: { label: "Confirm this address", href: `${siteUrl}/account/confirm-email?token=${encodeURIComponent(token)}` },
      footnote: `This link works once, for ${LINK_HOURS} hours. If you didn't ask for it, you can ignore this email and nothing changes.`,
    }),
  });
}

/** Sent when the team moves the account of someone who can't open their old inbox any more. */
async function sendMoveLink(to: string, member: Member, token: string) {
  return sendEmail({
    to,
    ...accountNotice({
      subject: `Get back into your ${BRAND.name} account`,
      heading: "Get back into your account",
      intro: `Hello ${member.full_name}, our team is moving your account to this email address. Choose a new password to finish. Your points, badges and history stay as they are.`,
      cta: { label: "Choose a new password", href: `${siteUrl}/account/set-password?type=move&token=${encodeURIComponent(token)}` },
      footnote: `This link works once, for ${LINK_HOURS} hours. If you didn't ask for it, you can ignore this email and nothing changes.`,
    }),
  });
}

type EmailChange = { kind: "personal_email" | "work_email"; email: string; company?: string; designation?: string };
/**
 * A link from the team opens without signing in, so it must never be mixed up
 * with the ordinary one, which a mistyped address could receive. The stored hash
 * is made differently, and covers the id of the staff member who sent it.
 */
const hashTeamToken = (token: string) => hashToken(`team:${token}`);

/** Saves the request and emails the link. Nothing on the account changes until the link is used. */
export async function requestEmailChange(member: Member, c: EmailChange, staff?: { id: string; note: string }): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!isEmailConfigured()) return { ok: false, message: "We can't send emails right now, so this can't be changed. Please try again later." };
  const link = newLink();
  const token = staff ? `${staff.id}.${link.token}` : link.token;
  const res = await callRewards("members_request_change", {
    p_member: member.id, p_kind: c.kind, p_email: c.email, p_company: c.company ?? null, p_designation: c.designation ?? null,
    p_linkedin: null, p_note: staff?.note ?? null, p_token_hash: staff ? hashTeamToken(token) : link.hash, p_expires: link.expires,
  });
  if (!res.ok) return res;
  const sent = await (staff ? sendMoveLink(c.email, member, token) : sendConfirmLink(c.email, member, c.kind, token));
  return sent.ok ? { ok: true } : { ok: false, message: "We couldn't send the confirmation email. Please try again in a few minutes." };
}

/** The personal address given at sign-up is emailed only once the person has proved who they are. */
export async function sendSignupPersonalLink(member: Member) {
  const change = (await openChanges(member.id)).find((c) => c.kind === "personal_email" && !c.token_hash);
  if (change?.email) await requestEmailChange(member, { kind: "personal_email", email: change.email });
}

/** The open request a link belongs to, if it is this member's and still valid. */
export async function changeForToken(member: Member, token: string): Promise<ChangeRequest | null> {
  if (!token) return null;
  const { data } = await createServiceClient().from("member_change_requests").select("*")
    .eq("token_hash", hashToken(token)).eq("member_id", member.id).eq("status", "waiting").gt("expires_at", new Date().toISOString()).maybeSingle();
  return data;
}

/** The open move a link from the team belongs to, or null if it is wrong, old or already used. */
export async function teamMove(token: string) {
  if (!/^[0-9a-f-]{36}\./.test(token)) return null;
  const { data } = await createServiceClient().from("member_change_requests").select("*, member:members(*)")
    .eq("token_hash", hashTeamToken(token)).eq("status", "waiting").gt("expires_at", new Date().toISOString()).maybeSingle();
  if (!data?.member || data.member.status !== "active") return null;
  const { member, ...change } = data;
  return { member, change, staff: { id: token.slice(0, 36), note: change.note ?? "" } };
}

/** Warns the addresses we already know, in case the person who contacted the team isn't the member. */
export async function sendMoveWarning(member: Member) {
  const to = [...new Set([member.email, member.personal_email])].filter((v): v is string => Boolean(v));
  return Promise.all(to.map((address) => sendEmail({
    to: address,
    ...accountNotice({
      subject: `Is this you? Your ${BRAND.name} account is being moved`,
      heading: "Your account is being moved to another email address",
      intro: `Hello ${member.full_name}, we were told that you can't open this inbox any more and want to use a different email address for your account.`,
      footnote: "If this wasn't you, please reply to this email straight away.",
    }),
  })));
}

const TAKEN = "This address already belongs to another account. If both are yours, please contact us and we'll help.";

/**
 * Carries out a confirmed or approved change: the login first, then the profile
 * in one database step. If the second part fails the login is put back.
 */
export async function applyChange(member: Member, change: ChangeRequest, staff?: { id: string; note: string }): Promise<{ ok: true; email: string } | { ok: false; message: string }> {
  const db = createServiceClient();
  const auth = db.auth.admin;
  if (change.email) {
    const other = await findMemberByEmail(change.email);
    if (other && other.id !== member.id) {
      if (other.email_verified_at || other.email !== change.email) return { ok: false, message: TAKEN };
      // Somebody typed this address into a form but never confirmed it. The person holding the link has.
      const [{ data: team }, { data: vendor }] = await Promise.all([
        db.from("admin_users").select("id").eq("id", other.id).maybeSingle(),
        db.from("vendor_users").select("user_id").eq("user_id", other.id).maybeSingle(),
      ]);
      const { error } = team || vendor ? { error: true } : await auth.deleteUser(other.id);
      if (error) return { ok: false, message: TAKEN };
    }
  }
  const handApproved = Boolean(member.approved_at);
  const main = change.kind === "manual" ? (member.personal_email ?? member.email) : change.kind === "work_email" || handApproved ? change.email! : member.email;
  const before = await loginEmail(member.id);
  if (!before) return { ok: false, message: "Something went wrong on our side. Please try again in a few minutes." };
  if (main !== before) {
    const { error } = await auth.updateUserById(member.id, { email: main, email_confirm: true });
    if (error) {
      console.error("[membership] login not moved", error.message);
      return { ok: false, message: error.code === "email_exists" ? TAKEN : "Something went wrong on our side. Please try again in a few minutes." };
    }
  }
  const res = await callRewards("members_apply_change", { p_change: change.id, p_actor: staff?.id ?? null, p_note: staff?.note ?? null });
  if (!res.ok) {
    if (main !== before) {
      const { error } = await auth.updateUserById(member.id, { email: before, email_confirm: true });
      if (error) console.error("[membership] login could not be put back", error.message);
    }
    return res;
  }
  return { ok: true, email: res.data };
}

/** Tells the person about a change at an address that was theirs before it, so a stranger can't do it quietly. */
export async function sendChangeNotice(before: Member, change: ChangeRequest) {
  const personal = change.kind === "personal_email";
  const to = [...new Set(personal ? [before.email, before.personal_email] : [securityAddress(before)])].filter((v): v is string => Boolean(v));
  return Promise.all(to.map((address) => sendEmail({
    to: address,
    ...accountNotice({
      subject: `Your ${BRAND.name} account was changed`,
      heading: personal ? "A personal email address was added" : "Your account was moved to a new company",
      // Says nothing about the new address or employer: a former employer may be able to read this.
      intro: `Hello ${before.full_name}, ${personal ? "a personal email address was confirmed on your account. It can be used to sign in and receives password links" : "your account now uses a different email address. Your points, badges and history are unchanged"}.`,
      footnote: "If this wasn't you, please reply to this email straight away.",
    }),
  })));
}

/** A person without an official address has confirmed their email and is ready for the team to look at. */
export async function tellTeamAboutAccessRequest(member: Member) {
  await sendEmail({
    to: adminRecipients(),
    ...adminGenericAlert({
      title: `Access request: ${member.full_name}`,
      intro: "They can't share an official email address, so please check their LinkedIn profile and approve or decline.",
      rows: [["Name", member.full_name], ["Designation", member.designation], ["Company", member.company], ["LinkedIn", member.linkedin_url]],
      adminUrl: `${siteUrl}/admin/rewards/members/${member.id}`,
    }),
  });
}

/** True when it is time to ask whether the member still works at the same company. */
export function companyCheckDue(member: Member, months: number | null | undefined) {
  if (!months || !member.company || !member.company_confirmed_at) return false;
  const due = new Date(member.company_confirmed_at);
  due.setMonth(due.getMonth() + months);
  return due.getTime() < Date.now();
}

/**
 * Emails members who are due for the question. The database marks each member as
 * it hands them out, so running this often, or on two servers, never sends twice.
 */
export async function sendCompanyChecks(): Promise<number> {
  if (!isServiceRoleConfigured() || !isEmailConfigured()) return 0;
  const res = await callRewards("members_claim_company_checks", { p_limit: 50 });
  if (!res.ok) return 0;
  let count = 0;
  for (const m of res.data) {
    const sent = await sendEmail({
      to: m.send_to,
      ...accountNotice({
        subject: `Do you still work at ${m.company}?`,
        heading: `Do you still work at ${m.company}?`,
        intro: `Hello ${m.full_name}, we check now and then so that your ${BRAND.name} account stays right. If you've moved, update your company and keep your points, badges and history.`,
        cta: { label: "Confirm or update", href: `${siteUrl}/account/company` },
        footnote: "Changing jobs soon? Add a personal email address to your account while you can still open your office inbox.",
      }),
    });
    if (sent.ok) count++;
    // Not sent: clear the mark so the next run tries again.
    else await createServiceClient().from("members").update({ company_check_sent_at: null }).eq("id", m.id);
  }
  return count;
}

/** Logins that are also used for the team or vendor area can't have a second address. */
export async function usedByTeamOrVendor(ids: string[]) {
  const db = createServiceClient();
  const [{ data: team }, { data: vendors }] = await Promise.all([db.from("admin_users").select("id").in("id", ids), db.from("vendor_users").select("user_id").in("user_id", ids)]);
  return new Set([...(team ?? []).map((t) => t.id), ...(vendors ?? []).map((v) => v.user_id)]);
}

/** Null when there is nothing to ask. Otherwise the address that is waiting to be confirmed, if any. */
export async function personalEmailMissing(member: Member): Promise<{ waitingFor: string | null } | null> {
  if (member.status !== "active" || !member.company_confirmed_at || member.personal_email || member.approved_at || !isWorkEmail(member.email)) return null;
  const [open, others] = await Promise.all([openChanges(member.id), usedByTeamOrVendor([member.id])]);
  return others.size ? null : { waitingFor: open.find((c) => c.kind === "personal_email")?.email ?? null };
}

export const REMINDER = { log: "personal_email_reminder", firstAfterDays: 3, againAfterDays: 30, most: 3, perRun: 50 };

/**
 * Asks members who have only an official address to add a personal one, while they
 * can still open that inbox. The activity log remembers who was asked and when.
 * Runs only when an administrator presses the button. Never start it by itself
 * with the server: a pull request preview may run with the live settings.
 */
export async function sendPersonalEmailReminders(staffId: string): Promise<number> {
  if (!isServiceRoleConfigured() || !isEmailConfigured()) return 0;
  const db = createServiceClient();
  const ago = (days: number) => new Date(Date.now() - days * 86400_000).toISOString();
  let count = 0;
  for (let from = 0; count < REMINDER.perRun; from += 100) {
    const { data: page } = await db.from("members").select("id, full_name, email")
      .eq("status", "active").is("personal_email", null).is("approved_at", null).not("email_verified_at", "is", null).lt("created_at", ago(REMINDER.firstAfterDays))
      .order("created_at").order("id").range(from, from + 99);
    if (!page?.length) break;
    const { data: logs, error: unreadable } = await db.from("reward_audit_logs").select("member_id, created_at").eq("action", REMINDER.log).in("member_id", page.map((m) => m.id));
    if (unreadable) return count;
    const due = page.filter((m) => {
      if (!isWorkEmail(m.email)) return false; // they already sign in with a personal address
      const mine = logs.filter((l) => l.member_id === m.id);
      return mine.length < REMINDER.most && !mine.some((l) => Date.parse(l.created_at) > Date.now() - REMINDER.againAfterDays * 86400_000);
    });
    const skip = due.length ? await usedByTeamOrVendor(due.map((m) => m.id)) : new Set<string>();
    for (const m of due.filter((d) => !skip.has(d.id)).slice(0, REMINDER.perRun - count)) {
      // Written first, and the log can't be changed: a problem here must never lead to the same email twice.
      const { error } = await db.from("reward_audit_logs").insert({ actor_id: staffId, actor_type: "staff", action: REMINDER.log, entity_type: "members", entity_id: m.id, member_id: m.id });
      if (error) return count;
      const sent = await sendEmail({
        to: m.email,
        ...accountNotice({
          subject: `Add a personal email to your ${BRAND.name} account`,
          heading: "Keep your account when you change jobs",
          intro: `Hello ${m.full_name}, you sign in with your official email address. If you leave your company, you won't be able to open links we send there. Add a personal email address now, and your account, points and history stay with you.`,
          cta: { label: "Add a personal email", href: `${siteUrl}/account/company#personal` },
          footnote: "We use it to sign you in and for messages about your account. We don't send offers to it or give it to vendors.",
        }),
      });
      if (!sent.ok) return count; // the email service has a problem, so leave the others for the next run
      count++;
    }
  }
  return count;
}
