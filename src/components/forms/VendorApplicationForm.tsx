"use client";

import { submitVendorApplication } from "@/app/actions/public-forms";
import type { VendorCategory } from "@/lib/types";
import { ActionForm, CheckboxField, CheckboxGroupField, FileField, SubmitButton, SuccessPanel, TextAreaField, TextField } from "./FormKit";

export function VendorApplicationForm({ categories, groups }: { categories: VendorCategory[]; groups: readonly string[] }) {
  return (
    <ActionForm
      action={submitVendorApplication}
      success={(state) => (
        <SuccessPanel title="Application received">
          <p>
            Thank you for applying to list {String(state.data?.companyName ?? "your company")} on the InfoUnions Marketplace. Every
            application is reviewed by our team before anything is published.
          </p>
          <p className="mt-2 text-muted">
            {state.data?.emailSent ? "A confirmation email has been sent to your business email." : "We weren't able to send a confirmation email this time, but your application is saved."}
          </p>
        </SuccessPanel>
      )}
      className="space-y-8"
    >
      <fieldset className="space-y-5">
        <legend className="font-display text-lg font-bold">Company details</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField name="companyName" label="Company name" required autoComplete="organization" />
          <TextField name="website" label="Website" required placeholder="https://" inputMode="url" />
          <TextField name="headquarters" label="Headquarters" required placeholder="City, Country" />
          <FileField name="logo" label="Company logo" accept="image/png,image/jpeg,image/webp" hint="PNG, JPG or WebP, up to 2 MB. A square logo works best." />
        </div>
        <TextAreaField name="description" label="Company description" required rows={5} hint="At least 40 characters. Describe what your company does and who you serve." />
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="font-display text-lg font-bold">Solutions & categories</legend>
        <TextAreaField name="solutionsOffered" label="Solutions offered" required rows={4} placeholder={"One per line, e.g.\nCloud Security Posture Management\nManaged Detection & Response"} />
        {groups.map((group) => (
          <CheckboxGroupField
            key={group}
            name="categoryIds"
            label={group}
            required={false}
            columns={3}
            options={categories.filter((c) => c.groups[0] === group).map((c) => ({ value: c.id, label: c.name }))}
          />
        ))}
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="font-display text-lg font-bold">Contact person</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField name="contactPerson" label="Contact person" required autoComplete="name" />
          <TextField name="designation" label="Designation" required autoComplete="organization-title" />
          <TextField name="businessEmail" type="email" label="Official business email" required autoComplete="email" hint="Business inquiries will be forwarded to this address after review." />
          <TextField name="phone" type="tel" label="Phone number" required autoComplete="tel" placeholder="+91" />
        </div>
      </fieldset>

      <CheckboxField
        name="consent"
        label={
          <>
            I confirm the information is accurate and I&apos;m authorised to represent this company. I understand the listing will only be
            published after InfoUnions approves it. See our <a href="/terms" target="_blank" className="font-medium text-brand underline">Terms</a> and{" "}
            <a href="/privacy" target="_blank" className="font-medium text-brand underline">Privacy Policy</a>.
          </>
        }
      />
      <SubmitButton pendingLabel="Submitting application…">Submit Application</SubmitButton>
    </ActionForm>
  );
}
