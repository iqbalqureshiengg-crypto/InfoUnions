import { ActionForm, SubmitButton, TextField } from "@/components/forms/FormKit";
import { updateFulfilment } from "@/app/admin/actions/rewards";
import { ActionButton, Facts } from "./RewardsUI";
import { FULFILMENT_STATUS } from "@/lib/rewards/config";

type Fulfilment = { id: string; status: string; recipient_name: string | null; phone: string | null; address: string | null; courier: string | null; tracking_number: string | null };

/** Delivery address and the next delivery step for one gift. */
export function FulfilmentForm({ f, ready = true }: { f: Fulfilment; ready?: boolean }) {
  return (
    <div className="space-y-4">
      <Facts rows={[["Status", FULFILMENT_STATUS[f.status]], ["Recipient", f.recipient_name], ["Phone", f.phone], ["Address", f.address && <span className="whitespace-pre-line">{f.address}</span>], ["Courier", f.courier], ["Tracking", f.tracking_number]]} />
      {f.status === "awaiting_details" && <p className="text-sm text-muted">Waiting for the winner to add a delivery address.</p>}
      {f.status === "ready" && (ready ? (
        <ActionForm action={updateFulfilment.bind(null, f.id, "dispatched")} spamProtection={false} className="grid gap-3 sm:grid-cols-2">
          <TextField name="courier" label="Courier" /><TextField name="tracking" label="Tracking number" />
          <div><SubmitButton variant="dark" className="px-4! py-2!">Mark as dispatched</SubmitButton></div>
        </ActionForm>
      ) : <p className="text-sm text-muted">Approve the request before sending the gift.</p>)}
      {f.status === "dispatched" && <ActionButton action={updateFulfilment.bind(null, f.id, "delivered")}>Mark as delivered</ActionButton>}
    </div>
  );
}
