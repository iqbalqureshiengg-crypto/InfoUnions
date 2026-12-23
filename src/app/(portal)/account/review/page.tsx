import { redirect } from "next/navigation";
import { Card, PageTitle } from "@/components/account/AccountUI";
import { OfficialEmailForm } from "@/components/account/CompanyForms";
import { isWaiting, requireMember } from "@/lib/member-auth";
import { openChanges } from "@/lib/membership";

export const metadata = { title: "Your request" };

export default async function Review() {
  const member = await requireMember(true);
  if (!isWaiting(member)) redirect("/account");
  if (member.status === "rejected") {
    return (
      <>
        <PageTitle title="We couldn't approve your request" />
        <Card><p className="text-sm leading-6 text-ink-soft">The reason is in the email we sent you. If something has changed, or you think this is a mistake, please <a href="/contact" className="font-semibold text-brand">contact us</a>. You can delete your details under <a href="/account/privacy#delete" className="font-semibold text-brand">Privacy</a>.</p></Card>
      </>
    );
  }
  const sent = (await openChanges(member.id)).find((c) => c.kind === "work_email");
  return (
    <div className="space-y-6">
      <PageTitle title="Your request is with our team" description={`Hello ${member.full_name}, we'll check your LinkedIn profile and email ${member.email}. You can earn points once you're approved.`} />
      <Card title="Can you share an official email after all?">
        <p className="mb-4 text-sm leading-6 text-ink-soft">Confirm it and your account opens straight away. {member.email} stays on your account as your personal email.</p>
        {sent && <p className="mb-4 rounded-lg bg-paper px-4 py-3 text-sm">We sent a link to <strong>{sent.email}</strong>. Open it to confirm, or ask for a new one below.</p>}
        <OfficialEmailForm company={member.company} designation={member.designation} />
      </Card>
    </div>
  );
}
