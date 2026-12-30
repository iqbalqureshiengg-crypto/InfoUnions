import "server-only";
import { siteUrl } from "@/lib/env";
import { isEmailConfigured, sendEmail } from "@/lib/email/send";
import { accountNotice } from "@/lib/email/templates";
import { callRewards } from "@/lib/rewards/server";
import { createServiceClient, isServiceRoleConfigured } from "@/lib/supabase/service";

/**
 * Emails members whose meeting request has had no answer for a week. The database
 * marks each request as it hands it out, so running this often never sends twice.
 */
export async function sendWaitingMeetingEmails(): Promise<number> {
  if (!isServiceRoleConfigured() || !isEmailConfigured()) return 0;
  const res = await callRewards("rewards_claim_waiting_meetings", { p_limit: 50 });
  if (!res.ok) return 0;
  let count = 0;
  for (const m of res.data) {
    const others = (m.suggestions ?? []) as Array<{ name: string; slug: string; about: string | null }>;
    const sent = await sendEmail({
      to: m.send_to,
      ...accountNotice({
        subject: `No date yet for your meeting with ${m.vendor}`,
        heading: `${m.vendor} hasn't set a date yet`,
        intro: `Hello ${m.full_name}, you asked to meet ${m.vendor} a week ago and they haven't confirmed a time. ${others.length ? "Your request stays open. These providers work in the same field, if you'd like to talk to someone else:" : "Your request stays open. If you'd like to talk to someone else, you can see other providers in the same field on our marketplace."}`,
        rows: [["Your request", `${m.topic} (${m.reference})`], ...others.map((o): [string, string] => [o.name, [o.about, `${siteUrl}/marketplace/vendors/${o.slug}`].filter(Boolean).join("\n")])],
        cta: { label: "See other providers", href: `${siteUrl}/marketplace/search${m.category_slug ? `?category=${m.category_slug}` : ""}` },
        footnote: `Don't need this meeting any more? Cancel it in your account: ${siteUrl}/account/meetings`,
      }),
    });
    if (sent.ok) count++;
    // Not sent: clear the mark so the next run tries again.
    else await createServiceClient().from("vendor_meetings").update({ waiting_email_at: null }).eq("id", m.id);
  }
  return count;
}
