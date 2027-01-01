import Link from "next/link";
import { Card, PageTitle, Progress } from "@/components/account/AccountUI";
import { ActionForm, SelectField, SubmitButton, TextField } from "@/components/forms/FormKit";
import { ConsentText } from "@/components/forms/ConsentFields";
import { CONSENT } from "@/lib/consent";
import { saveProfile } from "@/app/actions/member";
import { requireMember } from "@/lib/member-auth";
import { COMPANY_SIZES, GENDERS, INDUSTRIES, MEMBER_ROLES, points, PROFILE_FIELDS, type ProfileField } from "@/lib/rewards/config";
import { getProfilePercent } from "@/lib/rewards/member-data";
import { getRewardsConfig } from "@/lib/rewards/server";

export const metadata = { title: "Profile" };
const opts = (list: readonly string[]) => list.map((v) => ({ value: v, label: v }));

export default async function Profile() {
  const member = await requireMember();
  const movable = Boolean(member.company_confirmed_at); // false until the job-change migration has been run
  const [config, percent] = await Promise.all([getRewardsConfig(), getProfilePercent(member.id)]);
  const required = (config?.settings.profile_fields ?? []) as ProfileField[];
  const missing = PROFILE_FIELDS.filter((f) => required.includes(f.key) && !member[f.key]?.trim());
  const activity = config?.activities.find((a) => a.key === "profile_completion");
  return (
    <div className="space-y-6">
      <PageTitle title="Profile" description="These details help vendors and our team recognise you. They are never shown publicly unless you choose to on the leaderboard." />
      <Card>
        <div className="mb-2 flex justify-between text-sm"><span className="font-semibold">Profile completion</span><span className="font-semibold tabular-nums">{percent}%</span></div>
        <Progress percent={percent} label="Profile completion" />
        <p className="mt-3 text-sm text-muted">{missing.length ? `Still needed: ${missing.map((m) => m.label.toLowerCase()).join(", ")}.${activity?.enabled ? ` Completing it earns ${points(activity.points)} points, once.` : ""}` : "Your profile is complete."}</p>
      </Card>
      <ActionForm action={saveProfile} spamProtection={false} resetOnSuccess={false} className="space-y-6">
        <Card title="Your details">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField name="fullName" label="Full name" required defaultValue={member.full_name} autoComplete="name" />
            <TextField name="email" label="Email" required defaultValue={member.email} disabled hint={movable ? <>Change it under <Link href="/account/company" className="font-medium text-brand underline">Company &amp; email</Link>.</> : "Contact us to change your email."} />
            <TextField name="phone" type="tel" label="Phone number" defaultValue={member.phone ?? ""} autoComplete="tel" placeholder="+91" />
            <TextField name="company" label="Company" defaultValue={member.company ?? ""} autoComplete="organization" disabled={movable && Boolean(member.company)} hint={movable && member.company ? <>Moved? <Link href="/account/company" className="font-medium text-brand underline">Change your company</Link>.</> : undefined} />
            <TextField name="designation" label="Designation" defaultValue={member.designation ?? ""} autoComplete="organization-title" />
            <SelectField name="leadershipRole" label="Role" defaultValue={member.leadership_role ?? ""} options={opts(MEMBER_ROLES)} />
            <SelectField name="industry" label="Industry" defaultValue={member.industry ?? ""} options={opts(INDUSTRIES)} />
            {/* undefined = the plans migration hasn't been run yet */}
            {member.company_size !== undefined && <SelectField name="companySize" label="People in your company" defaultValue={String(member.company_size ?? "")} options={[...COMPANY_SIZES]} />}
            <TextField name="city" label="City" defaultValue={member.city ?? ""} autoComplete="address-level2" />
            {/* undefined = the gender migration hasn't been run yet */}
            {member.gender !== undefined && <SelectField name="gender" label="Gender" defaultValue={member.gender ?? ""} placeholder="Prefer not to say" options={[...GENDERS]} hint={<ConsentText linkClassName="underline">{CONSENT.gender}</ConsentText>} />}
            <TextField name="linkedinUrl" label="LinkedIn profile" defaultValue={member.linkedin_url ?? ""} placeholder="https://linkedin.com/in/your-name" className="sm:col-span-2" />
          </div>
        </Card>
        <Card title="Leaderboard privacy" id="privacy">
          <fieldset>
            <legend className="sr-only">Leaderboard privacy</legend>
            <div className="space-y-2">
              {[["named", "Show my name, designation and company"], ["anonymous", "List me without my name or company"], ["hidden", "Don't list me at all"]].map(([v, l]) => (
                <label key={v} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-line px-4 text-sm has-[:checked]:border-ink has-[:checked]:bg-paper">
                  <input type="radio" name="leaderboardVisibility" value={v} defaultChecked={member.leaderboard_visibility === v} className="h-4 w-4 accent-[#C61000]" /> {l}
                </label>
              ))}
            </div>
          </fieldset>
          <p className="mt-3 text-xs text-muted">The same choice applies when quiz winners are announced to other members.</p>
        </Card>
        <SubmitButton pendingLabel="Saving…">Save profile</SubmitButton>
      </ActionForm>
    </div>
  );
}
