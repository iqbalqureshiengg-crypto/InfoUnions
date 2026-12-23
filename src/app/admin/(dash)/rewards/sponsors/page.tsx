import Image from "next/image";
import { AdminHeader, Panel, StatusPill, Table, Td } from "@/components/admin/AdminUI";
import { ActionForm, CheckboxField, FileField, SelectField, SubmitButton, TextAreaField, TextField } from "@/components/forms/FormKit";
import { saveCampaign, saveSponsor } from "@/app/admin/actions/rewards";
import { isoToIstInput } from "@/lib/admin/helpers";
import { requireAdminPage } from "@/lib/auth";
import { CAMPAIGN_CATEGORIES, points, rupees } from "@/lib/rewards/config";
import { callRewards } from "@/lib/rewards/server";
import { createSessionClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Sponsors" };
type Sponsor = Database["public"]["Tables"]["sponsors"]["Row"];
type Campaign = Database["public"]["Tables"]["reward_campaigns"]["Row"];

function SponsorForm({ s }: { s?: Sponsor }) {
  return (
    <ActionForm action={saveSponsor.bind(null, s?.id ?? null)} spamProtection={false} resetOnSuccess={!s} className="space-y-4">
      <TextField name="name" label="Sponsor" required defaultValue={s?.name} />
      <TextField name="website" label="Website" defaultValue={s?.website ?? ""} placeholder="https://" />
      <TextField name="contact_email" type="email" label="Contact email" defaultValue={s?.contact_email ?? ""} hint="Only your team sees this." />
      <FileField name="logo" label={s?.logo_url ? "Replace logo" : "Logo"} accept="image/png,image/jpeg,image/webp" hint="PNG, JPG or WebP." />
      <CheckboxField name="is_active" label="Active" defaultChecked={s?.is_active ?? true} />
      <SubmitButton variant="dark" pendingLabel="Saving…">{s ? "Save sponsor" : "Add sponsor"}</SubmitButton>
    </ActionForm>
  );
}
function CampaignForm({ c, sponsors }: { c?: Campaign; sponsors: Sponsor[] }) {
  return (
    <ActionForm action={saveCampaign.bind(null, c?.id ?? null)} spamProtection={false} resetOnSuccess={!c} className="grid gap-4 sm:grid-cols-2">
      <SelectField name="sponsor_id" label="Sponsor" required defaultValue={c?.sponsor_id} options={sponsors.map((s) => ({ value: s.id, label: s.name }))} />
      <SelectField name="category" label="Type" required defaultValue={c?.category} options={CAMPAIGN_CATEGORIES.map((x) => ({ ...x }))} />
      <TextField name="name" label="Campaign name" required defaultValue={c?.name} />
      <SelectField name="status" label="Status" required defaultValue={c?.status ?? "draft"} options={[{ value: "draft", label: "Draft" }, { value: "active", label: "Active" }, { value: "ended", label: "Ended" }]} />
      <TextField name="starts_at" type="datetime-local" label="Starts (IST)" required defaultValue={isoToIstInput(c?.starts_at)} />
      <TextField name="ends_at" type="datetime-local" label="Ends (IST)" required defaultValue={isoToIstInput(c?.ends_at)} />
      <TextField name="points_budget" type="number" min={0} label="Points the sponsor pays for" defaultValue={c?.points_budget ?? ""} hint="Empty means none." />
      <TextField name="rupee_budget" type="number" min={0} step="0.01" label="Budget in rupees" defaultValue={c?.rupee_budget ?? ""} hint="For your reports." />
      <TextAreaField name="description" label="Notes" rows={2} defaultValue={c?.description ?? ""} className="sm:col-span-2" />
      <div><SubmitButton variant="dark" pendingLabel="Saving…">{c ? "Save campaign" : "Add campaign"}</SubmitButton></div>
    </ActionForm>
  );
}

export default async function Sponsors() {
  await requireAdminPage("rewards");
  const db = await createSessionClient();
  const [{ data: sponsors }, { data: campaigns }, report] = await Promise.all([
    db.from("sponsors").select("*").order("name"),
    db.from("reward_campaigns").select("*").order("starts_at", { ascending: false }),
    callRewards("rewards_campaign_report", {} as never),
  ]);
  const rows = report.ok ? report.data : [];
  return (
    <>
      <AdminHeader title="Sponsors" description="Sponsors fund points or gifts. Sponsorship is always labelled and never changes marketplace results." />
      <Table head={["Campaign", "Dates", "Points used", "Budget", "Participants", "Winners", "Gifts delivered"]} empty={!rows.length}>
        {rows.map((c) => (
          <tr key={c.campaign_id}>
            <Td><strong>{c.campaign}</strong><br /><span className="text-xs text-muted">{c.sponsor}, {CAMPAIGN_CATEGORIES.find((x) => x.value === c.category)?.label}</span><div className="mt-1"><StatusPill status={c.status === "active" ? "approved" : c.status === "ended" ? "closed" : "draft"} label={c.status.replace(/^\w/, (x) => x.toUpperCase())} /></div></Td>
            <Td className="whitespace-nowrap text-xs">{formatDate(c.starts_at)}<br />{formatDate(c.ends_at)}</Td>
            <Td className="tabular-nums">{points(c.points_funded)}{c.points_budget !== null && <span className="block text-xs text-muted">of {points(c.points_budget)}</span>}</Td>
            <Td className="tabular-nums">{c.rupee_budget !== null ? rupees(c.rupee_budget) : ""}</Td>
            <Td className="tabular-nums">{points(c.participants)}</Td><Td className="tabular-nums">{points(c.winners)}</Td>
            <Td className="tabular-nums">{points(c.gifts_delivered)}{Number(c.gift_value) > 0 && <span className="block text-xs text-muted">{rupees(c.gift_value)} committed</span>}</Td>
          </tr>
        ))}
      </Table>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Campaigns">
          <ul className="divide-y divide-line">{campaigns?.map((c) => <li key={c.id} className="py-3 first:pt-0"><details><summary className="cursor-pointer text-sm font-semibold">{c.name}</summary><div className="mt-4"><CampaignForm c={c} sponsors={sponsors ?? []} /></div></details></li>)}</ul>
          {sponsors?.length ? <><h3 className="mb-4 mt-4 font-semibold">New campaign</h3><CampaignForm sponsors={sponsors} /></> : <p className="text-sm text-muted">Add a sponsor first.</p>}
        </Panel>
        <Panel title="Sponsors">
          <ul className="divide-y divide-line">{sponsors?.map((s) => <li key={s.id} className="py-3 first:pt-0"><details><summary className="cursor-pointer text-sm font-semibold"><span className="inline-flex items-center gap-3 align-middle">{s.logo_url && <span className="relative h-8 w-16"><Image src={s.logo_url} alt="" fill sizes="64px" className="object-contain" /></span>}{s.name}{!s.is_active && <StatusPill status="archived" label="Inactive" />}</span></summary><div className="mt-4"><SponsorForm s={s} /></div></details></li>)}</ul>
          <h3 className="mb-4 mt-4 font-semibold">New sponsor</h3><SponsorForm />
        </Panel>
      </div>
    </>
  );
}
