import Link from "next/link";
import { Card, Empty, PageTitle, Status } from "@/components/account/AccountUI";
import { ActionForm, SubmitButton, TextAreaField } from "@/components/forms/FormKit";
import { buttonClasses } from "@/components/ui/Button";
import { disputeEnquiry } from "@/app/actions/member";
import { requireMember } from "@/lib/member-auth";
import { ENQUIRY_STATUS, outcomeText, points } from "@/lib/rewards/config";
import { getRewardsConfig } from "@/lib/rewards/server";
import { createServiceClient } from "@/lib/supabase/service";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Vendor enquiries" };

export default async function Enquiries() {
  const member = await requireMember();
  const [config, { data }] = await Promise.all([
    getRewardsConfig(),
    createServiceClient().from("enquiry_rewards")
      .select("inquiry_id, status, eligible, outcome, created_at, released_at, rejection_reason, dispute_reason, resolved_at, resolution_note, inquiry:vendor_inquiries(reference, vendor_name_snapshot, solution_required, forwarded_at), transaction:reward_transactions(points)")
      .eq("member_id", member.id).order("created_at", { ascending: false }).limit(100),
  ]);
  const activity = config?.activities.find((a) => a.key === "vendor_enquiry");
  return (
    <div className="space-y-6">
      <PageTitle
        title="Vendor enquiries"
        description={`Our team reviews each enquiry and passes it to the vendor, who confirms whether it is genuine and relevant.${activity?.enabled ? ` A validated enquiry earns ${points(activity.points)} points${activity.monthly_limit ? `, up to ${activity.monthly_limit} a month` : ""}. Whether you buy anything makes no difference.` : ""}`}
        action={<Link href="/marketplace/search" className={buttonClasses("dark")}>Find a provider</Link>}
      />
      {data?.length ? data.map((e) => (
        <Card key={e.inquiry_id}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-bold">{e.inquiry?.vendor_name_snapshot}</h2>
              <p className="mt-0.5 text-sm text-ink-soft">{e.inquiry?.solution_required}</p>
              <p className="mt-1 text-xs text-muted">{e.inquiry?.reference} · {formatDate(e.created_at)}</p>
            </div>
            <div className="text-right"><Status value={e.status} label={ENQUIRY_STATUS[e.status]} />{e.transaction && <p className="mt-1 font-display text-sm font-bold">+{points(e.transaction.points)}</p>}</div>
          </div>
          <p className="mt-3 text-sm text-ink-soft">{(e.inquiry?.forwarded_at ?? e.released_at) ? `Your contact details were shared with ${e.inquiry?.vendor_name_snapshot} on ${formatDate(e.inquiry?.forwarded_at ?? e.released_at)}.` : "Your contact details haven't been shared with the vendor."}</p>
          {!e.transaction && e.outcome && e.outcome !== "awarded" && <p className="mt-3 text-sm text-muted">No points for this one: {outcomeText(e.outcome).replace(/^\w/, (c) => c.toLowerCase())}.</p>}
          {e.rejection_reason && e.status !== "validated" && <p className="mt-3 rounded-lg bg-paper px-4 py-3 text-sm"><strong>Reason given:</strong> {e.rejection_reason}</p>}
          {e.status === "disputed" && <p className="mt-3 text-sm text-muted">Our team is reviewing your dispute.</p>}
          {e.resolution_note && <p className="mt-3 text-sm"><strong>Our decision:</strong> {e.resolution_note}</p>}
          {e.status === "rejected" && !e.resolved_at && (
            <details className="mt-4 border-t border-line pt-4">
              <summary className="cursor-pointer text-sm font-semibold text-brand">Dispute this decision</summary>
              <ActionForm action={disputeEnquiry.bind(null, e.inquiry_id)} spamProtection={false} className="mt-4 space-y-4">
                <TextAreaField name="reason" label="Why is this enquiry genuine?" required rows={3} />
                <SubmitButton variant="dark" pendingLabel="Sending…">Send to our team</SubmitButton>
              </ActionForm>
            </details>
          )}
        </Card>
      )) : <Empty>Enquiries you send while signed in will appear here.</Empty>}
    </div>
  );
}
