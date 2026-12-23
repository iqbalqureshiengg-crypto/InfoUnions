"use client";

import { MemberPrefill } from "@/components/account/MemberPrefill";
import { registerForEvent } from "@/app/actions/public-forms";
import { formatDate } from "@/lib/utils";
import { ActionForm, CheckboxField, SelectField, SubmitButton, SuccessPanel, TextField } from "./FormKit";

export function EventRegistrationForm({
  events,
  defaultEventId,
}: {
  events: Array<{ id: string; title: string; startsAt: string; city: string | null }>;
  defaultEventId?: string;
}) {
  return (
    <ActionForm
      action={registerForEvent}
      success={(state) => (
        <SuccessPanel title={state.data?.already ? "You're already registered" : "Registration received"}>
          <p>
            {state.data?.already
              ? `We already have a registration for ${state.data?.eventTitle} with this email address.`
              : `Thank you for registering for ${state.data?.eventTitle}. The InfoUnions team will be in touch with further details.`}
          </p>
          {!state.data?.already && (
            <p className="mt-2 text-muted">
              {state.data?.emailSent ? "A confirmation email has been sent to you." : "We weren't able to send a confirmation email this time, but your registration is saved."}
            </p>
          )}
        </SuccessPanel>
      )}
      className="space-y-5"
    >
      <MemberPrefill />
      <SelectField
        name="eventId"
        label="Event selection"
        required
        defaultValue={defaultEventId}
        options={events.map((e) => ({ value: e.id, label: `${e.title} · ${formatDate(e.startsAt)}${e.city ? ` · ${e.city}` : ""}` }))}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="fullName" label="Full name" required autoComplete="name" />
        <TextField name="email" type="email" label="Official email" required autoComplete="email" />
        <TextField name="phone" type="tel" label="Phone" required autoComplete="tel" placeholder="+91" />
        <TextField name="company" label="Company" required autoComplete="organization" />
        <TextField name="designation" label="Designation" required autoComplete="organization-title" className="sm:col-span-2" />
      </div>
      <CheckboxField
        name="consent"
        label={
          <>
            I agree that InfoUnions may store my details to manage this registration and contact me about the event. See our{" "}
            <a href="/privacy" target="_blank" className="font-medium text-brand underline">Privacy Policy</a>.
          </>
        }
      />
      <SubmitButton pendingLabel="Registering…" className="w-full sm:w-auto">
        Complete Registration
      </SubmitButton>
    </ActionForm>
  );
}
