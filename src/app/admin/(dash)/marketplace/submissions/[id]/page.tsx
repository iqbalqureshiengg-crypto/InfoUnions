import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminHeader, Panel, StatusPill } from "@/components/admin/AdminUI";
import { ActionForm, CheckboxField, SubmitButton, TextAreaField } from "@/components/forms/FormKit";
import { requireAdminPage } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { isEmailConfigured } from "@/lib/email/send";
import { formatDateTime } from "@/lib/utils";
import { approveSubmission, rejectSubmission } from "@/app/admin/actions/marketplace";

export const metadata = { title: "Vendor application" };

export default async function SubmissionDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("marketplace");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = await createSessionClient();
  const { data: s } = await db.from("vendor_submissions").select("*").eq("id", id).maybeSingle();
  if (!s) notFound();
  const [{ data: cats }, logo] = await Promise.all([
    db.from("vendor_categories").select("id, name").in("id", s.category_ids?.length ? s.category_ids : ["00000000-0000-0000-0000-000000000000"]),
    s.logo_path ? db.storage.from("submissions").createSignedUrl(s.logo_path, 600) : Promise.resolve(null),
  ]);
  const rows: Array<[string, string | null]> = [
    ["Website", s.website],
    ["Headquarters", s.headquarters],
    ["Contact person", `${s.contact_person}, ${s.designation}`],
    ["Business email", s.business_email],
    ["Phone", s.phone],
    ["Categories", (cats ?? []).map((c) => c.name).join(", ")],
    ["Submitted", formatDateTime(s.created_at)],
    ["Confirmation email", s.confirmation_email_sent ? "Sent" : "Not sent"],
  ];
  return (
    <>
      <AdminHeader title={s.company_name} back={{ href: "/admin/marketplace/submissions", label: "Applications" }} actions={<StatusPill status={s.status} />} />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Panel title="Application">
            <div className="flex gap-5">
              {logo?.data?.signedUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logo.data.signedUrl} alt="Submitted logo" className="h-20 w-20 rounded-md border border-line object-contain p-1" />
              )}
              <dl className="grid flex-1 gap-3 text-sm sm:grid-cols-2">
                {rows.map(([k, v]) => <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="font-medium break-words">{v}</dd></div>)}
              </dl>
            </div>
            <h3 className="mt-6 text-xs font-semibold uppercase tracking-wider text-muted">Company description</h3>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-6">{s.description}</p>
            <h3 className="mt-6 text-xs font-semibold uppercase tracking-wider text-muted">Solutions offered</h3>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-6">{s.solutions_offered}</p>
          </Panel>
        </div>
        <div className="space-y-6">
          {s.status === "pending" ? (
            <>
              <Panel title="Approve">
                <p className="mb-4 text-sm text-muted">Verify the company first. Approving creates a live marketplace profile that you can then edit.</p>
                <ActionForm action={approveSubmission.bind(null, id)} spamProtection={false} className="space-y-4">
                  <TextAreaField name="notes" label="Review notes (internal)" rows={2} />
                  <CheckboxField name="notify" label={isEmailConfigured() ? "Email the vendor that they're approved" : "Email the vendor (email service not configured — nothing will be sent)"} defaultChecked={isEmailConfigured()} />
                  <SubmitButton pendingLabel="Approving…" className="w-full">Approve & publish</SubmitButton>
                </ActionForm>
              </Panel>
              <Panel title="Reject">
                <ActionForm action={rejectSubmission.bind(null, id)} spamProtection={false} className="space-y-4">
                  <TextAreaField name="notes" label="Reason (internal)" rows={2} />
                  <SubmitButton variant="dark" pendingLabel="Rejecting…" className="w-full">Reject application</SubmitButton>
                </ActionForm>
              </Panel>
            </>
          ) : (
            <Panel title="Review">
              <p className="text-sm">Reviewed {formatDateTime(s.reviewed_at)}.</p>
              {s.review_notes && <p className="mt-2 text-sm text-muted">{s.review_notes}</p>}
              {s.vendor_id && <Link href={`/admin/marketplace/vendors/${s.vendor_id}`} className="mt-4 inline-block text-sm font-semibold text-brand">Open vendor profile →</Link>}
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
