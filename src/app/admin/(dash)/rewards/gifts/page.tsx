import { AdminHeader, Panel, StatusPill } from "@/components/admin/AdminUI";
import { FulfilmentForm } from "@/components/admin/FulfilmentForm";
import { ActionForm, CheckboxField, SelectField, SubmitButton, TextAreaField, TextField } from "@/components/forms/FormKit";
import { saveGift } from "@/app/admin/actions/rewards";
import { quizChoices } from "@/lib/admin/quizzes";
import { requireAdminPage } from "@/lib/auth";
import { FULFILMENT_STATUS, points } from "@/lib/rewards/config";
import { createSessionClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

export const metadata = { title: "Gifts & delivery" };
type Gift = Database["public"]["Tables"]["gift_items"]["Row"];

function GiftForm({ gift, campaigns }: { gift?: Gift; campaigns: Array<{ value: string; label: string }> }) {
  return (
    <ActionForm action={saveGift.bind(null, gift?.id ?? null)} spamProtection={false} resetOnSuccess={!gift} className="grid gap-4 sm:grid-cols-2">
      <TextField name="name" label="Gift" required defaultValue={gift?.name} />
      <TextField name="stock" type="number" min={0} label="In stock" required defaultValue={gift?.stock ?? 0} />
      <TextAreaField name="description" label="Description" rows={2} defaultValue={gift?.description ?? ""} className="sm:col-span-2" />
      <TextField name="points_cost" type="number" min={1} label="Points needed" defaultValue={gift?.points_cost ?? ""} hint="Needed if members can redeem it." />
      <TextField name="value_inr" type="number" min={0} step="0.01" label="Value in rupees" defaultValue={gift?.value_inr ?? ""} hint="For reports and tax records. Not shown to members." />
      <SelectField name="campaign_id" label="Supplied by a sponsor" defaultValue={gift?.campaign_id ?? ""} options={campaigns} placeholder="No, we supply it" className="sm:col-span-2" />
      <CheckboxField name="redeemable" label="Members can redeem points for it" defaultChecked={gift?.redeemable} />
      <CheckboxField name="is_active" label="Available" defaultChecked={gift?.is_active ?? true} />
      <div><SubmitButton variant="dark" pendingLabel="Saving…">{gift ? "Save gift" : "Add gift"}</SubmitButton></div>
    </ActionForm>
  );
}

export default async function Gifts() {
  await requireAdminPage("rewards");
  const db = await createSessionClient();
  const [{ data: gifts }, { data: deliveries }, { campaigns }] = await Promise.all([
    db.from("gift_items").select("*").order("name"),
    db.from("gift_fulfilments").select("*, gift:gift_items(name), member:members(full_name), redemption:redemption_requests(reference, status), winner:quiz_winners(quiz:quizzes(title))").in("status", ["awaiting_details", "ready", "dispatched"]).order("created_at").limit(200),
    quizChoices(),
  ]);
  return (
    <>
      <AdminHeader title="Gifts & delivery" description="Physical gifts for redemption and for sponsored quiz winners." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title={`To deliver (${deliveries?.length ?? 0})`}>
          {deliveries?.length ? (
            <ul className="divide-y divide-line">
              {deliveries.map((f) => (
                <li key={f.id} className="py-4 first:pt-0 last:pb-0">
                  <details>
                    <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 text-sm"><span><strong>{f.gift?.name}</strong> for {f.member?.full_name}<span className="block text-xs text-muted">{f.redemption?.reference ?? `Quiz: ${f.winner?.quiz?.title}`}</span></span><StatusPill status={f.status === "ready" ? "new" : "under_review"} label={FULFILMENT_STATUS[f.status]} /></summary>
                    <div className="mt-4"><FulfilmentForm f={f} ready={!f.redemption || ["approved", "processing"].includes(f.redemption.status)} /></div>
                  </details>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted">Nothing to send.</p>}
        </Panel>
        <div className="space-y-6">
          <Panel title="Gifts">
            {gifts?.length ? (
              <ul className="divide-y divide-line">
                {gifts.map((g) => (
                  <li key={g.id} className="py-3 first:pt-0 last:pb-0"><details><summary className="flex cursor-pointer items-center justify-between gap-3 text-sm"><span><strong>{g.name}</strong><span className="block text-xs text-muted">{g.stock} in stock{g.redeemable && `, ${points(g.points_cost)} points`}{g.campaign_id && ", sponsored"}</span></span>{!g.is_active && <StatusPill status="archived" label="Hidden" />}</summary><div className="mt-4"><GiftForm gift={g} campaigns={campaigns} /></div></details></li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted">No gifts yet.</p>}
          </Panel>
          <Panel title="Add a gift"><GiftForm campaigns={campaigns} /></Panel>
        </div>
      </div>
    </>
  );
}
