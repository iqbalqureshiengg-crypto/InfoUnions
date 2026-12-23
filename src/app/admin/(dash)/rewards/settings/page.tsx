import { AdminHeader, ConfigWarning, Panel } from "@/components/admin/AdminUI";
import { ActionForm, CheckboxField, CheckboxGroupField, SubmitButton, TextAreaField, TextField } from "@/components/forms/FormKit";
import { expirePoints, saveActivity, saveBadge, saveOption, saveProgramme, saveTerms } from "@/app/admin/actions/rewards";
import { requireAdminPage } from "@/lib/auth";
import { isEmailConfigured } from "@/lib/email/send";
import { BADGE_METRICS, PROFILE_FIELDS, REWARDS } from "@/lib/rewards/config";
import { isEncryptionConfigured } from "@/lib/rewards/crypto";
import { getRewardsConfig } from "@/lib/rewards/server";
import { draftTerms } from "@/lib/rewards/terms";
import { createSessionClient } from "@/lib/supabase/server";

export const metadata = { title: "Rules & settings" };

export default async function RewardSettings() {
  await requireAdminPage("rewards");
  const db = await createSessionClient();
  const [config, { data: badges }] = await Promise.all([getRewardsConfig(), db.from("reward_badges").select("*").order("sort_order")]);
  if (!config) return <><AdminHeader title="Rules & settings" /><ConfigWarning>The rewards tables aren&apos;t in the database yet. Run the two rewards migrations described in docs/REWARDS.md.</ConfigWarning></>;
  const s = config.settings;
  const num = (name: string, label: string, value: number | null, hint?: string, required = true) => <TextField key={name} name={name} type="number" min={0} label={label} required={required} defaultValue={value ?? ""} hint={hint} />;
  return (
    <>
      <AdminHeader title="Rules & settings" description="Every points value, limit and rule lives here. Changes apply to new activity; points already credited don't change. Each change is logged." />
      {!isEmailConfigured() && <ConfigWarning>Email isn&apos;t configured, so nobody can create an account yet. Set up Resend before you switch the programme on.</ConfigWarning>}
      <div className="space-y-6">
        <Panel title="Programme">
          <ActionForm action={saveProgramme} spamProtection={false} resetOnSuccess={false} className="space-y-6">
            <div className="grid gap-3 rounded-lg bg-paper p-4 sm:grid-cols-2">
              <CheckboxField name="programme_enabled" label={<><strong>Programme is on.</strong> Members earn points, and links appear on the website.</>} defaultChecked={s.programme_enabled} />
              <CheckboxField name="redemptions_open" label={<><strong>Redemptions are open.</strong> Leave this off until legal, tax and point value are settled.</>} defaultChecked={s.redemptions_open} />
              <CheckboxField name="leaderboard_enabled" label="Show the monthly leaderboard to members" defaultChecked={s.leaderboard_enabled} />
              <CheckboxField name="require_work_email" label="Only accept work email addresses" defaultChecked={s.require_work_email} />
              <CheckboxField name="referral_requires_profile" label="A referral counts only once the new member completes their profile" defaultChecked={s.referral_requires_profile} />
            </div>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {num("redemption_threshold", "Points needed to redeem", s.redemption_threshold)}
              {num("expiry_months", "Points expire after (months)", s.expiry_months, "Empty means points don't expire.", false)}
              {s.company_check_months !== undefined && num("company_check_months", "Ask members if they still work there after (months)", s.company_check_months, "Empty means they are never asked.", false)}
              {num("virtual_min_minutes", "Virtual events: minimum minutes", s.virtual_min_minutes, "Each event can set its own.")}
              {num("enquiry_min_profile_percent", "Enquiries: profile needed, %", s.enquiry_min_profile_percent)}
              {num("enquiry_duplicate_days", "Enquiries: days before the same vendor counts again", s.enquiry_duplicate_days)}
              {num("enquiry_review_days", "Enquiries: days before you can decide for a vendor", s.enquiry_review_days)}
              {num("meeting_repeat_days", "Meetings: days before the same vendor counts again", s.meeting_repeat_days)}
              {num("search_repeat_hours", "Searches: hours before the same company counts again", s.search_repeat_hours)}
              {num("search_min_seconds", "Searches: seconds between searches", s.search_min_seconds)}
            </div>
            <CheckboxGroupField name="profile_fields" label="A profile is complete when these are filled in" required columns={3} options={PROFILE_FIELDS.map((f) => ({ value: f.key, label: f.label }))} defaultValues={s.profile_fields} />
            <div className="grid gap-5 sm:grid-cols-2">
              <TextAreaField name="conversion_note" label="Note beside any rupee value" required rows={2} defaultValue={s.conversion_note} />
              <TextAreaField name="processing_note" label="Note about processing times" required rows={2} defaultValue={s.processing_note} />
            </div>
            <SubmitButton variant="dark" pendingLabel="Saving…">Save settings</SubmitButton>
          </ActionForm>
        </Panel>

        <Panel title="Points for each activity">
          <ul className="divide-y divide-line">
            {config.activities.map((a) => (
              <li key={a.key} className="py-4 first:pt-0 last:pb-0">
                <ActionForm action={saveActivity.bind(null, a.key)} spamProtection={false} resetOnSuccess={false}>
                  <div className="grid items-end gap-3 sm:grid-cols-3 xl:grid-cols-[minmax(0,1fr)_7rem_10rem_10rem_4rem_auto]">
                    <p className="self-center text-sm font-semibold sm:col-span-3 xl:col-span-1">{a.label}</p>
                    <TextField name="points" type="number" min={1} label="Points" required defaultValue={a.points} />
                    <TextField name="daily_limit" type="number" min={1} label={<>Daily limit<span className="sr-only"> for {a.label}</span></>} defaultValue={a.daily_limit ?? ""} />
                    <TextField name="monthly_limit" type="number" min={1} label="Monthly limit" defaultValue={a.monthly_limit ?? ""} />
                    <CheckboxField name="enabled" label="On" defaultChecked={a.enabled} className="pb-2.5" />
                    <SubmitButton variant="dark" pendingLabel="…" className="px-4! py-2.5!">Save</SubmitButton>
                  </div>
                </ActionForm>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Redemption options">
          <div id="options" className="scroll-mt-24">
            <ConfigWarning>The value of a point is a placeholder. Before you mark a rate as final, please get advice on cash-equivalent rewards, tax on gifts and prizes, accounting for outstanding points, and Indian law.</ConfigWarning>
            <div className="grid gap-6 xl:grid-cols-3">
              {config.options.map((o) => (
                <ActionForm key={o.key} action={saveOption.bind(null, o.key)} spamProtection={false} resetOnSuccess={false} className="space-y-4 rounded-lg border border-line p-4">
                  <TextField name="label" label="Name" required defaultValue={o.label} />
                  <TextAreaField name="description" label="Description" rows={2} defaultValue={o.description} />
                  {o.key === "physical_gift" ? <><input type="hidden" name="rupees_per_point" value={o.rupees_per_point} /><p className="text-xs text-muted">Each gift has its own points price. Marking this as final only confirms that gifts can be approved.</p></> : <TextField name="rupees_per_point" type="number" step="0.0001" min={0} label="Rupees for one point" required defaultValue={o.rupees_per_point} />}
                  <div className="grid grid-cols-2 gap-3">{num("min_points", "Minimum", o.min_points)}{num("points_step", "In steps of", o.points_step)}</div>
                  <CheckboxField name="rate_is_final" label="Approved as final. Requests can be approved." defaultChecked={o.rate_is_final} />
                  <CheckboxField name="enabled" label="Offer this option" defaultChecked={o.enabled} />
                  {o.key === "bank_transfer" && !isEncryptionConfigured() && <p className="text-xs text-brand">Hidden from members until REWARDS_ENCRYPTION_KEY is set on the server.</p>}
                  <SubmitButton variant="dark" pendingLabel="Saving…">Save</SubmitButton>
                </ActionForm>
              ))}
            </div>
          </div>
        </Panel>

        <Panel title="Badges">
          <ul className="grid gap-4 md:grid-cols-2">
            {badges?.map((b) => (
              <li key={b.key} className="rounded-lg border border-line p-4">
                <details><summary className="cursor-pointer text-sm"><strong>{b.name}</strong> <span className="text-muted">at {b.threshold.toLocaleString("en-IN")} {BADGE_METRICS[b.metric]}{!b.enabled && ", off"}</span></summary>
                  <ActionForm action={saveBadge.bind(null, b.key)} spamProtection={false} resetOnSuccess={false} className="mt-4 space-y-3">
                    <TextField name="name" label="Name" required defaultValue={b.name} /><TextField name="description" label="Description" defaultValue={b.description} />
                    <TextField name="threshold" type="number" min={1} label={`Number of ${BADGE_METRICS[b.metric]}`} required defaultValue={b.threshold} />
                    <CheckboxField name="enabled" label="On" defaultChecked={b.enabled} /><SubmitButton variant="dark" className="px-4! py-2!">Save</SubmitButton>
                  </ActionForm>
                </details>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Programme terms">
          <p className="mb-4 text-sm text-muted">{s.terms_markdown ? "Members see the text below." : `Members see a draft that fills in your current rules, marked as a draft. Copy it from below, have it reviewed, then save the final text here.`} <a href="/rewards/terms" target="_blank" className="font-semibold text-brand">Open the page</a></p>
          <ActionForm action={saveTerms} spamProtection={false} resetOnSuccess={false} className="space-y-4">
            <TextAreaField name="terms_markdown" label={`${REWARDS.programme} terms`} rows={12} defaultValue={s.terms_markdown ?? ""} hint="Use ## for headings and - for lists. Leave empty to show the draft." />
            <SubmitButton variant="dark" pendingLabel="Saving…">Save terms</SubmitButton>
          </ActionForm>
          {!s.terms_markdown && <details className="mt-5"><summary className="cursor-pointer text-sm font-semibold text-brand">Show the draft text</summary><pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap rounded-lg bg-paper p-4 text-xs leading-5">{draftTerms(config)}</pre></details>}
        </Panel>

        {s.expiry_months && (
          <Panel title="Expire old points">
            <p className="mb-4 text-sm text-muted">Points don&apos;t expire on their own. Run this, for example once a month, to expire points older than {s.expiry_months} months. Running it twice on the same day has no further effect. Tell members before you use it for the first time.</p>
            <ActionForm action={expirePoints} spamProtection={false} className="space-y-4"><CheckboxField name="confirm" label="I understand this removes points from members' balances." /><SubmitButton variant="dark" pendingLabel="Expiring…">Expire old points</SubmitButton></ActionForm>
          </Panel>
        )}
      </div>
    </>
  );
}
