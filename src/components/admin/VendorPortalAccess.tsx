import { Panel, StatusPill } from "./AdminUI";
import { ActionButton } from "./RewardsUI";
import { ActionForm, SubmitButton, TextField } from "@/components/forms/FormKit";
import { inviteVendorUser, setVendorUserActive } from "@/app/admin/actions/rewards";
import { createSessionClient } from "@/lib/supabase/server";

/** People at the vendor who can confirm enquiries and meetings. */
export async function VendorPortalAccess({ vendorId }: { vendorId: string }) {
  const { data, error } = await (await createSessionClient()).from("vendor_users").select("user_id, email, full_name, is_active").eq("vendor_id", vendorId).order("created_at");
  if (error) return null; // rewards migrations not run yet
  return (
    <Panel title="Vendor portal access" className="mt-6">
      <p className="mb-4 text-sm text-muted">People listed here can sign in to the vendor portal to confirm enquiries and meetings from members. They see only this vendor&apos;s items.</p>
      {data.length > 0 && (
        <ul className="mb-5 divide-y divide-line border-b border-line">
          {data.map((u) => (
            <li key={u.user_id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0">
              <span className="text-sm"><strong>{u.full_name}</strong> <span className="text-muted">{u.email}</span> {!u.is_active && <StatusPill status="cancelled" label="No access" />}</span>
              <ActionButton action={setVendorUserActive.bind(null, vendorId, u.user_id, !u.is_active)}>{u.is_active ? "Remove access" : "Restore access"}</ActionButton>
            </li>
          ))}
        </ul>
      )}
      <ActionForm action={inviteVendorUser.bind(null, vendorId)} spamProtection={false}>
        <div className="grid items-start gap-4 sm:grid-cols-[1fr_1fr_auto]">
        <TextField name="full_name" label="Name" required /><TextField name="email" type="email" label="Work email" required />
        <div className="sm:pt-7"><SubmitButton variant="dark" pendingLabel="Sending…">Send invitation</SubmitButton></div>
        </div>
      </ActionForm>
    </Panel>
  );
}
