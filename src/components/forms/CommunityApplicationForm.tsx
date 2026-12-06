"use client";

import { submitCommunityApplication } from "@/app/actions/public-forms";
import { COMMUNITY_INTERESTS, LEADERSHIP_ROLES } from "@/lib/constants";
import { ActionForm, CheckboxField, CheckboxGroupField, SelectField, SubmitButton, SuccessPanel, TextAreaField, TextField } from "./FormKit";

export function CommunityApplicationForm() {
  return (
    <ActionForm
      action={submitCommunityApplication}
      success={() => (
        <SuccessPanel title="Thank you for your interest">
          <p>Your application to join the InfoUnions technology leadership community has been received. Our team reviews every application personally and will be in touch.</p>
        </SuccessPanel>
      )}
      className="space-y-5"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="fullName" label="Full name" required autoComplete="name" />
        <TextField name="email" type="email" label="Official email" required autoComplete="email" />
        <TextField name="designation" label="Designation" required autoComplete="organization-title" />
        <TextField name="company" label="Organisation" required autoComplete="organization" />
        <SelectField name="leadershipRole" label="Leadership role" required options={LEADERSHIP_ROLES.map((r) => ({ value: r, label: r }))} />
        <TextField name="city" label="City" autoComplete="address-level2" />
        <TextField name="phone" type="tel" label="Phone" autoComplete="tel" />
        <TextField name="linkedinUrl" label="LinkedIn profile" placeholder="https://www.linkedin.com/in/…" />
      </div>
      <CheckboxGroupField name="interests" label="Areas of interest" options={COMMUNITY_INTERESTS.map((i) => ({ value: i, label: i }))} columns={2} />
      <TextAreaField name="message" label="Anything you'd like to share?" rows={3} />
      <CheckboxField
        name="consent"
        label={
          <>
            I agree that InfoUnions may store my details to review this application and contact me. See our{" "}
            <a href="/privacy" target="_blank" className="font-medium text-brand underline">Privacy Policy</a>.
          </>
        }
      />
      <SubmitButton pendingLabel="Submitting…">Apply to Join</SubmitButton>
    </ActionForm>
  );
}
