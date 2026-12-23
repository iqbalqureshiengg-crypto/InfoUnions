import { CancelRedemptionForm, RedeemForm } from "@/components/account/RedeemForms";
import { Card, Empty, PageTitle, Progress, Status } from "@/components/account/AccountUI";
import { PointsAmount } from "@/components/rewards/InfoPoints";
import { requireMember } from "@/lib/member-auth";
import { FULFILMENT_STATUS, points, REDEMPTION_STATUS, rupees } from "@/lib/rewards/config";
import { isEncryptionConfigured } from "@/lib/rewards/crypto";
import { getWallet } from "@/lib/rewards/member-data";
import { getRewardsConfig } from "@/lib/rewards/server";
import { createServiceClient } from "@/lib/supabase/service";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Redeem" };

export default async function Redeem() {
  const member = await requireMember();
  const db = createServiceClient();
  const [config, wallet, { data: gifts }, { data: history }] = await Promise.all([
    getRewardsConfig(),
    getWallet(member.id),
    db.from("gift_items").select("id, name, description, image_url, points_cost").eq("is_active", true).eq("redeemable", true).gt("stock", 0).order("points_cost"),
    db.from("redemption_requests")
      .select("id, reference, option_key, points, value_inr, rate_was_final, status, rejection_reason, gift_card_provider, payout_reference, created_at, option:redemption_options(label), gift:gift_items(name), fulfilment:gift_fulfilments(status, courier, tracking_number)")
      .eq("member_id", member.id).order("created_at", { ascending: false }).limit(50),
  ]);
  const s = config?.settings;
  const goal = s?.redemption_threshold ?? 0;
  const eligible = goal > 0 && wallet.available >= goal;
  const open = Boolean(s?.programme_enabled && s.redemptions_open);
  // Bank transfer needs the encryption key on the server; without it the option isn't offered.
  const options = (config?.options ?? []).filter((o) => o.enabled && (o.key !== "bank_transfer" || isEncryptionConfigured()));
  return (
    <div className="space-y-6">
      <PageTitle title="Redeem" description={s?.processing_note} />
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="text-sm text-muted">Available</p><PointsAmount className="mt-1 text-4xl" coin="h-10 w-10">{points(wallet.available)}</PointsAmount></div>
          <Status value={eligible ? "approved" : "under_review"} label={eligible ? "Eligible" : "Not eligible yet"} />
        </div>
        <div className="mt-4"><Progress percent={goal ? (wallet.available / goal) * 100 : 0} label="Progress to redemption" /></div>
        <p className="mt-3 text-sm text-muted">{eligible ? `You've passed the ${points(goal)}-point minimum.` : `You need ${points(goal)} points to redeem. ${points(Math.max(0, goal - wallet.available))} to go.`}</p>
      </Card>
      {eligible && (
        <Card title="Choose how to redeem">
          {open ? <RedeemForm options={options} gifts={(gifts ?? []).map((g) => ({ ...g, points_cost: g.points_cost! }))} available={wallet.available} contact={{ name: member.full_name, phone: member.phone ?? "" }} note={s!.conversion_note} />
            : <Empty>Redemptions aren&apos;t open yet. Your points are safe, and we&apos;ll announce it when they open.</Empty>}
        </Card>
      )}
      <Card title="Redemption history">
        {history?.length ? (
          <ul className="divide-y divide-line">
            {history.map((r) => (
              <li key={r.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">{r.gift?.name ?? r.option?.label}</p>
                    <p className="mt-0.5 text-xs text-muted">{r.reference} · {formatDate(r.created_at)}</p>
                    {r.option_key !== "physical_gift" && <p className="mt-1 text-sm">{rupees(r.value_inr)}{!r.rate_was_final && <span className="text-muted"> indicative, subject to final approval</span>}</p>}
                  </div>
                  <div className="text-right"><p className="font-display font-bold tabular-nums">{points(r.points)}</p><div className="mt-1"><Status value={r.status} label={REDEMPTION_STATUS[r.status]} /></div></div>
                </div>
                {r.rejection_reason && <p className="mt-3 rounded-lg bg-paper px-4 py-3 text-sm"><strong>Reason:</strong> {r.rejection_reason} Your points were returned.</p>}
                {r.fulfilment && ["dispatched", "delivered"].includes(r.fulfilment.status) && <p className="mt-2 text-sm text-muted">{FULFILMENT_STATUS[r.fulfilment.status]}{r.fulfilment.tracking_number ? ` · ${r.fulfilment.courier ?? "Courier"} ${r.fulfilment.tracking_number}` : ""}</p>}
                {r.status === "completed" && r.payout_reference && <p className="mt-2 text-sm text-muted">{r.gift_card_provider ? `${r.gift_card_provider} · ` : ""}Reference {r.payout_reference}</p>}
                {(r.status === "requested" || r.status === "under_review") && <div className="mt-3"><CancelRedemptionForm id={r.id} /></div>}
              </li>
            ))}
          </ul>
        ) : <Empty>Your redemption requests will appear here.</Empty>}
      </Card>
    </div>
  );
}
