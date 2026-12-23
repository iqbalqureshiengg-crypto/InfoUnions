"use client";

import { useState, useTransition } from "react";
import { revealBankDetails } from "@/app/admin/actions/rewards";

export function BankDetails({ id, last4 }: { id: string; last4: string }) {
  const [result, setResult] = useState<Awaited<ReturnType<typeof revealBankDetails>>>({});
  const [pending, start] = useTransition();
  const d = result.details;
  return (
    <div>
      {d ? (
        <>
          <dl className="space-y-3 text-sm">
            {[["Account holder", d.accountName], ["Bank", d.bankName], ["Account number", d.accountNumber], ["IFSC", d.ifsc]].map(([k, v]) => <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="break-all font-medium tabular-nums">{v}</dd></div>)}
          </dl>
          <button type="button" onClick={() => setResult({})} className="mt-4 text-sm font-semibold text-brand">Hide</button>
        </>
      ) : (
        <>
          <p className="text-sm">Account ending <strong className="tabular-nums">{last4}</strong></p>
          <p className="mb-3 mt-1 text-xs text-muted">Opening the full details is recorded in the activity log. They are deleted when this request closes.</p>
          <button type="button" disabled={pending} onClick={() => start(async () => setResult(await revealBankDetails(id)))} className="min-h-10 rounded-md bg-ink px-4 text-sm font-semibold text-white disabled:opacity-70">{pending ? "Opening…" : "Show bank details"}</button>
          {result.error && <p role="alert" className="mt-2 text-sm text-brand">{result.error}</p>}
        </>
      )}
    </div>
  );
}
