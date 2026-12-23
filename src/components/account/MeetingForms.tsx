import { ActionForm, SubmitButton, TextAreaField } from "@/components/forms/FormKit";
import type { FormState } from "@/lib/types";

type Action = (s: FormState, fd: FormData) => Promise<FormState>;

/** Used by both sides. Each answers separately and never sees the other's answer first. */
export function ConfirmMeetingForm({ action, name }: { action: Action; name: string }) {
  return (
    <ActionForm action={action} spamProtection={false} resetOnSuccess={false} className="mt-4 space-y-4 rounded-xl bg-paper p-4">
      <fieldset>
        <legend className="text-sm font-semibold">Did this meeting take place?</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {[["yes", "Yes, it was completed"], ["no", "No, it didn't happen"]].map(([v, l]) => (
            <label key={v} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-line bg-white px-4 text-sm has-[:checked]:border-ink">
              <input type="radio" name="completed" value={v} aria-label={`${l}: ${name}`} className="h-4 w-4 accent-[#C61000]" /> {l}
            </label>
          ))}
        </div>
      </fieldset>
      <TextAreaField name="note" label="Note" rows={2} hint="Needed if the meeting didn't happen." />
      <SubmitButton variant="dark" pendingLabel="Saving…">Save answer</SubmitButton>
    </ActionForm>
  );
}

export function CancelMeetingForm({ action }: { action: Action }) {
  return (
    <details className="mt-4">
      <summary className="cursor-pointer text-sm font-medium text-muted hover:text-brand">Cancel this meeting</summary>
      <ActionForm action={action} spamProtection={false} className="mt-3 space-y-3">
        <TextAreaField name="reason" label="Reason" rows={2} />
        <SubmitButton variant="dark" pendingLabel="Cancelling…">Cancel meeting</SubmitButton>
      </ActionForm>
    </details>
  );
}
