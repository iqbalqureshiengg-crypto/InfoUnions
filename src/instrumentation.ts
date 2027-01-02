/**
 * Runs once when the website's server starts. It checks a few times a day whether
 * any member is due for the "do you still work there?" email, should be reminded
 * to add a personal email address, or has waited a
 * week for a vendor to answer their meeting request, so no separate
 * scheduled job has to be set up at the hosting company.
 */
const HOURS = 6;

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") return;
  const { sendCompanyChecks, sendPersonalEmailReminders } = await import("@/lib/membership");
  const { sendWaitingMeetingEmails } = await import("@/lib/waiting-meetings");
  const run = () => {
    sendCompanyChecks().catch((e) => console.error("[membership] company checks failed", e));
    sendPersonalEmailReminders().catch((e) => console.error("[membership] personal email reminders failed", e));
    sendWaitingMeetingEmails().catch((e) => console.error("[meetings] waiting emails failed", e));
  };
  setTimeout(run, 60_000).unref();
  setInterval(run, HOURS * 3600_000).unref();
}
