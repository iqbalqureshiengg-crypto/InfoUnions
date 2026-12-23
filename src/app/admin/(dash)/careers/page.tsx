import Link from "next/link";
import { AdminHeader, Panel, StatusPill } from "@/components/admin/AdminUI";
import { Facts } from "@/components/admin/RewardsUI";
import { ActionForm, CheckboxField, SelectField, SubmitButton, TextAreaField, TextField } from "@/components/forms/FormKit";
import { deleteJobApplication, deleteJobOpening, reviewJobApplication, saveJobOpening } from "@/app/admin/actions/careers";
import { requireAdminPage } from "@/lib/auth";
import { JOB_STATUSES } from "@/lib/constants";
import { createSessionClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";
import { cn, formatDateTime } from "@/lib/utils";

export const metadata = { title: "Join our team" };
type Opening = Database["public"]["Tables"]["job_openings"]["Row"];

function OpeningForm({ opening }: { opening?: Opening }) {
  return (
    <ActionForm action={saveJobOpening.bind(null, opening?.id ?? null)} spamProtection={false} resetOnSuccess={!opening} className="space-y-4">
      <TextField name="title" label="Job title" required maxLength={160} defaultValue={opening?.title} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="location" label="Location" maxLength={120} placeholder="City, or Remote" defaultValue={opening?.location ?? ""} />
        <TextField name="employmentType" label="Type" maxLength={60} placeholder="Full-time, internship…" defaultValue={opening?.employment_type ?? ""} />
      </div>
      <TextAreaField name="description" label="About the role" required rows={7} maxLength={10000} defaultValue={opening?.description} hint="Shown on the website. Start a line with - for a bullet point." />
      <CheckboxField name="isOpen" label="Show on the website" defaultChecked={opening?.is_open ?? true} />
      <SubmitButton variant="dark" pendingLabel="Saving…">{opening ? "Save role" : "Add role"}</SubmitButton>
    </ActionForm>
  );
}

function DeleteForm({ action, label }: { action: Parameters<typeof ActionForm>[0]["action"]; label: string }) {
  return (
    <ActionForm action={action} spamProtection={false} className="mt-5 space-y-3 border-t border-line pt-4">
      <CheckboxField name="confirm" label={label} />
      <SubmitButton pendingLabel="Deleting…" className="px-4! py-2!">Delete</SubmitButton>
    </ActionForm>
  );
}

export default async function CareersAdmin({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdminPage("careers");
  const { status = "all" } = await searchParams;
  const db = await createSessionClient();
  let q = db.from("job_applications").select("*").order("created_at", { ascending: false }).limit(300);
  if (status !== "all") q = q.eq("status", status);
  const [{ data: applications }, { data: openings }] = await Promise.all([q, db.from("job_openings").select("*").order("created_at", { ascending: false })]);
  return (
    <>
      <AdminHeader title="Join our team" description="Applications sent from the website, and the open roles shown there." />
      <div className="grid items-start gap-6 xl:grid-cols-5">
        <div className="xl:col-span-3">
          <div className="mb-4 inline-flex flex-wrap rounded-lg border border-line bg-white p-1">
            {["all", ...JOB_STATUSES].map((s) => (
              <Link key={s} href={`/admin/careers?status=${s}`} className={cn("rounded-md px-3 py-1.5 text-sm font-semibold capitalize", status === s ? "bg-ink text-white" : "text-stone")}>{s}</Link>
            ))}
          </div>
          <div className="space-y-3">
            {!applications?.length && <p className="rounded-xl border border-line bg-white p-10 text-center text-sm text-muted">No applications.</p>}
            {applications?.map((a) => (
              <details key={a.id} className="rounded-xl border border-line bg-white">
                <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div>
                    <p className="font-semibold">{a.full_name} <span className="font-normal text-muted">· {a.applying_for}</span></p>
                    <p className="text-xs text-muted">{formatDateTime(a.created_at)}</p>
                  </div>
                  <StatusPill status={a.status} />
                </summary>
                <div className="space-y-5 border-t border-line p-5">
                  <Facts rows={[
                    ["Email", <a key="e" href={`mailto:${a.email}`} className="text-brand">{a.email}</a>],
                    ["Phone", a.phone],
                    ["City", a.city],
                    ["LinkedIn", a.linkedin_url && <a key="l" href={a.linkedin_url} target="_blank" rel="noopener noreferrer" className="text-brand">{a.linkedin_url}</a>],
                    ["CV", a.cv_path && <a key="c" href={`/api/admin/careers/cv/${a.id}`} className="text-brand">Download CV</a>],
                  ]} />
                  <p className="whitespace-pre-wrap rounded-lg bg-paper p-4 text-sm leading-6">{a.message}</p>
                  <ActionForm action={reviewJobApplication.bind(null, a.id)} spamProtection={false} resetOnSuccess={false} className="space-y-4">
                    <SelectField name="status" label="Status" required defaultValue={a.status} options={JOB_STATUSES.map((s) => ({ value: s, label: s.replace(/^\w/, (c) => c.toUpperCase()) }))} hint="Only your team sees this. The applicant isn't emailed." />
                    <TextAreaField name="notes" label="Notes" rows={2} maxLength={4000} defaultValue={a.review_notes ?? ""} />
                    <SubmitButton variant="dark" pendingLabel="Saving…">Save</SubmitButton>
                  </ActionForm>
                  <DeleteForm action={deleteJobApplication.bind(null, a.id)} label="Delete this application and CV for good" />
                </div>
              </details>
            ))}
          </div>
        </div>
        <div className="space-y-6 xl:col-span-2">
          <Panel title="Roles">
            {openings?.length ? (
              <ul className="divide-y divide-line">
                {openings.map((o) => (
                  <li key={o.id} className="py-3 first:pt-0 last:pb-0">
                    <details>
                      <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm"><strong>{o.title}</strong><StatusPill status={o.is_open ? "published" : "archived"} label={o.is_open ? "On website" : "Hidden"} /></summary>
                      <div className="mt-4"><OpeningForm opening={o} /><DeleteForm action={deleteJobOpening.bind(null, o.id)} label="Delete this role. Applications for it are kept." /></div>
                    </details>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted">No roles. The website invites people to send a general application.</p>}
          </Panel>
          <Panel title="Add a role"><OpeningForm /></Panel>
        </div>
      </div>
    </>
  );
}
