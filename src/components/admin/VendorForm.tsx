import { ActionForm, CheckboxField, CheckboxGroupField, FileField, SelectField, SubmitButton, TextAreaField, TextField } from "@/components/forms/FormKit";
import type { FormState } from "@/lib/types";

export type VendorFormValues = Partial<{
  name: string; slug: string; short_description: string | null; about: string | null; overview: string | null; website: string | null;
  headquarters: string | null; city: string | null; country: string | null; public_email: string | null; public_phone: string | null;
  status: string; logo_url: string | null; business_email: string | null; contact_person: string | null; contact_designation: string | null;
  contact_phone: string | null; internal_notes: string | null; categoryIds: string[]; solutionsText: string;
}>;

export function VendorForm({
  action,
  values = {},
  categories,
}: {
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  values?: VendorFormValues;
  categories: Array<{ id: string; name: string; slug: string; groups: string[] }>;
}) {
  const groups = [...new Set(categories.map((c) => c.groups[0] ?? "Other"))];
  return (
    <ActionForm action={action} spamProtection={false} resetOnSuccess={false} className="grid gap-6 xl:grid-cols-3">
      <div className="space-y-6 xl:col-span-2">
        <div className="space-y-5 rounded-xl border border-line bg-white p-6">
          <h2 className="font-display font-bold">Public profile</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField name="name" label="Company name" required defaultValue={values.name} />
            <TextField name="slug" label="URL slug" defaultValue={values.slug} hint="Leave empty to generate from the name." />
            <TextField name="website" label="Website" defaultValue={values.website ?? ""} />
            <TextField name="headquarters" label="Headquarters" defaultValue={values.headquarters ?? ""} placeholder="City, Country" />
            <TextField name="city" label="City (for location filter)" defaultValue={values.city ?? ""} />
            <TextField name="country" label="Country" defaultValue={values.country ?? "India"} />
            <TextField name="publicEmail" type="email" label="Public contact email" defaultValue={values.public_email ?? ""} hint="Shown on the profile. Leave empty to hide." />
            <TextField name="publicPhone" label="Public phone" defaultValue={values.public_phone ?? ""} />
          </div>
          <TextAreaField name="shortDescription" label="Short description (cards & search)" rows={2} defaultValue={values.short_description ?? ""} maxLength={300} />
          <TextAreaField name="about" label="About the company" rows={5} defaultValue={values.about ?? ""} />
          <TextAreaField name="overview" label="Company overview" rows={5} defaultValue={values.overview ?? ""} />
          <TextAreaField
            name="solutions"
            label="Products & solutions"
            rows={6}
            defaultValue={values.solutionsText}
            hint="One per line: Solution name | Short description | category slug (optional, e.g. cloud-security)"
          />
        </div>
        <div className="space-y-5 rounded-xl border border-line bg-white p-6">
          <h2 className="font-display font-bold">Technology categories</h2>
          {groups.map((g) => (
            <CheckboxGroupField
              key={g}
              name="categoryIds"
              label={g}
              columns={3}
              defaultValues={values.categoryIds}
              options={categories.filter((c) => (c.groups[0] ?? "Other") === g).map((c) => ({ value: c.id, label: c.name }))}
            />
          ))}
        </div>
      </div>
      <div className="space-y-6">
        <div className="space-y-5 rounded-xl border border-line bg-white p-6">
          <SelectField
            name="status"
            label="Listing status"
            required
            defaultValue={values.status ?? "approved"}
            placeholder="Select"
            options={[
              { value: "approved", label: "Approved (live on the website)" },
              { value: "pending", label: "Pending (hidden)" },
              { value: "suspended", label: "Suspended (hidden)" },
              { value: "rejected", label: "Rejected (hidden)" },
            ]}
          />
          {values.logo_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={values.logo_url} alt="" className="h-20 w-20 rounded-md border border-line object-contain p-1" />
          )}
          <FileField name="logo" label={values.logo_url ? "Replace logo" : "Company logo"} accept="image/png,image/jpeg,image/webp" />
          {values.logo_url && <CheckboxField name="removeLogo" label="Remove current logo" />}
        </div>
        <div className="space-y-5 rounded-xl border border-brand/30 bg-white p-6">
          <h2 className="font-display font-bold">Private contact (never public)</h2>
          <TextField name="businessEmail" type="email" label="Registered business email" defaultValue={values.business_email ?? ""} hint="Forwarded inquiries are sent here." />
          <TextField name="contactPerson" label="Contact person" defaultValue={values.contact_person ?? ""} />
          <TextField name="contactDesignation" label="Designation" defaultValue={values.contact_designation ?? ""} />
          <TextField name="contactPhone" label="Phone" defaultValue={values.contact_phone ?? ""} />
          <TextAreaField name="internalNotes" label="Internal notes" rows={3} defaultValue={values.internal_notes ?? ""} />
        </div>
        <SubmitButton pendingLabel="Saving…" className="w-full">Save vendor</SubmitButton>
      </div>
    </ActionForm>
  );
}
