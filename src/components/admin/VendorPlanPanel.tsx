import { Panel, StatusPill } from "./AdminUI";
import { Figure } from "./RewardsUI";
import { ActionForm, SelectField, SubmitButton, TextField } from "@/components/forms/FormKit";
import { setVendorPlan } from "@/app/admin/actions/rewards";
import { createSessionClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { getViewStats, planOf, STATS_DAYS } from "@/lib/vendor-plan";

/** The vendor's plan, and the exact numbers behind their graph whatever the plan. */
export async function VendorPlanPanel({ vendorId }: { vendorId: string }) {
  const [{ data, error }, stats] = await Promise.all([
    (await createSessionClient()).from("vendor_plans").select("plan, premium_until, requested_at, requested_by").eq("vendor_id", vendorId).maybeSingle(),
    getViewStats(vendorId),
  ]);
  if (error) return null; // plans migration not run yet
  const plan = planOf(data);
  return (
    <Panel title="Plan and profile visits" className="mt-6" actions={<StatusPill status={plan.premium ? "approved" : "closed"} label={plan.premium ? "Premium" : "Free"} />}>
      {plan.requestedAt && !plan.premium && <p className="mb-5 rounded-lg bg-brand-tint px-4 py-3 text-sm"><strong>{data?.requested_by}</strong> asked for Premium on {formatDate(plan.requestedAt)}. Agree the price with them, then switch it on here.</p>}
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <Figure label={`Visitors, last ${STATS_DAYS} days`} value={stats?.visitors ?? 0} hint="Each person counted once a day" />
        <Figure label="CXOs who looked" value={stats?.members ?? 0} hint="Signed-in community members" />
      </div>
      <p className="mb-4 text-sm text-muted">On Free, the vendor sees a graph without numbers and only the industry and company size behind a request. Premium adds the numbers, contact details and arranging meetings. Switching to Premium shows them the full details of requests that are still open, and emails those people. Details already shared stay visible.</p>
      <ActionForm action={setVendorPlan.bind(null, vendorId)} spamProtection={false} resetOnSuccess={false}>
        <div className="grid items-start gap-4 sm:grid-cols-[1fr_1fr_auto]">
        <SelectField name="plan" label="Plan" required defaultValue={data?.plan ?? "free"} options={[{ value: "free", label: "Free" }, { value: "premium", label: "Premium" }]} />
        <TextField name="premium_until" type="date" label="Premium until" hint="Leave empty for no end date." defaultValue={data?.premium_until ?? ""} />
        <div className="sm:pt-7"><SubmitButton variant="dark" pendingLabel="Saving…">Save plan</SubmitButton></div>
        </div>
      </ActionForm>
    </Panel>
  );
}
