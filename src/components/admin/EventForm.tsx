import { ActionForm, CheckboxField, FileField, SelectField, SubmitButton, TextAreaField, TextField } from "@/components/forms/FormKit";
import { EVENT_FORMATS, EVENT_TYPES } from "@/lib/constants";
import type { FormState } from "@/lib/types";

export type EventFormValues = Partial<{
  title: string; slug: string; summary: string | null; description: string; event_type: string; format: string; startsInput: string; endsInput: string;
  city: string | null; venue: string | null; venue_address: string | null; virtual_link_note: string | null; agendaText: string; speakersText: string;
  contact_email: string | null; contact_phone: string | null; registration_open: boolean; capacity: number | null; is_featured: boolean; status: string; banner_url: string | null;
}>;

export function EventForm({ action, values = {} }: { action: (s: FormState, fd: FormData) => Promise<FormState>; values?: EventFormValues }) {
  return (
    <ActionForm action={action} spamProtection={false} resetOnSuccess={false} className="grid gap-6 xl:grid-cols-3">
      <div className="space-y-5 rounded-xl border border-line bg-white p-6 xl:col-span-2">
        <TextField name="title" label="Event title" required defaultValue={values.title} />
        <TextField name="slug" label="URL slug" defaultValue={values.slug} hint="Leave empty to create it from the title." />
        <TextAreaField name="summary" label="Short summary" rows={2} defaultValue={values.summary ?? ""} />
        <TextAreaField name="description" label="Description" rows={10} defaultValue={values.description} hint="Supports the same formatting as articles (## Heading, **bold**, - list)." />
        <TextAreaField
          name="agenda"
          label="Agenda"
          rows={6}
          defaultValue={values.agendaText}
          hint="One item per line: Time | Title | Description (optional). Example: 10:00 | Keynote | Opening address"
        />
        <TextAreaField name="speakers" label="Speakers" rows={4} defaultValue={values.speakersText} hint="One per line: Name | Designation | Company" />
      </div>
      <div className="space-y-5">
        <div className="space-y-5 rounded-xl border border-line bg-white p-6">
          <SelectField name="status" label="Status" required defaultValue={values.status ?? "draft"} placeholder="Select" options={[{ value: "draft", label: "Draft (hidden)" }, { value: "published", label: "Published" }]} />
          <SelectField name="eventType" label="Event category" required defaultValue={values.event_type} options={EVENT_TYPES.map((t) => ({ value: t.value, label: t.label }))} />
          <SelectField name="format" label="Format" required defaultValue={values.format ?? "physical"} options={EVENT_FORMATS.map((f) => ({ value: f.value, label: f.label }))} />
          <TextField name="startsAt" type="datetime-local" label="Starts (India time)" required defaultValue={values.startsInput} />
          <TextField name="endsAt" type="datetime-local" label="Ends (India time)" defaultValue={values.endsInput} />
          <TextField name="city" label="City" defaultValue={values.city ?? ""} />
          <TextField name="venue" label="Venue" defaultValue={values.venue ?? ""} />
          <TextField name="venueAddress" label="Venue address" defaultValue={values.venue_address ?? ""} />
          <TextField name="virtualLinkNote" label="Virtual access note" defaultValue={values.virtual_link_note ?? ""} hint="e.g. Joining details will be emailed to registered participants." />
          <CheckboxField name="registrationOpen" label="Registration open" defaultChecked={values.registration_open ?? true} />
          <TextField name="capacity" type="number" label="Capacity" defaultValue={values.capacity ?? ""} min={1} />
          <CheckboxField name="isFeatured" label="Featured event" defaultChecked={values.is_featured} />
        </div>
        <div className="space-y-4 rounded-xl border border-line bg-white p-6">
          {values.banner_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={values.banner_url} alt="" className="aspect-[2/1] w-full rounded-md object-cover" />
          )}
          <FileField name="banner" label={values.banner_url ? "Replace banner" : "Event banner"} accept="image/png,image/jpeg,image/webp,image/avif" hint="Wide image, at least 1920×960 px, up to 5 MB." />
          {values.banner_url && <CheckboxField name="removeBanner" label="Remove current banner" />}
          <TextField name="contactEmail" type="email" label="Event contact email" defaultValue={values.contact_email ?? ""} />
          <TextField name="contactPhone" label="Event contact phone" defaultValue={values.contact_phone ?? ""} />
        </div>
        <SubmitButton pendingLabel="Saving…" className="w-full">Save event</SubmitButton>
      </div>
    </ActionForm>
  );
}
