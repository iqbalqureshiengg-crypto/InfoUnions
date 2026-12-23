"use client";

import { deleteAccount, saveMarketingConsent } from "@/app/actions/member";
import { MarketingChoice } from "@/components/forms/ConsentFields";
import { ActionForm, CheckboxField, SubmitButton, TextField } from "@/components/forms/FormKit";

export function MarketingForm({ answer, showQuestion }: { answer: boolean | null; showQuestion?: boolean }) {
  return (
    <ActionForm action={saveMarketingConsent} spamProtection={false} resetOnSuccess={false} className="space-y-4">
      <MarketingChoice answer={answer} showQuestion={showQuestion} />
      <SubmitButton variant="dark" pendingLabel="Saving…">Save answer</SubmitButton>
    </ActionForm>
  );
}

export function DeleteAccountForm() {
  return (
    <ActionForm action={deleteAccount} spamProtection={false} resetOnSuccess={false} className="mt-5 space-y-4">
      <TextField name="password" type="password" label="Your password" required autoComplete="current-password" className="max-w-sm" />
      <CheckboxField name="confirm" label="I understand this can't be undone and that I'll lose my points." />
      <SubmitButton pendingLabel="Deleting…">Delete my account</SubmitButton>
    </ActionForm>
  );
}
