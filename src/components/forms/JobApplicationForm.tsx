"use client";

import { useSearchParams } from "next/navigation";
import { submitJobApplication } from "@/app/actions/public-forms";
import { ConsentField } from "@/components/forms/ConsentFields";
import { CONSENT } from "@/lib/consent";
import { CV_ACCEPT, JOB_AREAS } from "@/lib/constants";
import { ActionForm, FileField, SelectField, SubmitButton, SuccessPanel, TextAreaField, TextField } from "./FormKit";

/** Opening the page with ?role=<id> selects that role. */
export function JobApplicationForm({ openings }: { openings: Array<{ id: string; title: string }> }) {
  const role = useSearchParams().get("role");
  const selected = openings.some((o) => o.id === role) ? role! : "";
  return (
    <ActionForm
      action={submitJobApplication}
      success={(state) => (
        <SuccessPanel title="Application received">
          <p>Thank you for your interest in joining InfoUnions. Our team will read your application and contact you if there is a suitable role.</p>
          {Boolean(state.data?.emailSent) && <p className="mt-2 text-muted">A confirmation has been sent to your email.</p>}
        </SuccessPanel>
      )}
      className="space-y-5"
    >
      <SelectField
        key={selected}
        name="role"
        label={openings.length ? "What are you applying for?" : "Where would you like to work?"}
        required
        defaultValue={selected}
        options={[
          ...openings.map((o) => ({ value: o.id, label: `Open role: ${o.title}` })),
          ...JOB_AREAS.map((a) => ({ value: a, label: openings.length ? `General application: ${a}` : a })),
        ]}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="fullName" label="Full name" required autoComplete="name" />
        <TextField name="email" type="email" label="Email" required autoComplete="email" />
        <TextField name="phone" type="tel" label="Phone number" required autoComplete="tel" placeholder="+91" />
        <TextField name="city" label="City" autoComplete="address-level2" />
      </div>
      <TextAreaField name="message" label="About you" required rows={5} hint="Your experience, and what you'd like to do at InfoUnions." />
      <fieldset className="space-y-5">
        <legend className="text-sm text-muted">Add your CV, your LinkedIn profile, or both.</legend>
        <FileField name="cv" label="CV" accept={CV_ACCEPT} hint="PDF or Word (.docx), up to 5 MB." />
        <TextField name="linkedinUrl" label="LinkedIn profile" inputMode="url" placeholder="https://linkedin.com/in/your-name" />
      </fieldset>
      <ConsentField text={CONSENT.job} />
      <SubmitButton pendingLabel="Sending…">Send application</SubmitButton>
    </ActionForm>
  );
}
