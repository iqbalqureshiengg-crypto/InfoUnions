"use client";

import { sendContactMessage } from "@/app/actions/public-forms";
import { CONTACT_KINDS } from "@/lib/constants";
import { ActionForm, CheckboxField, SelectField, SubmitButton, SuccessPanel, TextAreaField, TextField } from "./FormKit";

export function ContactForm({ defaultKind = "general", kinds = CONTACT_KINDS }: { defaultKind?: string; kinds?: ReadonlyArray<{ value: string; label: string }> }) {
  return (
    <ActionForm
      action={sendContactMessage}
      success={() => (
        <SuccessPanel title="Message sent">
          <p>Thank you for getting in touch. The InfoUnions team will respond as soon as possible.</p>
        </SuccessPanel>
      )}
      className="space-y-5"
    >
      <SelectField name="kind" label="I'm getting in touch about" required defaultValue={defaultKind} placeholder="Select a topic" options={[...kinds]} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="fullName" label="Full name" required autoComplete="name" />
        <TextField name="email" type="email" label="Email" required autoComplete="email" />
        <TextField name="company" label="Company" autoComplete="organization" />
        <TextField name="designation" label="Designation" autoComplete="organization-title" />
        <TextField name="phone" type="tel" label="Phone" autoComplete="tel" />
        <TextField name="subject" label="Subject" />
      </div>
      <TextAreaField name="message" label="Message" required rows={5} />
      <CheckboxField
        name="consent"
        label={
          <>
            I agree that InfoUnions may store my details to respond to this message. See our{" "}
            <a href="/privacy" target="_blank" className="font-medium text-brand underline">Privacy Policy</a>.
          </>
        }
      />
      <SubmitButton pendingLabel="Sending…">Send Message</SubmitButton>
    </ActionForm>
  );
}
