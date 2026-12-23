"use client";

import { useState } from "react";
import { cancelRedemption, requestRedemption } from "@/app/actions/member";
import { ActionForm, CheckboxField, SubmitButton, TextAreaField, TextField } from "@/components/forms/FormKit";
import { points, REWARDS, rupees } from "@/lib/rewards/config";

type Option = { key: string; label: string; description: string; rupees_per_point: number; rate_is_final: boolean; min_points: number; points_step: number };
type Gift = { id: string; name: string; description: string | null; image_url: string | null; points_cost: number };

export function RedeemForm({ options, gifts, available, contact, note }: { options: Option[]; gifts: Gift[]; available: number; contact: { name: string; phone: string }; note: string }) {
  const [key, setKey] = useState(options[0]?.key ?? "");
  const [amount, setAmount] = useState("");
  const o = options.find((x) => x.key === key);
  if (!o) return <p className="text-sm text-muted">No redemption options are available at the moment.</p>;
  const n = Number(amount) || 0;
  return (
    <div>
      <div role="radiogroup" aria-label="Redemption option" className="grid gap-3 sm:grid-cols-3">
        {options.map((x) => (
          <button key={x.key} type="button" role="radio" aria-checked={x.key === key} onClick={() => setKey(x.key)} className="rounded-xl border border-line bg-white p-4 text-left transition hover:border-ink/40 aria-checked:border-ink aria-checked:bg-paper">
            <span className="block font-bold">{x.label}</span>
            <span className="mt-1 block text-sm leading-5 text-muted">{x.description}</span>
          </button>
        ))}
      </div>
      <ActionForm key={key} action={requestRedemption.bind(null, key)} spamProtection={false} className="mt-6 space-y-5">
        {key === "physical_gift" ? (
          <>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Choose a gift</legend>
              {gifts.length ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {gifts.map((g) => (
                    <label key={g.id} className="flex cursor-pointer gap-3 rounded-xl border border-line p-4 has-[:checked]:border-ink has-[:checked]:bg-paper has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-55">
                      <input type="radio" name="giftId" value={g.id} disabled={g.points_cost > available} className="mt-1 h-4 w-4 shrink-0 accent-[#C61000]" />
                      <span className="text-sm"><span className="block font-semibold">{g.name}</span>{g.description && <span className="mt-0.5 block text-muted">{g.description}</span>}<span className="mt-1 block font-display font-bold">{points(g.points_cost)} points</span></span>
                    </label>
                  ))}
                </div>
              ) : <p className="rounded-lg bg-paper px-4 py-3 text-sm text-muted">No gifts are in stock right now.</p>}
            </fieldset>
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField name="recipientName" label="Recipient name" required defaultValue={contact.name} autoComplete="name" />
              <TextField name="phone" type="tel" label="Phone for delivery" required defaultValue={contact.phone} autoComplete="tel" />
            </div>
            <TextAreaField name="address" label="Delivery address with PIN code" required rows={3} autoComplete="street-address" />
          </>
        ) : (
          <>
            <TextField name="points" type="number" inputMode="numeric" label={`${REWARDS.currency} to redeem`} required min={o.min_points} step={o.points_step} max={available} value={amount} onChange={(e) => setAmount(e.target.value)}
              hint={`Minimum ${points(o.min_points)}, in steps of ${points(o.points_step)}. You have ${points(available)}.`} />
            {n > 0 && (
              <div className="rounded-lg bg-paper px-4 py-3 text-sm" aria-live="polite">
                <p>{o.rate_is_final ? "Value" : "Indicative value"}: <strong className="font-display">{rupees(n * o.rupees_per_point)}</strong></p>
                {!o.rate_is_final && <p className="mt-1 text-xs text-muted">{note}</p>}
              </div>
            )}
            {key === "bank_transfer" && (
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField name="accountName" label="Account holder name" required autoComplete="off" />
                <TextField name="bankName" label="Bank name" required autoComplete="off" />
                <TextField name="accountNumber" label="Account number" required inputMode="numeric" autoComplete="off" />
                <TextField name="accountNumberConfirm" label="Repeat account number" required inputMode="numeric" autoComplete="off" />
                <TextField name="ifsc" label="IFSC" required autoComplete="off" placeholder="e.g. HDFC0001234" />
                <p className="self-end pb-2 text-xs text-muted">Stored encrypted, seen only by authorised administrators, and deleted when the request is closed.</p>
              </div>
            )}
            {key === "gift_card" && <TextField name="provider" label="Preferred gift card" placeholder="e.g. the brand you'd like" maxLength={80} />}
          </>
        )}
        <TextAreaField name="note" label="Note for our team" rows={2} maxLength={500} />
        <CheckboxField name="consent" label={<>I&apos;ve read the <a href="/rewards/terms" target="_blank" className="font-medium text-brand underline">programme terms</a>, and receiving this reward is allowed under my employer&apos;s policies.</>} />
        <SubmitButton pendingLabel="Sending…">Request redemption</SubmitButton>
      </ActionForm>
    </div>
  );
}

export function CancelRedemptionForm({ id }: { id: string }) {
  return (
    <ActionForm action={cancelRedemption.bind(null, id)} spamProtection={false}>
      <SubmitButton variant="dark" pendingLabel="Cancelling…" className="px-4! py-2!">Cancel request</SubmitButton>
    </ActionForm>
  );
}
