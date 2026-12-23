import type { ReactNode } from "react";
import { ActionForm, SubmitButton, TextAreaField } from "@/components/forms/FormKit";
import type { FormState } from "@/lib/types";

type Action = (s: FormState, fd: FormData) => Promise<FormState>;

/** A two-way decision with a mandatory note, used for disputes and reviews. */
export function DecisionForm({ action, yes, no, noteLabel = "Reason", noteHint }: { action: Action; yes: string; no: string; noteLabel?: string; noteHint?: string }) {
  return (
    <ActionForm action={action} spamProtection={false} className="mt-4 space-y-3 rounded-lg bg-paper p-4">
      <fieldset>
        <legend className="sr-only">Decision</legend>
        <div className="flex flex-wrap gap-2">
          {[["yes", yes], ["no", no]].map(([v, l]) => (
            <label key={v} className="flex min-h-10 cursor-pointer items-center gap-2 rounded-md border border-line bg-white px-3 text-sm has-[:checked]:border-ink">
              <input type="radio" name="decision" value={v} className="h-4 w-4 accent-[#C61000]" /> {l}
            </label>
          ))}
        </div>
      </fieldset>
      <TextAreaField name="note" label={noteLabel} required rows={2} hint={noteHint} />
      <SubmitButton variant="dark" pendingLabel="Saving…" className="px-4! py-2!">Save decision</SubmitButton>
    </ActionForm>
  );
}

/** One button that runs an action and shows its result underneath. */
export function ActionButton({ action, children, variant = "dark" }: { action: Action; children: ReactNode; variant?: "primary" | "dark" }) {
  return (
    <ActionForm action={action} spamProtection={false}>
      <SubmitButton variant={variant} pendingLabel="Working…" className="px-4! py-2!">{children}</SubmitButton>
    </ActionForm>
  );
}

export function Figure({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-white p-5">
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className="mt-2 font-display text-2xl font-bold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function Facts({ rows }: { rows: Array<[string, ReactNode]> }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
      {rows.filter(([, v]) => v !== null && v !== undefined && v !== "").map(([k, v]) => (
        <div key={k} className="min-w-0"><dt className="text-xs text-muted">{k}</dt><dd className="break-words font-medium">{v}</dd></div>
      ))}
    </dl>
  );
}
