import { redirect } from "next/navigation";
import { Card, PageTitle, Status } from "@/components/account/AccountUI";
import { ChangeCompanyForm, ConfirmCompanyForm, PersonalEmailForm, ResendPersonalLink } from "@/components/account/CompanyForms";
import { Notice } from "@/components/ui/EmptyState";
import { requireMember } from "@/lib/member-auth";
import { companyCheckDue, openChanges } from "@/lib/membership";
import { verifiedBy } from "@/lib/rewards/config";
import { getRewardsConfig } from "@/lib/rewards/server";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Company & email" };

export default async function Company({ searchParams }: { searchParams: Promise<{ changed?: string; moved?: string }> }) {
  const member = await requireMember();
  if (!member.company_confirmed_at) redirect("/account/profile"); // the job-change migration hasn't been run
  const [{ changed, moved }, open, config] = await Promise.all([searchParams, openChanges(member.id), getRewardsConfig()]);
  const due = companyCheckDue(member, config?.settings.company_check_months);
  const move = open.find((c) => c.kind !== "personal_email");
  const personal = open.find((c) => c.kind === "personal_email");
  const byHand = Boolean(member.approved_at);
  const personalEmail = byHand ? member.email : member.personal_email;
  return (
    <div className="space-y-6">
      <PageTitle title="Company & email" description="Your account belongs to you, not to your employer. Keep it, with your points, badges and history, when you change jobs." />
      {changed && <Notice tone="success"><strong>Address confirmed.</strong> Your account is up to date.</Notice>}

      {moved && <Notice tone="success"><strong>Welcome back.</strong> {moved === "personal" ? "You can now sign in with your personal email, and password links go there. If you've changed jobs, update your company below." : "You now sign in with your new official email. Add a personal email below, so that you don't lose access again."}</Notice>}

      <Card title="Where you work" action={<Status value={byHand ? "requested" : "verified"} label={verifiedBy(member)} />}>
        <p className="font-display text-lg font-bold">{member.company ?? "No company yet"}</p>
        <p className="mt-1 text-sm text-muted">{[member.designation, byHand ? null : member.email].filter(Boolean).join(" · ")}</p>
        <p className="mt-1 text-xs text-muted">Last confirmed {formatDate(member.company_confirmed_at)}</p>
        {due && member.company && <div className="mt-4"><p className="mb-3 text-sm">Do you still work here?</p><ConfirmCompanyForm /></div>}
      </Card>

      <Card title="Changed jobs?" id="move">
        {move && (
          <p className="mb-5 rounded-lg bg-paper px-4 py-3 text-sm">
            {move.kind === "manual" ? <>Our team is checking your move to <strong>{move.company}</strong> and will email you.</> : <>We sent a link to <strong>{move.email}</strong>. Your company changes to <strong>{move.company}</strong> when you open it.</>} A new request replaces this one.
          </p>
        )}
        <ChangeCompanyForm linkedin={member.linkedin_url} designation={member.designation} canAskTeam={Boolean(personalEmail)} />
      </Card>

      <Card title="Personal email" id="personal">
        <p className="mb-4 text-sm leading-6 text-ink-soft">
          {byHand ? <>You sign in with <strong className="text-ink">{member.email}</strong>.</>
            : personalEmail ? <>You can sign in with <strong className="text-ink">{personalEmail}</strong> as well as your official email. Password links go only to this address.</>
            : "Add one while you can still open your office inbox. If you leave, it keeps you in, and keeps anyone who reads your old inbox out."}
        </p>
        {personal && <p className="mb-5 rounded-lg bg-paper px-4 py-3 text-sm">We sent a link to <strong>{personal.email}</strong>. Open it to confirm the address, or enter a different one below.</p>}
        {personal && <div className="mb-6"><ResendPersonalLink /></div>}
        {personalEmail ? <details><summary className="cursor-pointer text-sm font-semibold text-brand">Use a different address</summary><div className="mt-5"><PersonalEmailForm replacing /></div></details> : <PersonalEmailForm />}
      </Card>
    </div>
  );
}
