import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminHeader, ConfigWarning, Panel, StatusPill } from "@/components/admin/AdminUI";
import { BankDetails } from "@/components/admin/BankDetails";
import { FulfilmentForm } from "@/components/admin/FulfilmentForm";
import { Facts } from "@/components/admin/RewardsUI";
import { ActionForm, SelectField, SubmitButton, TextAreaField, TextField } from "@/components/forms/FormKit";
import { updateRedemption } from "@/app/admin/actions/rewards";
import { actorNames } from "@/lib/admin/rewards";
import { requireAdminPage } from "@/lib/auth";
import { points, REDEMPTION_STATUS, rupees } from "@/lib/rewards/config";
import { createServiceClient } from "@/lib/supabase/service";
import { createSessionClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Redemption" };
const NEXT: Record<string, Array<[string, string]>> = {
  requested: [["under_review", "Start review"], ["approved", "Approve"], ["rejected", "Reject and return points"]],
  under_review: [["approved", "Approve"], ["rejected", "Reject and return points"]],
  approved: [["processing", "Start processing"], ["rejected", "Reject and return points"]],
  processing: [["completed", "Complete"], ["rejected", "Reject and return points"]],
};

export default async function Redemption({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("rewards");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = await createSessionClient();
  const [{ data: r }, { data: log }, { data: bank }] = await Promise.all([
    db.from("redemption_requests").select("*, member:members(id, full_name, email, company, status, wallet:member_wallets(available, earned), flags:reward_flags(status)), option:redemption_options(label, rate_is_final, rupees_per_point), gift:gift_items(name, value_inr), fulfilment:gift_fulfilments(*)").eq("id", id).maybeSingle(),
    db.from("reward_audit_logs").select("id, action, actor_id, actor_type, reason, created_at").eq("entity_type", "redemption_requests").eq("entity_id", id).order("id", { ascending: false }),
    createServiceClient().from("redemption_payout_details").select("account_last4").eq("redemption_id", id).maybeSingle(),
  ]);
  if (!r) notFound();
  const names = await actorNames((log ?? []).map((l) => l.actor_id));
  const next = NEXT[r.status];
  const flags = r.member?.flags.filter((f) => f.status === "open").length ?? 0;
  return (
    <>
      <AdminHeader back={{ href: "/admin/rewards/redemptions", label: "Redemptions" }} title={r.reference} description={`${r.gift?.name ?? r.option?.label}, requested ${formatDateTime(r.created_at)}`} actions={<StatusPill status={r.status === "requested" ? "new" : r.status} label={REDEMPTION_STATUS[r.status]} />} />
      {next && !r.option?.rate_is_final && ["requested", "under_review"].includes(r.status) && <ConfigWarning>This can&apos;t be approved yet: the value of a point for this option is still a placeholder. Confirm it in <Link href="/admin/rewards/settings#options" className="font-semibold text-brand">Rules &amp; Settings</Link> after your legal and tax review.</ConfigWarning>}
      {(flags > 0 || r.member?.status === "suspended") && <ConfigWarning>{r.member?.status === "suspended" ? "This member is suspended. " : ""}{flags > 0 && `${flags} unusual activit${flags === 1 ? "y is" : "ies are"} waiting for review on this member. `}<Link href={`/admin/rewards/members/${r.member?.id}`} className="font-semibold text-brand">Open the member</Link></ConfigWarning>}
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="min-w-0 space-y-6 xl:col-span-2">
          <Panel title="Request">
            <Facts rows={[
              ["Member", <Link key="m" href={`/admin/rewards/members/${r.member?.id}`} className="text-brand hover:underline">{r.member?.full_name}</Link>], ["Company", r.member?.company], ["Email", r.member?.email],
              ["Points", points(r.points)], ["Balance after hold", points(r.member?.wallet?.available)],
              ["Value", r.gift ? (r.gift.value_inr ? `Gift worth ${rupees(r.gift.value_inr)}` : null) : `${rupees(r.value_inr)}${r.rate_was_final ? "" : " (placeholder rate)"}`],
              ["Gift card", r.gift_card_provider], ["Payment or order reference", r.payout_reference], ["Member's note", r.member_note], ["Team note", r.staff_note], ["Rejection reason", r.rejection_reason], ["Completed", r.completed_at && formatDateTime(r.completed_at)],
            ]} />
          </Panel>
          {r.fulfilment && <Panel title="Delivery"><FulfilmentForm f={r.fulfilment} ready={["approved", "processing"].includes(r.status)} /></Panel>}
          <Panel title="History"><ul className="space-y-3 text-sm">{(log ?? []).map((l) => <li key={l.id}><p>{l.action.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase())}{l.reason && <span className="text-muted">: {l.reason}</span>}</p><p className="text-xs text-muted">{names.get(l.actor_id ?? "") ?? l.actor_type} · {formatDateTime(l.created_at)}</p></li>)}</ul></Panel>
        </div>
        <div className="space-y-6">
          {bank && <Panel title="Bank details"><BankDetails id={id} last4={bank.account_last4} /></Panel>}
          {next && (
            <Panel title="Next step">
              <ActionForm key={r.status} action={updateRedemption.bind(null, id)} spamProtection={false} className="space-y-4">
                <SelectField name="status" label="Move to" required options={next.map(([value, label]) => ({ value, label }))} />
                {r.status === "processing" && r.option_key === "gift_card" && <TextField name="provider" label="Gift card provider" defaultValue={r.gift_card_provider ?? ""} />}
                {r.status === "processing" && r.option_key !== "physical_gift" && <TextField name="payout_reference" label={r.option_key === "gift_card" ? "Order reference" : "Bank reference (UTR)"} hint={r.option_key === "gift_card" ? "Needed to complete. Send the code to the member yourself; never type it here." : "Needed to complete."} />}
                <TextAreaField name="reason" label="Note" rows={2} hint="If you reject, this is needed and the member sees it. Otherwise it stays with the team." />
                <SubmitButton variant="dark" pendingLabel="Saving…">Save</SubmitButton>
              </ActionForm>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
