import { Card, PageTitle } from "@/components/account/AccountUI";
import { ConfirmEmailForm } from "@/components/account/CompanyForms";
import { requireMember } from "@/lib/member-auth";
import { changeForToken } from "@/lib/membership";
import { firstParam } from "@/lib/utils";

export const metadata = { title: "Confirm your email address" };

// Nothing changes until the button is pressed, so email scanners that open the link don't use it up.
export default async function ConfirmEmail({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const member = await requireMember(true);
  const token = firstParam((await searchParams).token) ?? "";
  const change = await changeForToken(member, token);
  return (
    <>
      <PageTitle title="Confirm your email address" />
      <Card>
        {change ? (
          <>
            <p className="mb-5 text-sm leading-6 text-ink-soft">
              {change.kind === "personal_email"
                ? <>Use <strong className="text-ink">{change.email}</strong> as the personal email on your account.</>
                : <>Move your account to <strong className="text-ink">{change.company}</strong> with <strong className="text-ink">{change.email}</strong>. {member.email} {member.status === "pending" || member.approved_at ? "stays as your personal email." : "will no longer open your account."}</>}
            </p>
            <ConfirmEmailForm token={token} />
          </>
        ) : <p className="text-sm leading-6 text-ink-soft">This link has expired, was already used, or belongs to another account. If you have two accounts, sign in with the one that asked for it. You can get a new link under <a href="/account/company" className="font-semibold text-brand">Company &amp; email</a>.</p>}
      </Card>
    </>
  );
}
