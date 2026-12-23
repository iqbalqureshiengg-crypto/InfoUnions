import { Panel } from "./AdminUI";
import { ActionButton, Facts } from "./RewardsUI";
import { releaseEnquiry } from "@/app/admin/actions/rewards";
import { ENQUIRY_STATUS, outcomeText, points } from "@/lib/rewards/config";
import { createSessionClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/utils";

/** Shown only when a rewards member sent the inquiry while signed in. */
export async function InquiryRewards({ inquiryId }: { inquiryId: string }) {
  const { data: e } = await (await createSessionClient()).from("enquiry_rewards").select("status, eligible, outcome, released_at, rejection_reason, transaction:reward_transactions(points)").eq("inquiry_id", inquiryId).maybeSingle();
  if (!e) return null;
  return (
    <Panel title="Sent by a rewards member">
      <Facts rows={[["Status", ENQUIRY_STATUS[e.status]], ["Can earn points", e.eligible ? "Yes, once validated" : `No: ${outcomeText(e.outcome).toLowerCase()}`], ["Passed to vendor", e.released_at && formatDateTime(e.released_at)], ["Points credited", e.transaction && points(e.transaction.points)], ["Vendor's reason", e.rejection_reason]]} />
      {e.status === "submitted" && <div className="mt-4 border-t border-line pt-4"><p className="mb-3 text-sm text-muted">The vendor confirms it in the vendor portal. Forwarding the inquiry by email also makes it visible there. To show it in the portal only:</p><ActionButton action={releaseEnquiry.bind(null, inquiryId)}>Release to vendor portal</ActionButton></div>}
    </Panel>
  );
}
