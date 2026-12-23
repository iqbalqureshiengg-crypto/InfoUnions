"use client";

import { unsubscribe } from "@/app/actions/public-forms";
import { ActionForm, SubmitButton, SuccessPanel, TextField } from "./FormKit";

export function UnsubscribeForm() {
  return (
    <ActionForm
      action={unsubscribe}
      className="space-y-5"
      success={() => (
        <SuccessPanel title="You're unsubscribed">
          <p>If we had this address, we&apos;ve taken it off our newsletter and stopped contact about events, community activities, offers and vendor services.</p>
          <p className="mt-2 text-muted">You may still get messages about something you asked for, such as an event you registered for.</p>
        </SuccessPanel>
      )}
    >
      <TextField name="email" type="email" label="Email address" required autoComplete="email" />
      <SubmitButton pendingLabel="Stopping…">Stop contacting me</SubmitButton>
    </ActionForm>
  );
}
