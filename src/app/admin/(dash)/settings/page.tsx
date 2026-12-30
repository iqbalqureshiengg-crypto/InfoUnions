import { AdminHeader, Panel } from "@/components/admin/AdminUI";
import { ActionForm, SubmitButton, TextAreaField, TextField } from "@/components/forms/FormKit";
import { requireAdminPage } from "@/lib/auth";
import { getSiteSettings } from "@/lib/data/settings";
import { removeSampleContent, saveSettings } from "@/app/admin/actions/settings";
import type { SiteSettings } from "@/lib/types";

export const metadata = { title: "Website settings" };

const LABELS: Record<string, { label: string; long?: boolean; hint?: string }> = {
  hero_eyebrow: { label: "Join section small heading" },
  hero_title: { label: "Join section headline", hint: "Shown near the end of the moving homepage." },
  hero_description: { label: "Join section description", long: true },
  marketplace_title: { label: "Main headline", hint: "The first words visitors see. Short works best." },
  marketplace_description: { label: "Text beside the main headline", long: true },
  newsletter_title: { label: "Newsletter headline" },
  newsletter_description: { label: "Newsletter description", long: true },
  who_we_are: { label: "Who we are", long: true },
  mission: { label: "Our mission", long: true },
  vision: { label: "Our vision", long: true },
  what_we_do: { label: "What we do", long: true },
  email: { label: "General email" },
  phone: { label: "Phone" },
  address: { label: "Office address", long: true },
  partnerships_email: { label: "Partnerships email" },
  business_hours: { label: "Business hours" },
  linkedin: { label: "LinkedIn URL" },
  x: { label: "X (Twitter) URL" },
  youtube: { label: "YouTube URL" },
  instagram: { label: "Instagram URL" },
  facebook: { label: "Facebook URL" },
  site_title: { label: "Default page title" },
  site_description: { label: "Default meta description", long: true, hint: "About 150 characters, shown in Google results." },
  keywords: { label: "Keywords (comma-separated)" },
  og_image_url: { label: "Social sharing image URL", hint: "1200×630 image used when pages are shared on LinkedIn, WhatsApp, etc." },
};

const SECTIONS: Array<{ key: keyof SiteSettings; title: string; description: string }> = [
  { key: "homepage", title: "Homepage content", description: "Text shown on the homepage." },
  { key: "about", title: "About Us", description: "Who we are, mission and vision." },
  { key: "contact", title: "Contact information", description: "Shown in the footer, Contact page and event pages. Empty fields are hidden." },
  { key: "social", title: "Social links", description: "Empty links are hidden." },
  { key: "seo", title: "SEO information", description: "Default search engine and social sharing details." },
];

export default async function SettingsPage() {
  await requireAdminPage("settings");
  const settings = await getSiteSettings();
  return (
    <>
      <AdminHeader title="Website settings" description="Edit website content without touching code. Changes go live immediately." />
      <div className="space-y-6">
        {SECTIONS.map((s) => (
          <Panel key={s.key} title={s.title}>
            <p className="mb-5 text-sm text-muted">{s.description}</p>
            <ActionForm action={saveSettings.bind(null, s.key)} spamProtection={false} resetOnSuccess={false} className="grid gap-5 md:grid-cols-2">
              {Object.entries(settings[s.key]).map(([k, v]) => {
                const meta = LABELS[k] ?? { label: k };
                return meta.long ? (
                  <TextAreaField key={k} name={k} label={meta.label} hint={meta.hint} defaultValue={v} rows={3} className="md:col-span-2" />
                ) : (
                  <TextField key={k} name={k} label={meta.label} hint={meta.hint} defaultValue={v} />
                );
              })}
              <div className="md:col-span-2"><SubmitButton variant="dark" pendingLabel="Saving…">Save {s.title.toLowerCase()}</SubmitButton></div>
            </ActionForm>
          </Panel>
        ))}
        <Panel title="Remove sample content">
          <p className="mb-4 text-sm text-muted">Permanently deletes every article, event and vendor marked as <strong>Sample</strong>. Sample events that somebody has registered for are hidden instead, so the registrations are kept. Your own content is not affected.</p>
          <ActionForm action={removeSampleContent} spamProtection={false} className="flex flex-wrap items-end gap-4">
            <TextField name="confirm" label="Type DELETE SAMPLES to confirm" required />
            <SubmitButton pendingLabel="Removing…">Remove sample content</SubmitButton>
          </ActionForm>
        </Panel>
      </div>
    </>
  );
}
