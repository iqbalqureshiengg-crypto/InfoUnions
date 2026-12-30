import { Card, Empty, PageTitle } from "@/components/account/AccountUI";
import { DeleteAccountForm, MarketingForm } from "@/components/account/PrivacyForms";
import { MARKETING } from "@/lib/consent";
import { requireMember } from "@/lib/member-auth";
import { getWallet } from "@/lib/rewards/member-data";
import { points, REWARDS } from "@/lib/rewards/config";
import { createServiceClient } from "@/lib/supabase/service";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Privacy" };
// "*" so that this page keeps working until the plans migration has added contact_shared_at.
const enquiry = "*, reward:enquiry_rewards(released_at)" as const;

export default async function Privacy() {
  const member = await requireMember(true);
  const db = createServiceClient();
  const [wallet, { data: enquiries }, { data: meetings }] = await Promise.all([
    getWallet(member.id),
    // Every address the member has had. Before the job-change migration there is only one.
    (member.company_confirmed_at ? db.rpc("member_inquiries", { p_member: member.id }).select(enquiry) : db.from("vendor_inquiries").select(enquiry).eq("buyer_email", member.email)).order("created_at", { ascending: false }).limit(200),
    db.from("vendor_meetings").select("*, vendor:vendors(name)").eq("member_id", member.id).order("created_at", { ascending: false }).limit(200),
  ]);
  const shared = [
    ...(enquiries ?? []).map((e) => ({ id: e.id, vendor: e.vendor_name_snapshot, why: `Enquiry ${e.reference}`, at: e.contact_shared_at === undefined ? e.forwarded_at ?? e.reward?.released_at ?? null : e.contact_shared_at })),
    ...(meetings ?? []).map((m) => ({ id: m.id, vendor: m.vendor?.name ?? "", why: `Meeting request ${m.reference}`, at: m.contact_shared_at === undefined ? m.created_at : m.contact_shared_at })),
  ].filter((s): s is typeof s & { at: string } => Boolean(s.at)).sort((a, b) => b.at.localeCompare(a.at));

  return (
    <div className="space-y-6">
      <PageTitle title="Privacy" description="Choose how we contact you, see which vendors have your details, or delete your account." />

      <Card title={MARKETING.question} id="contact">
        {member.marketing_consent_at && (
          <p className="mb-4 text-sm text-ink-soft">You answered <strong className="text-ink">{member.marketing_consent ? "yes" : "no"}</strong> on {formatDate(member.marketing_consent_at)}.</p>
        )}
        <MarketingForm answer={member.marketing_consent} showQuestion={false} />
      </Card>

      <Card title="Vendors who have your details">
        {shared.length ? (
          <>
            <ul className="divide-y divide-line">
              {shared.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-4 py-3 first:pt-0">
                  <span className="min-w-0"><span className="block truncate text-sm font-semibold">{s.vendor}</span><span className="text-xs text-muted">{s.why}</span></span>
                  <span className="shrink-0 text-xs text-muted">Shared {formatDate(s.at)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs leading-5 text-muted">They received your name, designation, company, email and phone number, with what you asked them. To have a vendor remove your details, contact them directly.</p>
          </>
        ) : <Empty>No vendor has your details from us. We share them only when you send an enquiry that our team approves, or ask for a meeting. Some vendors see only your industry and company size.</Empty>}
      </Card>

      <Card title="Delete your account" id="delete">
        <div className="space-y-3 text-sm leading-6 text-ink-soft">
          <p>This removes your profile, contact details, event registrations, messages to us, job applications and the personal details in your enquiries. Places at future events are released and open meetings are cancelled.</p>
          <p>{wallet.available > 0 ? <>You&apos;ll lose your <strong className="text-ink">{points(wallet.available)} {REWARDS.currency}</strong>, and any reward request that hasn&apos;t been approved is cancelled.</> : "Any reward request that hasn't been approved is cancelled."}</p>
          <p>We keep your points history without your name, and the payee&apos;s name on rewards already paid, for our accounts. Vendors keep what they have already received.</p>
        </div>
        <details className="mt-4 border-t border-line pt-4">
          <summary className="cursor-pointer text-sm font-semibold text-brand">Continue to delete my account</summary>
          <DeleteAccountForm />
        </details>
      </Card>
    </div>
  );
}
