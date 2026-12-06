import "server-only";
import { Resend } from "resend";

/**
 * Email sending through Resend (https://resend.com).
 *
 * If RESEND_API_KEY or EMAIL_FROM are missing, nothing is sent and the
 * function returns { ok: false, reason: "not_configured" }. Callers record this
 * honestly — the website never claims an email was sent when it was not.
 */
export type EmailResult =
  | { ok: true; id: string }
  | { ok: false; reason: "not_configured" | "no_recipient" | "failed"; error?: string };

export function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export function adminRecipients(): string[] {
  return (process.env.ADMIN_NOTIFICATION_EMAIL || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

let client: Resend | null = null;

export async function sendEmail(message: {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}): Promise<EmailResult> {
  if (!isEmailConfigured()) return { ok: false, reason: "not_configured" };
  const to = (Array.isArray(message.to) ? message.to : [message.to]).filter(Boolean);
  if (to.length === 0) return { ok: false, reason: "no_recipient" };

  try {
    client ??= new Resend(process.env.RESEND_API_KEY);
    const { data, error } = await client.emails.send({
      from: process.env.EMAIL_FROM!,
      to,
      subject: message.subject,
      html: message.html,
      text: message.text,
      replyTo: message.replyTo || process.env.EMAIL_REPLY_TO || undefined,
    });
    if (error || !data) {
      console.error("[email] send failed", error?.message);
      return { ok: false, reason: "failed", error: error?.message ?? "Unknown error" };
    }
    return { ok: true, id: data.id };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[email] send threw", msg);
    return { ok: false, reason: "failed", error: msg };
  }
}

export function describeEmailResult(result: EmailResult) {
  if (result.ok) return "sent";
  if (result.reason === "not_configured") return "not sent (email service not configured)";
  if (result.reason === "no_recipient") return "not sent (no recipient address)";
  return `failed (${result.error ?? "unknown error"})`;
}
